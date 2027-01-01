const crypto = require("crypto");
const db = require("../../models");
const NotificationService = require("../notification/NotificationService");
const { generateContentWithFallback } = require("../../config/gemini");
const { stripHtmlServer } = require("../../utils/htmlSanitizer");

const BASE_ESTIMATE_BY_CATEGORY = {
  smartphone: 8_000_000,
  laptop: 12_000_000,
  tablet: 6_500_000,
  smartwatch: 3_000_000,
  audio: 2_000_000,
  other: 2_500_000,
};

const CONDITION_MULTIPLIER = {
  like_new: { min: 0.78, max: 0.88, label: "Như mới (99%)" },
  good: { min: 0.62, max: 0.74, label: "Tốt (Trầy xước nhẹ)" },
  fair: { min: 0.42, max: 0.56, label: "Khá (Cần bảo dưỡng/pin yếu)" },
  damaged: { min: 0.18, max: 0.32, label: "Hư hỏng / Màn hình lỗi" },
};

const computeHeuristicEstimate = ({ deviceCategory, conditionGrade }) => {
  const base = BASE_ESTIMATE_BY_CATEGORY[String(deviceCategory || "other").toLowerCase()] || 2_500_000;
  const mult = CONDITION_MULTIPLIER[conditionGrade] || CONDITION_MULTIPLIER.good;
  const minPrice = Math.round((base * mult.min) / 100_000) * 100_000;
  const maxPrice = Math.round((base * mult.max) / 100_000) * 100_000;
  return {
    estimatedMinPrice: minPrice,
    estimatedMaxPrice: maxPrice,
    reasoning: `Ước tính tham khảo theo phân khúc ${deviceCategory} ở tình trạng ${mult.label}.`,
    source: "heuristic",
  };
};

class TradeInService {
  async estimateWithAI(input) {
    const heuristic = computeHeuristicEstimate(input);
    const prompt = `
Bạn là chuyên gia thẩm định thu cũ đổi mới (Trade-in) tại Việt Nam cho cửa hàng công nghệ TIENTECH Shop.
Định giá thiết bị sau theo giá thị trường Việt Nam (VND):
- Danh mục: ${input.deviceCategory}
- Dòng máy: ${input.deviceModel}
- Dung lượng/Cấu hình: ${input.storageCapacity || "Không rõ"}
- Tình trạng: ${input.conditionGrade}
- Ghi chú chi tiết: ${input.conditionNotes || "Không có"}

Trả về JSON thuần theo cấu trúc:
{
  "estimatedMinPrice": số nguyên VND,
  "estimatedMaxPrice": số nguyên VND,
  "reasoning": "nhận xét ngắn gọn 1-2 câu bằng tiếng Việt"
}
`;
    try {
      const res = await generateContentWithFallback(prompt, {
        config: {
          responseMimeType: "application/json",
        },
      });
      const text = res?.response?.text?.() || "";
      const match = String(text).match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : text);
      const min = Number(parsed?.estimatedMinPrice);
      const max = Number(parsed?.estimatedMaxPrice);
      if (Number.isFinite(min) && Number.isFinite(max) && min > 0 && max >= min) {
        return {
          estimatedMinPrice: Math.round(min / 50_000) * 50_000,
          estimatedMaxPrice: Math.round(max / 50_000) * 50_000,
          reasoning: String(parsed.reasoning || heuristic.reasoning).slice(0, 400),
          source: "ai",
        };
      }
      return heuristic;
    } catch {
      return heuristic;
    }
  }

  async createRequest(userId, payload, io = null) {
    const cleanNotes = stripHtmlServer(payload.conditionNotes || "");
    const assessment = await this.estimateWithAI({
      ...payload,
      conditionNotes: cleanNotes,
    });

    const requestCode = `TI-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const record = await db.TradeInRequest.create({
      requestCode,
      userId: userId || null,
      customerName: stripHtmlServer(payload.customerName),
      customerPhone: String(payload.customerPhone).trim(),
      deviceCategory: payload.deviceCategory,
      deviceModel: stripHtmlServer(payload.deviceModel),
      storageCapacity: payload.storageCapacity ? stripHtmlServer(payload.storageCapacity) : null,
      conditionGrade: payload.conditionGrade || "good",
      conditionNotes: cleanNotes || null,
      images: Array.isArray(payload.images) ? payload.images.slice(0, 5) : [],
      estimatedMinPrice: assessment.estimatedMinPrice,
      estimatedMaxPrice: assessment.estimatedMaxPrice,
      aiAssessment: assessment,
      targetProductId: payload.targetProductId || null,
      status: "pending",
    });

    NotificationService.createNotification(
      {
        userId: null,
        title: "Yêu cầu thu cũ đổi mới mới",
        message: `${record.customerName} vừa gửi yêu cầu thu cũ ${record.deviceModel} (mã ${record.requestCode}).`,
        type: "system",
        link: "/admin/trade-in",
        metadata: { tradeInId: record.id, requestCode: record.requestCode },
      },
      null,
      io,
    ).catch(() => {});

    return {
      errCode: 0,
      errMessage: "Đã gửi yêu cầu thu cũ đổi mới & nhận định giá ước tính.",
      data: record,
    };
  }

  attachUpgradeDelta(row) {
    const plain = typeof row.get === "function" ? row.get({ plain: true }) : { ...row };
    const targetPrice = plain.targetProduct?.basePrice ? Number(plain.targetProduct.basePrice) : null;
    const creditValue =
      plain.finalOfferPrice !== null && plain.finalOfferPrice !== undefined
        ? Number(plain.finalOfferPrice)
        : Number(plain.estimatedMaxPrice || 0);
    return {
      ...plain,
      estimatedUpgradeDelta:
        targetPrice !== null ? Math.max(0, targetPrice - creditValue) : null,
    };
  }

  async getMyRequests(userId) {
    const rows = await db.TradeInRequest.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
      include: [{ model: db.Product, as: "targetProduct", attributes: ["id", "name", "slug", "basePrice"] }],
    });
    return { errCode: 0, data: rows.map((r) => this.attachUpgradeDelta(r)) };
  }

  async getAllRequests({ page = 1, limit = 20, status } = {}) {
    const where = {};
    if (status && status !== "all") where.status = status;
    const offset = (Math.max(1, Number(page)) - 1) * Math.min(100, Number(limit));
    const { rows, count } = await db.TradeInRequest.findAndCountAll({
      where,
      limit: Math.min(100, Number(limit)),
      offset,
      order: [["createdAt", "DESC"]],
      include: [{ model: db.Product, as: "targetProduct", attributes: ["id", "name", "slug", "basePrice"] }],
    });
    return {
      errCode: 0,
      data: rows.map((r) => this.attachUpgradeDelta(r)),
      pagination: {
        totalItems: count,
        currentPage: Number(page),
        totalPages: Math.ceil(count / Number(limit)),
      },
    };
  }

  async updateRequestQuote(id, { status, finalOfferPrice }, io = null) {
    const record = await db.TradeInRequest.findByPk(id);
    if (!record) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy yêu cầu thu cũ." };
    }
    const VALID_TRADEIN_TRANSITIONS = {
      pending: new Set(["pending", "quoted", "inspected", "approved", "accepted", "rejected", "cancelled"]),
      quoted: new Set(["quoted", "inspected", "approved", "accepted", "rejected", "cancelled"]),
      inspected: new Set(["inspected", "approved", "accepted", "rejected", "completed", "cancelled"]),
      approved: new Set(["approved", "accepted", "completed", "cancelled"]),
      accepted: new Set(["accepted", "completed", "cancelled"]),
      completed: new Set([]),
      rejected: new Set([]),
      cancelled: new Set([]),
    };
    const nextStatus = status || record.status;
    const allowed = VALID_TRADEIN_TRANSITIONS[record.status] || new Set();
    if (!allowed.has(nextStatus)) {
      return {
        errCode: 409,
        statusCode: 409,
        code: "TRADE_IN_INVALID_TRANSITION",
        errMessage: "TRADE_IN_INVALID_TRANSITION",
      };
    }
    const resolvedPrice = finalOfferPrice !== undefined ? finalOfferPrice : record.finalOfferPrice;
    if (nextStatus === "completed" && (!Number.isFinite(Number(resolvedPrice)) || Number(resolvedPrice) <= 0)) {
      return {
        errCode: 400,
        statusCode: 400,
        code: "TRADE_IN_FINAL_PRICE_REQUIRED",
        errMessage: "TRADE_IN_FINAL_PRICE_REQUIRED",
      };
    }
    await record.update({
      status: nextStatus,
      finalOfferPrice: resolvedPrice,
    });
    if (record.userId) {
      NotificationService.createNotification(
        {
          userId: record.userId,
          title: "Cập nhật thẩm định thu cũ đổi mới",
          message: `Yêu cầu ${record.requestCode} (${record.deviceModel}) đã cập nhật trạng thái "${status || record.status}"${
            finalOfferPrice !== undefined && finalOfferPrice !== null
              ? ` với giá thu đề xuất ${Number(finalOfferPrice).toLocaleString("vi-VN")}đ.`
              : "."
          }`,
          type: "system",
          link: "/trade-in",
          metadata: {
            tradeInId: record.id,
            requestCode: record.requestCode,
            status: status || record.status,
            finalOfferPrice: finalOfferPrice ?? record.finalOfferPrice,
          },
        },
        null,
        io,
      ).catch(() => {});
    }
    return { errCode: 0, errMessage: "Đã cập nhật thẩm định thu cũ.", data: record };
  }

  async deleteRequest(id, adminId) {
    const record = await db.TradeInRequest.findByPk(id);
    if (!record) {
      return { errCode: 1, statusCode: 404, errMessage: "TRADE_IN_NOT_FOUND" };
    }
    if (["accepted", "completed"].includes(record.status)) {
      return {
        errCode: 409,
        statusCode: 409,
        code: "TRADE_IN_FINALIZED",
        errMessage: "TRADE_IN_FINALIZED",
      };
    }
    const snapshot = {
      id: record.id,
      requestCode: record.requestCode,
      deviceModel: record.deviceModel,
      status: record.status,
    };
    await record.destroy();
    if (db.AuditLog) {
      await db.AuditLog.create({
        adminId: adminId || null,
        targetUserId: record.userId || null,
        action: "TRADE_IN_DELETE",
        previousState: snapshot,
        newState: null,
        status: "SUCCESS",
      }).catch(() => {});
    }
    return { errCode: 0, data: { id: snapshot.id } };
  }
}

module.exports = new TradeInService();
module.exports.computeHeuristicEstimate = computeHeuristicEstimate;
