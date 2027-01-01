const logger = require("../../utils/logger");
const db = require("../../models");
const { hasPermission, PERMISSIONS } = require("../../config/rbac");
const { getAllPayments, getPaymentById, getPaymentSummary } = require("./payment/PaymentQueryService");
const { executeRefund, completePayment, refundPayment } = require("./payment/PaymentRefundService");
const { confirmPaymentFromWebhook, createPaypalCheckoutOrder, capturePaypalCheckoutOrder } = require("./payment/PaymentGatewayService");

const createPayment = async (data, actor = null) => {
  const t = await db.sequelize.transaction();
  try {
    const { orderId, note } = data;
    const method = data.method || data.paymentMethod;

    if (!orderId) {
      await t.rollback();
      return { errCode: 2, errMessage: "Missing required orderId" };
    }

    const order = await db.Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) {
      await t.rollback();
      return { errCode: 3, errMessage: "Order not found" };
    }

    if (order.status === "cancelled") {
      await t.rollback();
      return { errCode: 5, errMessage: "Order has been cancelled" };
    }

    if (actor && !hasPermission(actor.role, PERMISSIONS.PAYMENTS_MANAGE)) {
      if (String(order.userId) !== String(actor.id)) {
        await t.rollback();
        return { errCode: 403, errMessage: "Forbidden", status: 403 };
      }
    }

    if (order.paymentStatus === "paid" || order.status === "completed") {
      await t.rollback();
      return {
        errCode: 4,
        errMessage: "Order has already been paid. Please create a new order.",
      };
    }

    // CRITICAL: Amount MUST ALWAYS be taken from Order in DB, client amount is strictly ignored!
    const secureAmount = Number(order.totalPrice);

    let payment = await db.Payment.findOne({
      where: { orderId },
      transaction: t,
    });

    if (payment) {
      if (payment.status === "completed") {
        await t.rollback();
        return {
          errCode: 5,
          errMessage: "Payment already exists and completed for this order",
          data: payment,
        };
      }
      // If already exists but pending, return existing pending payment intent
      if (method && payment.method !== method) {
        payment.method = method;
        await payment.save({ transaction: t });
      }
      await t.commit();
      return {
        errCode: 0,
        errMessage: "Payment intent retrieved",
        data: payment,
      };
    }

    const transactionId = data.transactionId || `DH${Date.now()}${orderId}`;

    // SECURITY: Customers can NEVER mark payment as completed directly.
    // Any payment created via API endpoint starts as "pending" (intent).
    // Only verified Webhook/IPN or admin via secure backend can mark completed.
    payment = await db.Payment.create(
      {
        orderId,
        userId: order.userId,
        amount: secureAmount,
        method: method || order.paymentMethod || "cod",
        note: note || "",
        transactionId,
        status: "pending",
      },
      { transaction: t }
    );

    await t.commit();

    return {
      errCode: 0,
      errMessage: "Payment intent created successfully",
      data: payment,
    };
  } catch (e) {
    await t.rollback();
    logger.error("Error createPayment:", e);
    return { errCode: 1, errMessage: e.message || "Internal server error" };
  }
};

const updatePayment = async (orderId, data) => {
  const t = await db.sequelize.transaction();
  try {
    const order = await db.Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) {
      await t.rollback();
      return { errCode: 2, errMessage: "Order not found" };
    }

    let payment = await db.Payment.findOne({
      where: { orderId },
      transaction: t,
      lock: t.LOCK.UPDATE,
    });

    const statusMap = {
      paid: "completed",
      refunded: "refunded",
      unpaid: "pending",
    };
    const paymentStatus = statusMap[data.paymentStatus] || "pending";

    if (order.status === "cancelled" && paymentStatus === "completed") {
      await t.rollback();
      return {
        errCode: 400,
        code: "ORDER_INVALID_TRANSITION",
        errMessage: "Cannot mark a cancelled order as paid",
      };
    }

    if (paymentStatus === "refunded") {
      const method = order.paymentMethod?.toLowerCase();
      const isOnlineMethod = ["momo", "paypal", "vnpay", "bank"].includes(
        method
      );

      if (isOnlineMethod) {
        const refundResult = await executeRefund(order, payment, method);
        if (!refundResult.success) {
          await t.rollback();
          return {
            errCode: 3,
            errMessage: `Refund failed: ${refundResult.message}`,
          };
        }
      }
    }

    if (!payment) {
      payment = await db.Payment.create(
        {
          orderId,
          userId: data.userId || order.userId,
          amount: data.amount || order.totalPrice,
          method: data.method || order.paymentMethod || "cod",
          status: paymentStatus,
          transactionId: data.transactionId || `DH${Date.now()}${orderId}`,
          note: data.note || "",
        },
        { transaction: t }
      );
    } else {
      await payment.update(
        {
          amount: data.amount || payment.amount,
          method: data.method || payment.method,
          status: paymentStatus,
          transactionId: data.transactionId || payment.transactionId,
          note: data.note || payment.note,
        },
        { transaction: t }
      );
    }

    const orderStatusMap = {
      completed: "paid",
      refunded: "refunded",
      pending: "unpaid",
    };
    await order.update(
      {
        paymentStatus: orderStatusMap[paymentStatus] || "unpaid",
      },
      { transaction: t }
    );

    await t.commit();

    const updatedOrder = await db.Order.findByPk(orderId, {
      include: [{ model: db.Payment, as: "payment" }],
    });

    return {
      errCode: 0,
      errMessage: "Payment updated successfully",
      data: updatedOrder.toJSON(),
    };
  } catch (e) {
    if (t && !t.finished) {
      try {
        await t.rollback();
      } catch (rollbackErr) {
        logger.error("Rollback failed in updatePayment:", rollbackErr);
      }
    }
    logger.error("Error updatePayment:", e);
    return { errCode: 1, errMessage: e.message || "Lỗi cập nhật thanh toán" };
  }
};

const deletePayment = async (id) => {
  try {
    const payment = await db.Payment.findByPk(id);
    if (!payment) return { errCode: 1, errMessage: "Payment not found" };
    await payment.destroy();
    return { errCode: 0, errMessage: "Payment deleted successfully" };
  } catch (e) {
    logger.error("Error deletePayment:", e);
    throw e;
  }
};

module.exports = {
  executeRefund,
  getAllPayments,
  getPaymentById,
  createPayment,
  confirmPaymentFromWebhook,
  createPaypalCheckoutOrder,
  capturePaypalCheckoutOrder,
  updatePayment,
  deletePayment,
  completePayment,
  refundPayment,
  getPaymentSummary,
};
