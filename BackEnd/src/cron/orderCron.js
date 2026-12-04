const logger = require("../utils/logger");
const cron = require("node-cron");
const db = require("../models");
const { Op } = require("sequelize");
const OrderService = require("../services/order/OrderService");
const { acquireCronLock, releaseLock } = require("../config/redis");

/**
 * Tự động hủy các đơn hàng chưa thanh toán (unpaid) quá hạn (30 phút)
 * để giải phóng tồn kho & ghi nhận inventory_logs.
 * Có distributed lock chống chạy trùng giữa các instance.
 */
const cancelExpiredPendingOrders = async (expirationMinutes = 30) => {
  const lockToken = await acquireCronLock("order_cleanup", 540);
  if (!lockToken) return { skipped: true, cancelledCount: 0 };

  logger.info("[Cron] Checking for expired unpaid orders...");
  let cancelledCount = 0;
  try {
    const expirationTime = new Date(Date.now() - expirationMinutes * 60 * 1000);

    const expiredOrders = await db.Order.findAll({
      where: {
        status: "pending",
        paymentStatus: "unpaid",
        paymentMethod: { [Op.in]: ["vnpay", "paypal", "momo"] },
        createdAt: { [Op.lt]: expirationTime },
      },
    });

    if (expiredOrders.length > 0) {
      logger.info(`[Cron] Found ${expiredOrders.length} expired orders. Cancelling...`);
      for (const order of expiredOrders) {
        try {
          await OrderService.updateOrderStatus(
            order.id,
            "cancelled",
            null,
            "SYSTEM_AUTO_CANCEL_PAYMENT_TIMEOUT",
          );
          cancelledCount += 1;
          logger.info(`[Cron] Cancelled order ID: ${order.id}`);
        } catch (orderErr) {
          logger.error(`[Cron] Failed to cancel expired order ${order.id}:`, orderErr?.message);
        }
      }
    }
  } catch (error) {
    logger.error("[Cron] Error in unpaid order cleanup job:", error);
  } finally {
    await releaseLock("cron:order_cleanup", lockToken);
  }

  return { skipped: false, cancelledCount };
};

const initOrderCron = () => {
  return cron.schedule("*/10 * * * *", async () => {
    await cancelExpiredPendingOrders(30);
  });
};

module.exports = { initOrderCron, cancelExpiredPendingOrders };
