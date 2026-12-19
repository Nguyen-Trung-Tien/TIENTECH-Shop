const db = require("../../models");

const maskPhone = (phone) => {
  if (!phone || phone.length < 4) return "***";
  return `${"*".repeat(Math.max(0, phone.length - 4))}${phone.slice(-4)}`;
};

class WarrantyService {
  async registerWarranty({ orderItemId, serialOrImei, warrantyMonths = 12 }) {
    const cleanSerial = String(serialOrImei || "").trim().toUpperCase();
    if (!cleanSerial) {
      return { errCode: 1, statusCode: 400, errMessage: "Mã IMEI / Serial không hợp lệ." };
    }

    const orderItem = await db.OrderItem.findByPk(orderItemId, {
      include: [{ model: db.Order, as: "order" }],
    });
    if (!orderItem || !orderItem.order) {
      return { errCode: 2, statusCode: 404, errMessage: "Không tìm thấy sản phẩm trong đơn hàng." };
    }

    const existingSerial = await db.WarrantyRecord.findOne({ where: { serialOrImei: cleanSerial } });
    if (existingSerial) {
      return { errCode: 3, statusCode: 409, errMessage: "Mã IMEI / Serial này đã được kích hoạt trước đó." };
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
        { model: db.Product, as: "product", attributes: ["id", "name", "slug", "image"] },
        { model: db.Order, as: "order", attributes: ["orderCode", "receiverPhone", "orderDate"] },
      ],
    });

    if (!record) {
      return { errCode: 2, statusCode: 404, errMessage: "Không tìm thấy thông tin bảo hành cho mã IMEI/Serial này." };
    }

    const now = Date.now();
    const exp = record.expiresAt ? new Date(record.expiresAt).getTime() : 0;
    const daysRemaining = exp > now ? Math.ceil((exp - now) / (24 * 60 * 60 * 1000)) : 0;
    const computedStatus = record.status === "active" && exp > 0 && exp <= now ? "expired" : record.status;

    return {
      errCode: 0,
      data: {
        id: record.id,
        serialOrImei: record.serialOrImei,
        product: record.product,
        orderCode: record.order?.orderCode,
        maskedPhone: maskPhone(record.order?.receiverPhone),
        warrantyMonths: record.warrantyMonths,
        activatedAt: record.activatedAt,
        expiresAt: record.expiresAt,
        daysRemaining,
        status: computedStatus,
        claimHistory: record.claimHistory || [],
      },
    };
  }

  async getMyWarranties(userId) {
    const records = await db.WarrantyRecord.findAll({
      where: { userId },
      order: [["createdAt", "DESC"]],
      include: [
        { model: db.Product, as: "product", attributes: ["id", "name", "slug", "image"] },
        { model: db.Order, as: "order", attributes: ["orderCode"] },
      ],
    });
    return { errCode: 0, data: records };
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
        { model: db.Product, as: "product", attributes: ["id", "name", "slug", "image"] },
        { model: db.Order, as: "order", attributes: ["id", "orderCode", "receiverName", "receiverPhone"] },
      ],
    });

    return {
      errCode: 0,
      data: {
        items: rows,
        pagination: {
          page: safePage,
          limit: safeLimit,
          totalItems: count,
          totalPages: Math.max(1, Math.ceil(count / safeLimit)),
        },
      },
    };
  }

  async addWarrantyClaim(id, { status, note }, adminId) {
    const record = await db.WarrantyRecord.findByPk(id);
    if (!record) {
      return { errCode: 1, statusCode: 404, errMessage: "Không tìm thấy phiếu bảo hành." };
    }

    const history = Array.isArray(record.claimHistory) ? [...record.claimHistory] : [];
    history.push({
      action: status || record.status,
      note: String(note || "").trim(),
      adminId,
      at: new Date().toISOString(),
    });

    await record.update({
      status: status || record.status,
      claimHistory: history,
    });

    return { errCode: 0, errMessage: "Đã cập nhật trạng thái bảo hành.", data: record };
  }

  async requestCustomerClaim(id, { note, issueImages = [] }, userId) {
    const record = await db.WarrantyRecord.findByPk(id);
    if (!record) {
      return { errCode: 2, statusCode: 404, errMessage: "WARRANTY_NOT_FOUND" };
    }
    if (String(record.userId) !== String(userId)) {
      return { errCode: 403, statusCode: 403, errMessage: "FORBIDDEN" };
    }
    if (["expired", "void", "replaced"].includes(record.status)) {
      return { errCode: 1, statusCode: 409, errMessage: "WARRANTY_NOT_ELIGIBLE" };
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
    return { errCode: 0, data: record };
  }
}

module.exports = new WarrantyService();
