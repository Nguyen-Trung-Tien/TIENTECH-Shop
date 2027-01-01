const logger = require("../../../utils/logger");
const db = require("../../../models");
const { deleteCache, deleteCacheByPattern } = require("../../../config/redis");
const SystemSettingService = require("../../system/SystemSettingService");
const EmailService = require("../../common/EmailService");
const { getUserProfileKey } = require("../../user/AuthHelper");
const { calculateRankFromPoints, getHigherRank } = require("../../../utils/loyaltyHelper");

const dispatchOrderStatusSideEffects = async (order, targetStatus, cancelReason = "") => {
  try {
    const cacheTasks = [deleteCacheByPattern("dashboard_*")];
    if (targetStatus === "cancelled") {
      cacheTasks.push(
        deleteCacheByPattern("products_*"),
        deleteCacheByPattern("home_page_*"),
        deleteCacheByPattern("flash_sale_*")
      );
    }
    if (order?.userId && ["delivered", "completed", "cancelled"].includes(targetStatus)) {
      cacheTasks.push(deleteCache(getUserProfileKey(order.userId)));
    }
    await Promise.all(cacheTasks);
  } catch (cacheErr) {
    logger.warn("Failed to invalidate caches after status update:", cacheErr?.message);
  }

  setImmediate(async () => {
    try {
      const user = order?.userId && db.User?.findByPk
        ? await db.User.findByPk(order.userId, {
            attributes: ["id", "username", "email", "phone", "receiveEmail"],
          })
        : null;

      if (targetStatus === "shipping" || targetStatus === "shipped") {
        const notifyShipping = await SystemSettingService.getSetting(
          "EMAIL_NOTIFY_USER_ORDER_SHIPPING",
          true
        );
        if (notifyShipping && notifyShipping !== "false" && user?.email) {
          await EmailService.sendOrderShippingEmail(user, order);
        }
      } else if (targetStatus === "delivered") {
        const notifyDelivered = await SystemSettingService.getSetting(
          "EMAIL_NOTIFY_USER_ORDER_DELIVERED",
          true
        );
        if (notifyDelivered && notifyDelivered !== "false" && user?.email) {
          await EmailService.sendOrderDeliveredEmail(user, order);
        }
      } else if (targetStatus === "cancelled" || targetStatus === "cancel_requested") {
        if (targetStatus === "cancelled") {
          const notifyUserCancel = await SystemSettingService.getSetting(
            "EMAIL_NOTIFY_USER_ORDER_CANCELLED",
            true
          );
          if (notifyUserCancel && notifyUserCancel !== "false" && user?.email) {
            await EmailService.sendOrderCancelledEmail(user, order, cancelReason);
          }
        }

        const notifyAdminCancel = await SystemSettingService.getSetting(
          "EMAIL_NOTIFY_ADMIN_ORDER_CANCELLED",
          true
        );
        if (notifyAdminCancel && notifyAdminCancel !== "false") {
          const adminEmail =
            (await SystemSettingService.getSetting("ADMIN_NOTIFICATION_EMAIL", "")) ||
            (await SystemSettingService.getSetting("STORE_EMAIL", "")) ||
            process.env.EMAIL_USER ||
            "";
          if (adminEmail) {
            await EmailService.sendAdminOrderCancelledEmail(
              adminEmail,
              order,
              user,
              cancelReason || "Khách hàng yêu cầu hủy đơn"
            );
          }
        }
      }
    } catch (mailErr) {
      if (!String(mailErr?.message || "").includes("connection manager was closed")) {
        logger.error("Order status email error:", mailErr?.message || mailErr);
      }
    }
  });
};

const syncOrderCancellationSideEffects = async (
  order,
  cancelReason,
  adminUser = null,
  t_external = null,
) => {
  const t = t_external || (await db.sequelize.transaction());
  try {
    const orderItems = await db.OrderItem.findAll({
      where: { orderId: order.id },
      transaction: t,
    });

    // Sort deterministically by (productId, variantId) to match OrderCreationUseCase and prevent deadlocks
    const sortedOrderItems = [...orderItems].sort((a, b) => {
      const pDiff = Number(a.productId || 0) - Number(b.productId || 0);
      if (pDiff !== 0) return pDiff;
      return Number(a.variantId || 0) - Number(b.variantId || 0);
    });

    for (const item of sortedOrderItems) {
      // INTEGRITY: Skip items that were already returned & restocked to prevent double-restock
      if (["approved", "completed"].includes(item.returnStatus)) {
        continue;
      }

      const product = await db.Product.findByPk(item.productId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      const productBefore = product ? product.totalStock || 0 : 0;
      const productAfter = productBefore + item.quantity;
      if (product) {
        product.totalStock = productAfter;
        product.sold = Math.max(0, (product.sold || 0) - item.quantity);
        const wasFlashSaleOrder =
          item.isFlashSale !== undefined && item.isFlashSale !== null
            ? Boolean(item.isFlashSale)
            : Number(product.flashSaleSold || 0) > 0 && Boolean(product.isFlashSale);
        if (wasFlashSaleOrder && Number(product.flashSaleSold || 0) > 0) {
          product.flashSaleSold = Math.max(
            0,
            Number(product.flashSaleSold || 0) - item.quantity,
          );
        }
        await product.save({ transaction: t });
      }

      if (item.variantId) {
        const variant = await db.ProductVariant.findByPk(item.variantId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (variant) {
          const variantBefore = variant.stock || 0;
          const variantAfter = variantBefore + item.quantity;
          variant.stock = variantAfter;
          await variant.save({ transaction: t });

          if (db.InventoryLog?.create) {
            await db.InventoryLog.create(
              {
                productId: item.productId,
                variantId: variant.id,
                orderId: order.id,
                changeAmount: item.quantity,
                stockBefore: variantBefore,
                stockAfter: variantAfter,
                reason: "order_cancelled",
              },
              { transaction: t },
            );
          }
        }
      } else if (product && db.InventoryLog?.create) {
        await db.InventoryLog.create(
          {
            productId: item.productId,
            variantId: null,
            orderId: order.id,
            changeAmount: item.quantity,
            stockBefore: productBefore,
            stockAfter: productAfter,
            reason: "order_cancelled",
          },
          { transaction: t },
        );
      }
    }

    if (order.voucherCode) {
      const voucher = await db.Voucher.findOne({
        where: { code: order.voucherCode },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (voucher) {
        voucher.usedCount = Math.max(0, (voucher.usedCount || 0) - 1);
        await voucher.save({ transaction: t });
      }
      await db.VoucherUsage.update(
        { status: "cancelled" },
        { where: { orderId: order.id }, transaction: t },
      );
    }

    const history = Array.isArray(order.confirmationHistory)
      ? [...order.confirmationHistory]
      : [];

    const alreadyRefundedPoints = history.some(
      (entry) => entry && entry.action === "loyalty_points_refunded",
    );
    if (order.userId && Number(order.pointsUsed || 0) > 0 && !alreadyRefundedPoints) {
      const userToRefund = await db.User.findByPk(order.userId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
      if (userToRefund) {
        const refundedPts = Number(order.pointsUsed || 0);
        const nextPts = Number(userToRefund.points || 0) + refundedPts;
        const nextRank = getHigherRank(
          userToRefund.rank,
          calculateRankFromPoints(nextPts),
        );
        await userToRefund.update(
          { points: nextPts, rank: nextRank },
          { transaction: t },
        );
        if (db.LoyaltyTransaction?.create) {
          await db.LoyaltyTransaction.create(
            {
              userId: order.userId,
              orderId: order.id,
              type: "adjust",
              points: refundedPts,
              balanceAfter: nextPts,
              description: `Hoan diem do huy don hang ${order.orderCode || order.id}`,
            },
            { transaction: t },
          );
        }
        history.push({
          action: "loyalty_points_refunded",
          pointsRefunded: refundedPts,
          date: new Date().toISOString(),
          actor: "system",
        });
      }
    }

    history.push({
      status: "cancelled",
      date: new Date().toISOString(),
      actor: adminUser
        ? adminUser.name || adminUser.username || adminUser.email || "Admin"
        : "customer",
      reason: cancelReason,
    });
    order.confirmationHistory = history;
    order.cancelReason = cancelReason;
    await order.save({ transaction: t });

    if (order.paymentStatus === "paid") {
      const payment = await db.Payment.findOne({
        where: { orderId: order.id },
        transaction: t,
      });
      if (payment) {
        const PaymentService = require("../PaymentService");
        const refundRes = await PaymentService.refundPayment(
          payment.id,
          `Order Cancelled: ${cancelReason}`,
          t,
        );
        if (refundRes && refundRes.errCode !== 0) {
          throw new Error(
            refundRes.errMessage || "Hoàn tiền đơn hàng thất bại.",
          );
        }
        order.paymentStatus =
          refundRes?.data?.status === "refund_pending"
            ? "refund_pending"
            : "refunded";
        await order.save({ transaction: t });
      }
    }

    if (!t_external) await t.commit();
  } catch (error) {
    if (!t_external) await t.rollback();
    logger.error("Error in syncOrderCancellationSideEffects:", error);
    throw error;
  }
};

module.exports = { dispatchOrderStatusSideEffects, syncOrderCancellationSideEffects };
