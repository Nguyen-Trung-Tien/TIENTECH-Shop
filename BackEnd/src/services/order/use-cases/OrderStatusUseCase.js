const logger = require("../../../utils/logger");
const db = require("../../../models");
const { hasPermission, PERMISSIONS } = require("../../../config/rbac");
const { deleteCacheByPattern } = require("../../../config/redis");
const {
  calculateRankFromPoints,
  getHigherRank,
  calculatePointsEarned,
} = require("../../../utils/loyaltyHelper");
const { VALID_ORDER_TRANSITIONS: VALID_ADMIN_TRANSITIONS } = require("./OrderStateMachine");
const {
  dispatchOrderStatusSideEffects,
  syncOrderCancellationSideEffects,
} = require("./OrderCancellationHelper");

const validateCustomerStatusTransition = (currentStatus, targetStatus) => {
  if (targetStatus === "cancelled" || targetStatus === "cancel_requested") {
    if (currentStatus === "pending") {
      return { valid: true, resolvedStatus: "cancelled" };
    }
    if (
      ["confirmed", "processing", "shipped", "shipping"].includes(currentStatus)
    ) {
      return { valid: true, resolvedStatus: "cancel_requested" };
    }
    return {
      valid: false,
      message: `Không thể hủy đơn hàng ở trạng thái ${currentStatus}.`,
    };
  }

  if (targetStatus === "completed") {
    if (currentStatus === "delivered") {
      return { valid: true, resolvedStatus: "completed" };
    }
    return {
      valid: false,
      message:
        "Khách hàng chỉ có thể xác nhận hoàn thành khi đơn hàng đã giao (delivered).",
    };
  }

  return {
    valid: false,
    message: "Khách hàng không có quyền chuyển sang trạng thái này.",
  };
};

const validateAdminStatusTransition = (currentStatus, targetStatus) => {
  if (currentStatus === "cancel_requested") {
    if (["cancelled", "confirmed", "processing"].includes(targetStatus)) {
      return { valid: true };
    }
    return {
      valid: false,
      message:
        "Từ trạng thái cancel_requested, Admin chỉ có thể duyệt (cancelled) hoặc từ chối (confirmed/processing).",
    };
  }

  const allowed = VALID_ADMIN_TRANSITIONS[currentStatus] || [];
  if (allowed.includes(targetStatus)) {
    return { valid: true };
  }
  return {
    valid: false,
    message: `Invalid transition from ${currentStatus} to ${targetStatus}`,
  };
};

const updateOrderStatus = async (
  id,
  status,
  currentUser = null,
  cancelReason = "",
) => {
  const t = await db.sequelize.transaction();
  try {
    const order = await db.Order.findByPk(id, {
      include: [{ model: db.OrderItem, as: "orderItems" }],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) {
      await t.rollback();
      return { errCode: 1, errMessage: "Order not found" };
    }

    const currentStatus = order.status;
    const isElevated = Boolean(
      currentUser && hasPermission(currentUser.role, PERMISSIONS.ORDERS_UPDATE),
    );
    const isCustomer = currentUser && !isElevated;

    // 1. CUSTOMER STATE MACHINE
    if (isCustomer) {
      if (String(order.userId) !== String(currentUser.id)) {
        await t.rollback();
        return { errCode: 403, errMessage: "Forbidden", status: 403 };
      }

      if (status === "cancelled" || status === "cancel_requested") {
        if (currentStatus === "pending") {
          order.status = "cancelled";
          const effectiveReason = cancelReason || "Khách hàng hủy đơn.";
          await syncOrderCancellationSideEffects(
            order,
            effectiveReason,
            currentUser,
            t,
          );
          await t.commit();
          await dispatchOrderStatusSideEffects(order, "cancelled", effectiveReason);
          return {
            errCode: 0,
            errMessage: "Đã hủy đơn hàng thành công.",
            data: order,
          };
        } else if (
          ["confirmed", "processing", "shipped", "shipping"].includes(
            currentStatus,
          )
        ) {
          order.status = "cancel_requested";
          const effectiveReason =
            cancelReason || "Khách hàng gửi yêu cầu hủy đơn.";
          order.cancelReason = effectiveReason;
          const history = Array.isArray(order.confirmationHistory)
            ? [...order.confirmationHistory]
            : [];
          history.push({
            status: "cancel_requested",
            date: new Date().toISOString(),
            actor:
              currentUser?.name ||
              currentUser?.username ||
              currentUser?.email ||
              "Khách hàng",
            reason: effectiveReason,
          });
          order.confirmationHistory = history;
          await order.save({ transaction: t });
          await t.commit();
          await dispatchOrderStatusSideEffects(
            order,
            "cancel_requested",
            effectiveReason,
          );

          return {
            errCode: 0,
            errMessage: "Đã gửi yêu cầu hủy đơn hàng đến Admin.",
            data: order,
          };
        } else if (currentStatus === "cancel_requested") {
          await t.rollback();
          return {
            errCode: 2,
            errMessage:
              "Đơn hàng đã được gửi yêu cầu hủy trước đó, vui lòng chờ Admin xử lý.",
          };
        } else if (currentStatus === "cancelled") {
          await t.rollback();
          return {
            errCode: 2,
            errMessage: "Đơn hàng này đã bị hủy trước đó.",
          };
        } else {
          await t.rollback();
          return {
            errCode: 2,
            errMessage: `Không thể hủy đơn hàng ở trạng thái ${currentStatus}.`,
          };
        }
      } else if (status === "completed") {
        // Customer can ONLY confirm completed from delivered (STRICT REQUIREMENT: NO completed from shipped/shipping)
        if (currentStatus === "delivered") {
          order.status = "completed";
        } else {
          await t.rollback();
          return {
            errCode: 2,
            errMessage:
              "Khách hàng chỉ có thể xác nhận đã nhận hàng khi đơn ở trạng thái 'delivered'.",
          };
        }
      } else {
        await t.rollback();
        return {
          errCode: 2,
          errMessage: "Khách hàng không có quyền chuyển sang trạng thái này.",
        };
      }
    } else {
      // 2. ADMIN STATE MACHINE
      if (currentStatus === "cancel_requested") {
        if (status === "cancelled") {
          // Admin approves cancellation
          order.status = "cancelled";
          await syncOrderCancellationSideEffects(
            order,
            cancelReason || "Admin chấp thuận yêu cầu hủy đơn.",
            currentUser,
            t,
          );
        } else if (["confirmed", "processing", "shipping", "shipped"].includes(status)) {
          // Admin rejects cancellation -> revert back to previous fulfillment status
          order.status = status;
          order.cancelReason = null;
          const history = Array.isArray(order.confirmationHistory)
            ? order.confirmationHistory
            : [];
          history.push({
            status,
            date: new Date().toISOString(),
            actor: currentUser?.username || "Admin",
            reason: cancelReason || "Admin từ chối yêu cầu hủy đơn hàng",
          });
          order.confirmationHistory = history;
        } else {
          await t.rollback();
          return {
            errCode: 2,
            errMessage:
              "Từ trạng thái cancel_requested, Admin chỉ có thể duyệt (cancelled) hoặc từ chối (confirmed/processing/shipping/shipped).",
          };
        }
      } else {
        if (!VALID_ADMIN_TRANSITIONS[currentStatus]?.includes(status)) {
          await t.rollback();
          return {
            errCode: 2,
            errMessage: `Invalid transition from ${currentStatus} to ${status}`,
          };
        }

        order.status = status;
        if (status === "cancelled") {
          await syncOrderCancellationSideEffects(
            order,
            cancelReason || "Admin hủy đơn.",
            currentUser,
            t,
          );
        }
      }
    }

    const history = Array.isArray(order.confirmationHistory)
      ? [...order.confirmationHistory]
      : [];

    // When order is delivered or completed:
    // - Online prepaid orders MUST already be paid before delivery/completion.
    // - COD orders collect cash on delivery, so mark paymentStatus = "paid" & complete Payment.
    if (["delivered", "completed"].includes(status)) {
      const paymentMethod = String(order.paymentMethod || "cod").toLowerCase();
      if (paymentMethod !== "cod" && order.paymentStatus !== "paid") {
        await t.rollback();
        return {
          errCode: 400,
          statusCode: 400,
          code: "ORDER_PAYMENT_REQUIRED",
          errMessage: "ORDER_PAYMENT_REQUIRED",
        };
      }

      if (paymentMethod === "cod") {
        order.paymentStatus = "paid";
      }
      if (!order.deliveredAt) {
        order.deliveredAt = new Date();
      }

      if (paymentMethod === "cod") {
        const existingPayment = await db.Payment.findOne({
          where: { orderId: order.id },
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (existingPayment) {
          await existingPayment.update(
            {
              status: "completed",
              transactionId:
                existingPayment.transactionId ||
                (order.orderCode
                  ? `DH${order.orderCode.replace(/^#?ORD/i, "")}`
                  : `DH${Date.now()}${order.id}`),
              paymentDate: existingPayment.paymentDate || new Date(),
            },
            { transaction: t },
          );
        } else {
          await db.Payment.create(
            {
              orderId: order.id,
              userId: order.userId,
              amount: order.totalPrice,
              method: "cod",
              status: "completed",
              transactionId: order.orderCode
                ? `DH${order.orderCode.replace(/^#?ORD/i, "")}`
                : `DH${Date.now()}${order.id}`,
              paymentDate: new Date(),
            },
            { transaction: t },
          );
        }
      }

      const alreadyAwardedLoyalty = history.some(
        (entry) => entry && entry.action === "loyalty_points_awarded",
      );
      if (order.userId && !alreadyAwardedLoyalty) {
        const earnedPoints = calculatePointsEarned(order.totalPrice);
        const loyaltyUser = await db.User.findByPk(order.userId, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (loyaltyUser) {
          const nextPoints = Math.max(
            0,
            Number(loyaltyUser.points || 0) + earnedPoints,
          );
          const nextRank = getHigherRank(
            loyaltyUser.rank,
            calculateRankFromPoints(nextPoints),
          );
          await loyaltyUser.update(
            { points: nextPoints, rank: nextRank },
            { transaction: t },
          );
          if (earnedPoints > 0 && db.LoyaltyTransaction?.create) {
            await db.LoyaltyTransaction.create(
              {
                userId: order.userId,
                orderId: order.id,
                type: "earn",
                points: earnedPoints,
                balanceAfter: nextPoints,
                description: `Tich diem tu don hang ${order.orderCode || order.id}`,
              },
              { transaction: t },
            );
          }
          history.push({
            action: "loyalty_points_awarded",
            pointsAwarded: earnedPoints,
            newRank: nextRank,
            date: new Date().toISOString(),
            actor: "system",
          });
        }
      }
    }

    if (status !== "cancelled") {
      history.push({
        status,
        date: new Date().toISOString(),
        actor: currentUser ? currentUser.username || currentUser.email : "system",
        reason: cancelReason || "",
      });
    }
    order.confirmationHistory = history;

    await order.save({ transaction: t });
    await t.commit();

    if (currentUser?.id && isElevated && db.AuditLog?.create) {
      db.AuditLog.create({
        adminId: currentUser.id,
        targetUserId: order.userId || null,
        action: "ORDER_STATUS_UPDATED",
        previousState: { status: currentStatus },
        newState: {
          orderId: order.id,
          orderCode: order.orderCode,
          status: order.status,
          paymentStatus: order.paymentStatus,
        },
        reason: cancelReason || null,
        status: "SUCCESS",
      }).catch(() => {});
    }

    await dispatchOrderStatusSideEffects(order, status, cancelReason);

    return {
      errCode: 0,
      errMessage: "Update order status successfully",
      data: order,
    };
  } catch (error) {
    await t.rollback();
    logger.error("Error in updateOrderStatus:", error);
    return { errCode: 2, errMessage: error.message || "Lỗi hệ thống." };
  }
};

const deleteOrder = async (id) => {
  try {
    const order = await db.Order.findByPk(id);
    if (!order) {
      return { errCode: 1, statusCode: 404, code: "ORDER_NOT_FOUND", errMessage: "ORDER_NOT_FOUND" };
    }
    // SECURITY: Financial orders (paid, refund_pending, refunded) or active orders are strictly immutable.
    if (order.status !== "cancelled" || order.paymentStatus !== "unpaid") {
      return {
        errCode: 403,
        statusCode: 403,
        code: "FINANCIAL_RECORD_IMMUTABLE",
        errMessage: "FINANCIAL_RECORD_IMMUTABLE",
      };
    }
    await order.destroy();
    return { errCode: 0, errMessage: "Delete order successfully" };
  } catch (e) {
    logger.error("Error in deleteOrder:", e);
    throw e;
  }
};

const updatePaymentStatus = async (id, paymentStatus) => {
  const t = await db.sequelize.transaction();
  try {
    const order = await db.Order.findByPk(id, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) {
      await t.rollback();
      return { errCode: 1, statusCode: 404, code: "ORDER_NOT_FOUND", errMessage: "ORDER_NOT_FOUND" };
    }
    if (order.status === "cancelled" && paymentStatus === "paid") {
      await t.rollback();
      return {
        errCode: 400,
        statusCode: 400,
        code: "ORDER_INVALID_TRANSITION",
        errMessage: "ORDER_INVALID_TRANSITION",
      };
    }
    // SECURITY: Refunds must go through PaymentRefundService to trigger/record gateway reconciliation.
    if (paymentStatus === "refunded" && order.paymentStatus !== "refund_pending") {
      await t.rollback();
      return {
        errCode: 400,
        statusCode: 400,
        code: "USE_REFUND_ENDPOINT",
        errMessage: "USE_REFUND_ENDPOINT",
      };
    }
    // Prevent reverting paid/refunded/refund_pending back to unpaid
    if (
      ["paid", "refunded", "refund_pending"].includes(order.paymentStatus) &&
      paymentStatus === "unpaid"
    ) {
      await t.rollback();
      return {
        errCode: 400,
        statusCode: 400,
        code: "PAYMENT_INVALID_TRANSITION",
        errMessage: "PAYMENT_INVALID_TRANSITION",
      };
    }

    order.paymentStatus = paymentStatus;
    if (paymentStatus === "paid" && order.status === "pending") {
      order.status = "confirmed";
    }

    const payment = await db.Payment.findOne({
      where: { orderId: order.id },
      transaction: t,
    });

    if (payment) {
      if (paymentStatus === "paid") {
        payment.status = "completed";
        payment.paymentDate = new Date();
      } else if (paymentStatus === "refunded") {
        payment.status = "refunded";
      } else {
        payment.status = "pending";
      }
      if (!payment.transactionId) {
        payment.transactionId = order.orderCode
          ? `DH${order.orderCode.replace(/^#?ORD/i, "")}`
          : `DH${Date.now()}${order.id}`;
      }
      await payment.save({ transaction: t });
    }

    await order.save({ transaction: t });
    await t.commit();

    try {
      await deleteCacheByPattern("dashboard_*");
    } catch (cacheErr) {
      logger.warn("Failed to invalidate dashboard cache:", cacheErr?.message);
    }

    return {
      errCode: 0,
      errMessage: "Update payment status successfully",
      data: order,
    };
  } catch (e) {
    await t.rollback();
    logger.error("Error in updatePaymentStatus:", e);
    return { errCode: 2, errMessage: e.message || "Internal server error" };
  }
};

const changePaymentMethod = async (
  orderId,
  newPaymentMethod,
  currentUser = null,
) => {
  const t = await db.sequelize.transaction();
  try {
    if (!orderId || !newPaymentMethod) {
      await t.rollback();
      return {
        errCode: 1,
        errMessage: "Thiếu thông tin đơn hàng hoặc phương thức thanh toán mới.",
      };
    }

    const normalizedMethod = String(newPaymentMethod).toLowerCase();
    const ALLOWED_METHODS = ["cod", "bank", "paypal", "momo", "vnpay"];
    if (!ALLOWED_METHODS.includes(normalizedMethod)) {
      await t.rollback();
      return {
        errCode: 2,
        errMessage: `Phương thức thanh toán '${newPaymentMethod}' không hợp lệ.`,
      };
    }

    // Tìm order theo ID hoặc orderCode
    let order;
    if (isNaN(orderId)) {
      order = await db.Order.findOne({
        where: { orderCode: orderId },
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
    } else {
      order = await db.Order.findByPk(orderId, {
        transaction: t,
        lock: t.LOCK.UPDATE,
      });
    }

    if (!order) {
      await t.rollback();
      return {
        errCode: 3,
        errMessage: "Không tìm thấy đơn hàng.",
      };
    }

    // Bảo mật: Người dùng chỉ được sửa đơn của chính mình, trừ nhân viên có quyền ORDERS_UPDATE
    const { hasPermission, PERMISSIONS } = require("../../../config/rbac");
    const isElevated = Boolean(
      currentUser && hasPermission(currentUser.role, PERMISSIONS.ORDERS_UPDATE),
    );
    if (
      currentUser &&
      !isElevated &&
      String(order.userId) !== String(currentUser.id)
    ) {
      await t.rollback();
      return {
        errCode: 4,
        errMessage:
          "Bạn không có quyền thay đổi phương thức thanh toán cho đơn hàng này.",
      };
    }

    // Kiểm tra trạng thái thanh toán
    if (order.paymentStatus === "paid") {
      await t.rollback();
      return {
        errCode: 5,
        errMessage:
          "Đơn hàng này đã được thanh toán thành công, không thể đổi phương thức.",
      };
    }

    // Kiểm tra trạng thái đơn hàng: Chỉ cho phép đổi khi đang pending hoặc confirmed chưa xuất kho
    const DISALLOWED_ORDER_STATUSES = [
      "shipped",
      "shipping",
      "delivered",
      "completed",
      "cancelled",
    ];
    if (DISALLOWED_ORDER_STATUSES.includes(order.status)) {
      await t.rollback();
      return {
        errCode: 6,
        errMessage: `Không thể đổi phương thức thanh toán khi đơn hàng đang ở trạng thái '${order.status}'.`,
      };
    }

    const oldMethod = order.paymentMethod;
    order.paymentMethod = normalizedMethod;

    // Ghi nhận lịch sử
    const history = Array.isArray(order.confirmationHistory)
      ? [...order.confirmationHistory]
      : [];
    history.push({
      timestamp: new Date().toISOString(),
      action: "change_payment_method",
      from: oldMethod,
      to: normalizedMethod,
      actor: currentUser?.username || "customer",
    });
    order.confirmationHistory = history;

    await order.save({ transaction: t });
    await t.commit();

    return {
      errCode: 0,
      errMessage: "Cập nhật phương thức thanh toán thành công.",
      data: order,
    };
  } catch (e) {
    await t.rollback();
    logger.error("Error in changePaymentMethod:", e);
    return {
      errCode: 7,
      errMessage: e.message || "Lỗi cập nhật phương thức thanh toán.",
    };
  }
};

const bulkUpdateOrderStatus = async (
  orderIds,
  status,
  currentUser = null,
  reason = "",
) => {
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    return {
      errCode: 1,
      errMessage: "Danh sách đơn hàng không được để trống.",
    };
  }
  if (orderIds.length > 50) {
    return {
      errCode: 1,
      errMessage: "Tối đa chỉ xử lý 50 đơn hàng mỗi lần.",
    };
  }
  if (
    status === "cancelled" &&
    (typeof reason !== "string" || !reason.trim())
  ) {
    return {
      errCode: 1,
      errMessage: "Vui lòng nhập lý do khi hủy đơn hàng hàng loạt.",
    };
  }

  const seen = new Set();
  const uniqueIds = [];
  for (const rawId of orderIds) {
    const key = String(rawId).trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueIds.push(rawId);
  }

  if (uniqueIds.length === 0) {
    return {
      errCode: 1,
      errMessage: "Danh sách đơn hàng không hợp lệ.",
    };
  }

  const results = [];
  let successCount = 0;
  let failureCount = 0;

  // Sort unique IDs deterministically to reduce deadlock risk across concurrent bulk requests
  const sortedIds = [...uniqueIds].sort((a, b) => {
    const na = Number(a);
    const nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return String(a).localeCompare(String(b));
  });

  for (const rawId of sortedIds) {
    try {
      // Each order runs in its own ACID transaction with row-level LOCK.UPDATE inside updateOrderStatus
      const res = await updateOrderStatus(rawId, status, currentUser, reason);
      if (res && res.errCode === 0 && res.data) {
        results.push({
          id: res.data.id ?? rawId,
          orderCode: res.data.orderCode || null,
          userId: res.data.userId || null,
          status: res.data.status || status,
          success: true,
          message: res.errMessage,
        });
        successCount++;
      } else {
        results.push({
          id: rawId,
          orderCode: null,
          userId: null,
          status: null,
          success: false,
          message: res?.errMessage || "Không thể cập nhật trạng thái đơn hàng.",
        });
        failureCount++;
      }
    } catch (itemErr) {
      logger.error(
        `Error in bulkUpdateOrderStatus for order ${rawId}:`,
        itemErr,
      );
      results.push({
        id: rawId,
        orderCode: null,
        userId: null,
        status: null,
        success: false,
        message: itemErr?.message || "Lỗi hệ thống khi cập nhật đơn hàng.",
      });
      failureCount++;
    }
  }

  return {
    errCode: 0,
    errMessage: `Đã xử lý ${successCount}/${uniqueIds.length} đơn hàng (${failureCount} thất bại).`,
    data: {
      total: uniqueIds.length,
      successCount,
      failureCount,
      results,
    },
  };
};

module.exports = {
  VALID_ADMIN_TRANSITIONS,
  validateCustomerStatusTransition,
  validateAdminStatusTransition,
  syncOrderCancellationSideEffects,
  updateOrderStatus,
  bulkUpdateOrderStatus,
  deleteOrder,
  updatePaymentStatus,
  changePaymentMethod,
};
