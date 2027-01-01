const logger = require("../../../utils/logger");
const db = require("../../../models");
const crypto = require("crypto");
const axios = require("axios");
const { formatDateYYYYMMDDHHmmss, formatDateHHmmss } = require("../../../utils/dateFormatter");
const { deleteCacheByPattern } = require("../../../config/redis");
const { sendOrderConfirmedEmail } = require("../../common/EmailService");

const executeRefund = async (order, payment, method, amountToRefund = null) => {
  if (!order || !method) {
    return { success: false, message: "Missing order or method" };
  }

  if (method === "vnpay" && payment) {
    try {
      const vnp_TmnCode = process.env.VNP_TMN_CODE;
      const vnp_HashSecret = process.env.VNP_HASH_SECRET;
      // Default to sandbox API if missing
      const vnp_Api = process.env.VNP_API || "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction";
      
      const vnp_RequestId = formatDateHHmmss();
      const vnp_Version = "2.1.0";
      const vnp_Command = "refund";
      const isPartial = amountToRefund && Number(amountToRefund) < Number(payment.amount);
      const vnp_TransactionType = isPartial ? "03" : "02"; // 02: Full Refund, 03: Partial Refund
      
      const vnp_Amount = Math.round(Number(amountToRefund || payment.amount) * 100);
      const txnRefMatch = String(payment.note || "").match(/\[vnp_TxnRef:([^\]]+)\]/);
      const vnp_TxnRef = payment.vnpTxnRef || (txnRefMatch ? txnRefMatch[1] : order.orderCode);
      const vnp_OrderInfo = `Hoan tien GD ${vnp_TxnRef}`;
      const vnp_TransactionNo = payment.transactionId || "";
      
      const vnp_TransactionDate = formatDateYYYYMMDDHHmmss(payment.createdAt); 
      const vnp_CreateBy = "Admin";
      const vnp_CreateDate = formatDateYYYYMMDDHHmmss();
      const vnp_IpAddr = "127.0.0.1";
      
      const signData = [
        vnp_RequestId,
        vnp_Version,
        vnp_Command,
        vnp_TmnCode,
        vnp_TransactionType,
        vnp_TxnRef,
        vnp_Amount,
        vnp_TransactionNo,
        vnp_TransactionDate,
        vnp_CreateBy,
        vnp_CreateDate,
        vnp_IpAddr,
        vnp_OrderInfo,
      ].join("|");

      const hmac = crypto.createHmac("sha512", vnp_HashSecret);
      const vnp_SecureHash = hmac.update(signData).digest("hex");

      const dataObj = {
        vnp_RequestId,
        vnp_Version,
        vnp_Command,
        vnp_TmnCode,
        vnp_TransactionType,
        vnp_TxnRef,
        vnp_Amount,
        vnp_TransactionNo,
        vnp_TransactionDate,
        vnp_CreateBy,
        vnp_CreateDate,
        vnp_IpAddr,
        vnp_OrderInfo,
        vnp_SecureHash,
      };

      const response = await axios.post(vnp_Api, dataObj);
      const resData = response.data;
      
      if (resData && resData.vnp_ResponseCode === "00") {
        return { success: true, message: "VNPay Refund Success" };
      } else {
        logger.error("VNPay Refund API Error Response:", resData);
        return {
          success: false,
          message: `VNPay Refund Failed: ${resData?.vnp_ResponseCode || "UNKNOWN"} - ${resData?.vnp_Message || "No details"}`,
        };
      }
    } catch (e) {
      logger.error("VNPay Refund API Request failed:", e.message);
      return { success: false, message: `VNPay API Error: ${e.message}` };
    }
  }
  
  // Gateways without automated refund API integration (PayPal/MoMo/Bank) must NOT be falsely marked refunded.
  // Transition to refund_pending so accounting completes manual refund with reconciliation reference.
  return {
    success: false,
    pendingManual: true,
    message: `MANUAL_REFUND_REQUIRED:${method || "unknown"}`,
  };
};

const completePayment = async (id, transactionId) => {
  const t = await db.sequelize.transaction();
  try {
    const payment = await db.Payment.findByPk(id, {
      transaction: t,
      ...(t?.LOCK?.UPDATE ? { lock: t.LOCK.UPDATE } : {}),
    });
    if (!payment) {
      await t.rollback();
      return { errCode: 1, statusCode: 404, code: "PAYMENT_NOT_FOUND", errMessage: "PAYMENT_NOT_FOUND" };
    }

    if (payment.status !== "pending") {
      await t.rollback();
      return {
        errCode: 400,
        statusCode: 400,
        code: "PAYMENT_INVALID_TRANSITION",
        errMessage: "PAYMENT_INVALID_TRANSITION",
      };
    }

    payment.transactionId =
      transactionId || payment.transactionId || `DH${payment.orderId}`;

    payment.status = "completed";
    payment.paymentDate = new Date();
    await payment.save({ transaction: t });

    const order = await db.Order.findByPk(payment.orderId, {
      include: [{ model: db.OrderItem, as: "orderItems" }],
      transaction: t,
      ...(t?.LOCK?.UPDATE ? { lock: t.LOCK.UPDATE } : {}),
    });

    let shouldSendConfirmedEmail = false;

    if (order) {
      if (order.status === "cancelled") {
        await t.rollback();
        return {
          errCode: 400,
          statusCode: 400,
          code: "ORDER_INVALID_TRANSITION",
          errMessage: "ORDER_INVALID_TRANSITION",
        };
      }
      const prevStatus = order.status;
      order.paymentStatus = "paid";
      if (order.status === "pending") order.status = "confirmed";
      await order.save({ transaction: t });

      if (order.status === "confirmed" && prevStatus !== "confirmed") {
        shouldSendConfirmedEmail = true;
      }
    }

    await t.commit();

    try {
      await deleteCacheByPattern("dashboard_*");
    } catch (cacheErr) {
      logger.warn("Failed to invalidate dashboard cache:", cacheErr?.message);
    }

    if (shouldSendConfirmedEmail) {
      try {
        const user = await db.User.findByPk(order.userId);
        if (user && user.email) {
          await sendOrderConfirmedEmail(user, order);
        }
      } catch (emailErr) {
        logger.error("Failed to send confirmation email:", emailErr);
      }
    }

    return { errCode: 0, errMessage: "Payment completed", data: payment };
  } catch (e) {
    if (t && !t.finished) {
      try {
        await t.rollback();
      } catch (rollbackErr) {
        logger.error("Rollback failed:", rollbackErr);
      }
    }
    logger.error("Error completePayment:", e);
    return { errCode: -1, errMessage: e.message || "Internal server error" };
  }
};

const refundPayment = async (id, note = "", t_external = null) => {
  const t = t_external || await db.sequelize.transaction();
  try {
    const payment = await db.Payment.findByPk(id, {
      transaction: t,
      ...(t?.LOCK?.UPDATE ? { lock: t.LOCK.UPDATE } : {}),
    });
    if (!payment) {
      if (!t_external) await t.rollback();
      return { errCode: 1, statusCode: 404, code: "PAYMENT_NOT_FOUND", errMessage: "PAYMENT_NOT_FOUND" };
    }

    // SECURITY: Prevent double-refund or refunding unpaid/failed payments.
    // Allow refunding "completed" payments, or confirming a manual refund from "refund_pending".
    if (!["completed", "refund_pending"].includes(payment.status)) {
      if (!t_external) await t.rollback();
      return {
        errCode: 400,
        statusCode: 400,
        code: "PAYMENT_INVALID_TRANSITION",
        errMessage: "PAYMENT_INVALID_TRANSITION",
      };
    }

    const order = await db.Order.findByPk(payment.orderId, {
      transaction: t,
      ...(t?.LOCK?.UPDATE ? { lock: t.LOCK.UPDATE } : {}),
    });

    const method = (payment.method || order?.paymentMethod || "").toLowerCase();
    const isOnlineMethod = ["momo", "paypal", "vnpay", "bank"].includes(method);

    let nextPaymentStatus = "refunded";
    let nextOrderPaymentStatus = "refunded";

    // If already refund_pending and admin calls refundPayment directly (not from auto-cancel), confirm manual refund.
    if (payment.status === "completed" && isOnlineMethod && order) {
      const refundResult = await executeRefund(order, payment, method);
      if (!refundResult.success) {
        if (refundResult.pendingManual) {
          nextPaymentStatus = "refund_pending";
          nextOrderPaymentStatus = "refund_pending";
        } else {
          if (!t_external) await t.rollback();
          return {
            errCode: 3,
            statusCode: 502,
            code: "PAYMENT_REFUND_FAILED",
            errMessage: `Refund failed: ${refundResult.message}`,
          };
        }
      }
    }

    payment.status = nextPaymentStatus;
    payment.note = note
      ? `${payment.note ? `${payment.note}\n` : ""}${note}`
      : payment.note || "";
    await payment.save({ transaction: t });

    if (order) {
      order.paymentStatus = nextOrderPaymentStatus;
      await order.save({ transaction: t });
    }

    if (!t_external) {
      await t.commit();
      try {
        await deleteCacheByPattern("dashboard_*");
      } catch (cacheErr) {
        logger.warn("Failed to invalidate dashboard cache:", cacheErr?.message);
      }
    }
    const paymentData = typeof payment.toJSON === "function" ? payment.toJSON() : { ...payment };
    paymentData.refundNote = payment.note || "";
    return {
      errCode: 0,
      errMessage:
        nextPaymentStatus === "refund_pending"
          ? "Payment marked as refund_pending (manual refund required)"
          : "Payment refunded",
      data: paymentData,
    };
  } catch (e) {
    if (!t_external && t && !t.finished) await t.rollback();
    logger.error("Error refundPayment:", e);
    return { errCode: 1, errMessage: e.message || "Error refunding payment" };
  }
};

module.exports = { executeRefund, completePayment, refundPayment };
