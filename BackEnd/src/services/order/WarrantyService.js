const db = require("../../models");
const NotificationService = require("../notification/NotificationService");

const maskPhone = (phone) => {
  if (!phone || phone.length < 4) return "***";
  return `${"*".repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}`;
};

const attachProductImage = (record) => {
  const plain = typeof record?.toJSON === "function" ? record.toJSON() : record;
  if (plain?.product) {
    const imgs = Array.isArray(plain.product.images) ? plain.product.images : [];
    const primary = imgs.find((img) => img.isPrimary) || imgs[0];
    plain.product.image = primary ? primary.imageUrl : null;
  }
  return plain;
};

const PRODUCT_INCLUDE = {
  model: db.Product,
  as: "product",
  attributes: ["id", "name", "slug"],
  include: [
    {
      model: db.ProductImage,
      as: "images",
      attributes: ["imageUrl", "isPrimary"],
    },
  ],
};

class WarrantyService {
  async registerWarranty({ orderItemId, serialOrImei, warrantyMonths = 12 }, io = null) {
    const cleanSerial = String(serialOrImei || "").trim().toUpperCase();
    if (!cleanSerial) {
      return {
        errCode: 1,
        statusCode: 400,
        code: "VALIDATION_ERROR",
        details: [{ field: "serialOrImei", issue: "REQUIRED" }],
        errMessage: "Mã IMEI / Serial không hợp lệ.",
      };
    }

    const orderItem = await db.OrderItem.findByPk(orderItemId, {
      include: [{ model: db.Order, as: "order" }],
    });
    if (!orderItem || !orderItem.order) {
      return {
        errCode: 2,
        statusCode: 404,
        code: "WARRANTY_ORDER_ITEM_NOT_FOUND",
        details: [{ field: "orderItemId", value: orderItemId }],
        errMessage: "Không tìm thấy sản phẩm trong đơn hàng.",
      };
    }

    if (
      !["delivered", "completed"].includes(orderItem.order.status) ||
      orderItem.returnStatus === "approved"
    ) {
      return {
        errCode: 400,
        statusCode: 400,
        code: "WARRANTY_ORDER_NOT_ELIGIBLE",
        details: [
          {
            field: "orderItemId",
            orderStatus: orderItem.order.status,
            returnStatus: orderItem.returnStatus,
          },
        ],
        errMessage: "WARRANTY_ORDER_NOT_ELIGIBLE",
      };
    }

    const existingSerial = await db.WarrantyRecord.findOne({ where: { serialOrImei: cleanSerial } });
    if (existingSerial) {
      return {
        errCode: 3,
        statusCode: 409,
        code: "WARRANTY_SERIAL_EXISTS",
        details: [{ field: "serialOrImei", value: cleanSerial }],
        errMessage: "Mã IMEI / Serial này đã được kích hoạt trước đó.",
      };
    }

    const existingForItem = await db.WarrantyRecord.count({
      where: { orderItemId: orderItem.id },
    });
    if (existingForItem >= Number(orderItem.quantity || 1)) {
      return {
        errCode: 409,
        statusCode: 409,
        code: "WARRANTY_QUANTITY_EXCEEDED",
        errMessage: "WARRANTY_QUANTITY_EXCEEDED",
      };
    }

    const activatedAt = new Date();
    const expiresAt = new Date(activatedAt);
    expiresAt.setMonth(expiresAt.getMonth() + Number(warrantyMonths || 12));

    const record = await db.WarrantyRecord.create({
      orderItemId: orderItem.id,
      orderId: orderItem.orderId,
      userId: orderItem.order.userId,
      productId: orderItem.productId,
      serialOrImei: cleanSerial,
      warrantyMonths: Number(warrantyMonths || 12),
      activatedAt,
      expiresAt,
      status: "active",
      claimHistory: [
        {
          action: "ACTIVATED",
          note: `Kích hoạt bảo hành ${warrantyMonths} tháng`,
          at: activatedAt.toISOString(),
        },
      ],
    });

    if (record.userId) {
      NotificationService.createNotification(
        {
          userId: record.userId,
          title: "Bảo hành điện tử đã kích hoạt",
          message: `Sản phẩm Serial/IMEI ${cleanSerial} đã được kích hoạt bảo hành ${Number(warrantyMonths || 12)} tháng (đến ${expiresAt.toISOString().slice(0, 10)}).`,
          type: "order",
          link: "/warranty-lookup",
          metadata: { warrantyId: record.id, serialOrImei: cleanSerial, orderId: record.orderId },
        },
        null,
        io,
      ).catch(() => {});
    }

    return { errCode: 0, errMessage: "Đã kích hoạt bảo hành điện tử.", data: record };
  }

  async lookupBySerial(serialOrImei) {
    const cleanSerial = String(serialOrImei || "").trim().toUpperCase();
    if (!cleanSerial) {
      return { errCode: 1, statusCode: 400, errMessage: "Vui lòng nhập mã IMEI hoặc Serial." };
    }

    const record = await db.WarrantyRecord.findOne({
      where: { serialOrImei: cleanSerial },
      include: [
        PRODUCT_INCLUDE,
        { model: db.Order, as: "order", attributes: ["orderCode", "receiverPhone", "orderDate"] },
      ],
    });

    if (!record) {
      return { errCode: 2, statusCode: 404, errMessage: "Không tìm thấy thông tin bảo hành cho mã IMEI/Serial này." };
    }

    const plainRecord = attachProductImage(record);
    const now = Date.now();
    const exp = plainRecord.expiresAt ? new Date(plainRecord.expiresAt).getTime() : 0;
    const daysRemaining = exp > now ? Math.ceil((exp - now) / (24 * 60 * 60 * 1000)) : 0;
    const computedStatus = plainRecord.status === "active" && exp > 0 && exp <= now ? "expired" : plainRecord.status;

    return {
      errCode: 0,
      data: {
        id: plainRecord.id,
        serialOrImei: plainRecord.serialOrImei,
        product: plainRecord.product,
        orderCode: plainRecord.order?.orderCode,
        maskedPhone: maskPhone(plainRecord.order?.receiverPhone),
        warrantyMonths: plainRecord.warrantyMonths,
        activatedAt: plainRecord.activatedAt,
        expiresAt: plainRecord.expiresAt,
        daysRemaining,
        status: computedStatus,
        claimHistory: plainRecord.claimHistory || [],
      },
    };
  }

  async getMyWarranties(userId) {
    const records = await db.WarrantyRecord.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
      include: [
        PRODUCT_INCLUDE,
        { model: db.Order, as: "order", attributes: ["orderCode"] },
      ],
    });
    return { errCode: 0, data: records.map(attachProductImage) };
  }

  async getAllWarranties({ page = 1, limit = 20, status, search } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (safePage - 1) * safeLimit;
    const { Op } = require("sequelize");

    const where = {};
    if (status && status !== "all") {
      where.status = status;
    }
    if (search && String(search).trim()) {
      where.serialOrImei = { [Op.like]: `%${String(search).trim().toUpperCase()}%` };
    }

    const { rows, count } = await db.WarrantyRecord.findAndCountAll({
      where,
      limit: safeLimit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        PRODUCT_INCLUDE,
        { model: db.Order, as: "order", attributes: ["id", "orderCode", "receiverName", "receiverPhone"] },
      ],
    });

    return {
      errCode: 0,
      data: {
        items: rows.map(attachProductImage),
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems: count,
          totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        },
      },
    };
  }

  async addWarrantyClaim(id, { status, note, replacementSerial }, adminId, io = null) {
    const record = await db.WarrantyRecord.findByPk(id);
    if (!record) {
      return { errCode: 1, statusCode: 404, code: "WARRANTY_NOT_FOUND", errMessage: "WARRANTY_NOT_FOUND" };
    }

    const cleanNote = String(note || "").trim();
    const targetStatus = status || record.status;
    if (targetStatus === "void" && !cleanNote) {
      return { errCode: 1, statusCode: 400, code: "VALIDATION_ERROR", details: [{ field: "note", issue: "REQUIRED" }], errMessage: "WARRANTY_VOID_REASON_REQUIRED" };
    }

    const VALID_WARRANTY_TRANSITIONS = {
      active: new Set(["active", "in_repair", "replaced", "void", "expired"]),
      in_repair: new Set(["in_repair", "active", "replaced", "void"]),
      expired: new Set([]),
      void: new Set([]),
      replaced: new Set([]),
    };
    const allowedNext = VALID_WARRANTY_TRANSITIONS[record.status] || new Set();
    if (!allowedNext.has(targetStatus)) {
      return {
        errCode: 409,
        statusCode: 409,
        code: "WARRANTY_INVALID_TRANSITION",
        errMessage: "WARRANTY_INVALID_TRANSITION",
      };
    }
    if (
      ["in_repair", "replaced"].includes(targetStatus) &&
      record.expiresAt &&
      new Date(record.expiresAt) < new Date()
    ) {
      return {
        errCode: 409,
        statusCode: 409,
        code: "WARRANTY_EXPIRED",
        errMessage: "WARRANTY_EXPIRED",
      };
    }

    const history = Array.isArray(record.claimHistory) ? [...record.claimHistory] : [];
    const entry = {
      action: targetStatus,
      note: cleanNote,
      adminId,
      at: new Date().toISOString(),
    };
    if (targetStatus === "replaced" && replacementSerial && String(replacementSerial).trim()) {
      const normalizedRepl = String(replacementSerial).trim().toUpperCase();
      const dupSerial = await db.WarrantyRecord.findOne({ where: { serialOrImei: normalizedRepl } });
      if (dupSerial) {
        return { errCode: 409, statusCode: 409, code: "WARRANTY_SERIAL_EXISTS", errMessage: "WARRANTY_SERIAL_EXISTS" };
      }
      entry.replacementSerial = normalizedRepl;
    }
    history.push(entry);

    await record.update({
      status: targetStatus,
      claimHistory: history,
    });

    if (record.userId) {
      NotificationService.createNotification(
        {
          userId: record.userId,
          title: "Cập nhật trạng thái bảo hành",
          message: `Phiếu bảo hành ${record.serialOrImei} đã chuyển sang "${targetStatus}"${cleanNote ? `: ${cleanNote}` : "."}`,
          type: "order",
          link: "/warranty-lookup",
          metadata: { warrantyId: record.id, serialOrImei: record.serialOrImei, status: targetStatus },
        },
        null,
        io,
      ).catch(() => {});
    }

    return { errCode: 0, errMessage: "Đã cập nhật trạng thái bảo hành.", data: record };
  }

  async expireOutdatedRecords(io = null) {
    const { Op } = require("sequelize");
    const now = new Date();
    const outdated = await db.WarrantyRecord.findAll({
      where: {
        status: "active",
        expiresAt: { [Op.lt]: now },
      },
      limit: 500,
    });

    let expiredCount = 0;
    for (const record of outdated) {
      const history = Array.isArray(record.claimHistory) ? [...record.claimHistory] : [];
      history.push({
        action: "expired",
        note: "Tự động chuyển trạng thái hết hạn bảo hành.",
        at: now.toISOString(),
      });
      await record.update({ status: "expired", claimHistory: history });
      expiredCount += 1;

      if (record.userId) {
        NotificationService.createNotification(
          {
            userId: record.userId,
            title: "Phiếu bảo hành đã hết hạn",
            message: `Phiếu bảo hành cho Serial/IMEI ${record.serialOrImei} đã hết hạn hiệu lực.`,
            type: "order",
            link: "/warranty-lookup",
            metadata: { warrantyId: record.id, serialOrImei: record.serialOrImei, status: "expired" },
          },
          null,
          io,
        ).catch(() => {});
      }
    }

    return { errCode: 0, data: { expiredCount } };
  }

  async deleteWarranty(id, adminId) {
    const record = await db.WarrantyRecord.findByPk(id);
    if (!record) {
      return { errCode: 1, statusCode: 404, code: "WARRANTY_NOT_FOUND", errMessage: "WARRANTY_NOT_FOUND" };
    }
    const snapshot = {
      id: record.id,
      serialOrImei: record.serialOrImei,
      orderId: record.orderId,
      status: record.status,
    };
    await record.destroy();
    if (db.AuditLog) {
      await db.AuditLog.create({
        adminId: adminId || null,
        targetUserId: record.userId || null,
        action: "WARRANTY_DELETE",
        previousState: snapshot,
        newState: null,
        status: "SUCCESS",
      }).catch(() => {});
    }
    return { errCode: 0, data: { id: snapshot.id } };
  }

  async requestCustomerClaim(id, { note, issueImages = [] }, userId, io = null) {
    const record = await db.WarrantyRecord.findByPk(id);
    if (!record) {
      return { errCode: 2, statusCode: 404, code: "WARRANTY_NOT_FOUND", errMessage: "WARRANTY_NOT_FOUND" };
    }
    if (String(record.userId) !== String(userId)) {
      return { errCode: 403, statusCode: 403, code: "FORBIDDEN_RESOURCE_ACCESS", errMessage: "FORBIDDEN" };
    }
    if (["expired", "void", "replaced", "in_repair"].includes(record.status)) {
      return { errCode: 1, statusCode: 409, code: "WARRANTY_NOT_ELIGIBLE", errMessage: "WARRANTY_NOT_ELIGIBLE" };
    }
    if (record.expiresAt && new Date(record.expiresAt) < new Date()) {
      return { errCode: 1, statusCode: 409, code: "WARRANTY_EXPIRED", errMessage: "WARRANTY_EXPIRED" };
    }

    const history = Array.isArray(record.claimHistory) ? [...record.claimHistory] : [];
    history.push({
      action: "CUSTOMER_CLAIM_REQUESTED",
      stage: "pending_review",
      note: String(note || "").trim(),
      images: Array.isArray(issueImages) ? issueImages.slice(0, 5) : [],
      by: userId,
      at: new Date().toISOString(),
    });

    await record.update({ status: "in_repair", claimHistory: history });
    NotificationService.createNotification(
      {
        userId: null,
        title: "Yêu cầu bảo hành mới",
        message: `Khách hàng vừa gửi yêu cầu bảo hành cho Serial/IMEI ${record.serialOrImei}${note ? `: ${String(note).trim()}` : "."}`,
        type: "order",
        link: "/admin/warranties",
        metadata: { warrantyId: record.id, serialOrImei: record.serialOrImei, customerId: userId },
      },
      null,
      io,
    ).catch(() => {});
    return { errCode: 0, data: record };
  }
}

module.exports = new WarrantyService();
