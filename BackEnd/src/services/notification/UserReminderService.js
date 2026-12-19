const { Op } = require("sequelize");
const db = require("../../models");
const NotificationService = require("./NotificationService");
const { getRedisClient } = require("../../config/redis");
const logger = require("../../utils/logger");

const ONE_HOUR = 60 * 60;
const ONE_DAY = 24 * ONE_HOUR;

const hasSentRecently = async (dedupeKey, ttlSeconds = ONE_DAY) => {
  try {
    const redis = getRedisClient();
    if (redis && redis.isOpen) {
      const exists = await redis.get(dedupeKey);
      if (exists) return true;
      await redis.setEx(dedupeKey, ttlSeconds, "1");
      return false;
    }
  } catch {
    // Fall through gracefully when Redis is unavailable
  }
  return false;
};

const notifyAlreadyExistsInDb = async (userId, typeTag, entityId) => {
  try {
    const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const existing = await db.Notification.findOne({
      where: {
        userId,
        createdAt: { [Op.gte]: since },
        message: { [Op.like]: `%${entityId}%` },
        type: typeTag,
      },
      attributes: ["id"],
    });
    return Boolean(existing);
  } catch {
    return false;
  }
};

class UserReminderService {
  async sendExpiringWarrantyReminders(io = null) {
    const now = new Date();
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const records = await db.WarrantyRecord.findAll({
      where: {
        status: "active",
        expiresAt: { [Op.between]: [now, in30Days] },
      },
      include: [{ model: db.Product, as: "product", attributes: ["id", "name"] }],
      limit: 50,
    });

    let sent = 0;
    for (const r of records) {
      if (!r.userId) continue;
      const key = `reminder:warranty_expiring:${r.id}`;
      if (await hasSentRecently(key, 7 * ONE_DAY)) continue;
      if (await notifyAlreadyExistsInDb(r.userId, "system", r.serialOrImei)) continue;

      const daysLeft = Math.max(
        1,
        Math.ceil((new Date(r.expiresAt).getTime() - Date.now()) / (24 * 60 * 60 * 1000)),
      );
      await NotificationService.createNotification(
        {
          userId: r.userId,
          type: "system",
          title: "Bảo hành thiết bị sắp hết hạn",
          message: `Thiết bị ${r.product?.name || "của bạn"} (Serial: ${r.serialOrImei}) chỉ còn ${daysLeft} ngày bảo hành. Hãy kiểm tra và gửi yêu cầu nếu cần.`,
          link: "/my-hub?tab=warranties",
          metadata: { reminderKind: "warranty_expiring", warrantyId: r.id },
        },
        null,
        io,
      );
      sent += 1;
    }
    return sent;
  }

  async sendUnpaidOrderReminders(io = null) {
    const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const orders = await db.Order.findAll({
      where: {
        status: "pending",
        paymentMethod: { [Op.in]: ["vnpay", "paypal", "bank", "momo"] },
        paymentStatus: { [Op.ne]: "paid" },
        createdAt: { [Op.between]: [dayAgo, thirtyMinAgo] },
      },
      attributes: ["id", "userId", "orderCode", "paymentMethod", "totalPrice"],
      limit: 50,
    });

    let sent = 0;
    for (const o of orders) {
      if (!o.userId) continue;
      const key = `reminder:unpaid_order:${o.id}`;
      if (await hasSentRecently(key, 6 * ONE_HOUR)) continue;
      if (await notifyAlreadyExistsInDb(o.userId, "order", o.orderCode)) continue;

      await NotificationService.createNotification(
        {
          userId: o.userId,
          type: "order",
          title: "Đơn hàng đang chờ thanh toán",
          message: `Đơn hàng ${o.orderCode} vẫn chưa hoàn tất thanh toán. Vui lòng thanh toán sớm để giữ hàng.`,
          link: `/orders-detail/${o.id}`,
          metadata: { reminderKind: "unpaid_order", orderId: o.id },
        },
        null,
        io,
      );
      sent += 1;
    }
    return sent;
  }

  async sendReviewReminders(io = null) {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const orders = await db.Order.findAll({
      where: {
        status: { [Op.in]: ["delivered", "completed"] },
        updatedAt: { [Op.between]: [sevenDaysAgo, twoDaysAgo] },
      },
      attributes: ["id", "userId", "orderCode"],
      limit: 50,
    });

    let sent = 0;
    for (const o of orders) {
      if (!o.userId) continue;
      const key = `reminder:review:${o.id}`;
      if (await hasSentRecently(key, 7 * ONE_DAY)) continue;
      if (await notifyAlreadyExistsInDb(o.userId, "order", o.orderCode)) continue;

      await NotificationService.createNotification(
        {
          userId: o.userId,
          type: "order",
          title: "Đánh giá sản phẩm đã mua",
          message: `Bạn cảm thấy thế nào về đơn hàng ${o.orderCode}? Hãy để lại đánh giá để chia sẻ trải nghiệm và tích điểm Loyalty.`,
          link: `/orders-detail/${o.id}`,
          metadata: { reminderKind: "review_reminder", orderId: o.id },
        },
        null,
        io,
      );
      sent += 1;
    }
    return sent;
  }

  async processAllReminders(io = null) {
    try {
      const [warrantyCount, unpaidCount, reviewCount] = await Promise.all([
        this.sendExpiringWarrantyReminders(io).catch((err) => {
          logger.error({ err: err?.message }, "warranty reminder error");
          return 0;
        }),
        this.sendUnpaidOrderReminders(io).catch((err) => {
          logger.error({ err: err?.message }, "unpaid order reminder error");
          return 0;
        }),
        this.sendReviewReminders(io).catch((err) => {
          logger.error({ err: err?.message }, "review reminder error");
          return 0;
        }),
      ]);
      return { warrantyCount, unpaidCount, reviewCount };
    } catch (error) {
      logger.error({ err: error?.message }, "UserReminderService.processAllReminders error");
      return { warrantyCount: 0, unpaidCount: 0, reviewCount: 0 };
    }
  }
}

module.exports = new UserReminderService();
