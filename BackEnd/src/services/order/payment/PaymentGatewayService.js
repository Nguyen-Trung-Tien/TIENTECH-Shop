const logger = require("../../../utils/logger");
const db = require("../../../models");
const { sendOrderConfirmedEmail } = require("../../common/EmailService");
const { acquireLock, releaseLock } = require("../../../config/redis");
const PaypalService = require("../PaypalService");

const confirmPaymentFromWebhook = async ({
  orderId,
  transactionId,
  txnRef = null,
  method,
  note,
  amount = null,
}) => {
  const lockKey = `payment_confirm_${orderId}`;
  const lockToken = await acquireLock(lockKey, 15);
  if (!lockToken) {
    return { errCode: 429, errMessage: "Payment is currently being processed" };
  }

  const t = await db.sequelize.transaction();
  try {
    const order = await db.Order.findByPk(orderId, {
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) {
      await t.rollback();
      return { errCode: 3, errMessage: "Order not found" };
    }

    if (order.status === "cancelled") {
      // Late payment on an already-cancelled order: persist audit trail & notify admins for manual refund/reconciliation
      const lateNote = `[LATE_PAYMENT_PENDING_REFUND]${txnRef ? ` [vnp_TxnRef:${txnRef}]` : ""} txn=${transactionId || "N/A"} amount=${amount ?? order.totalPrice}`;
      let latePayment = await db.Payment.findOne({ where: { orderId }, transaction: t });
      if (latePayment) {
        latePayment.transactionId = transactionId || latePayment.transactionId;
        latePayment.note = latePayment.note ? `${latePayment.note} | ${lateNote}` : lateNote;
        await latePayment.save({ transaction: t });
      } else {
        await db.Payment.create(
          {
            orderId,
            userId: order.userId,
            amount: order.totalPrice,
            method: method || order.paymentMethod || "vnpay",
            note: lateNote,
            transactionId: transactionId || `LATE-${Date.now()}-${orderId}`,
            status: "failed",
            paymentDate: new Date(),
          },
          { transaction: t },
        );
      }
      if (db.AuditLog?.create) {
        await db.AuditLog.create(
          {
            userId: order.userId || null,
            action: "LATE_PAYMENT_ON_CANCELLED_ORDER",
            entity: "Order",
            entityId: String(order.id),
            newState: {
              orderCode: order.orderCode,
              transactionId,
              txnRef,
              amount: amount ?? order.totalPrice,
              method,
            },
          },
          { transaction: t },
        );
      }
      await t.commit();
      logger.error(
        { orderId: order.id, orderCode: order.orderCode, transactionId, txnRef },
        "CRITICAL: Late payment received for cancelled order — requires refund/reconciliation",
      );
      return { errCode: 5, errMessage: "Order has been cancelled", latePaymentRecorded: true };
    }

    // Idempotency check: if order is already paid, return success without duplicate processing
    if (order.paymentStatus === "paid") {
      const existingPayment = await db.Payment.findOne({ where: { orderId }, transaction: t });
      await t.rollback();
      return {
        errCode: 0,
        errMessage: "Order already confirmed and paid",
        alreadyPaid: true,
        data: existingPayment || order,
      };
    }

    // Validate amount if sent from provider (support raw VND or VNPay 100x scaled VND)
    if (amount !== null) {
      const expectedRaw = Math.round(Number(order.totalPrice));
      const expectedScaled = Math.round(Number(order.totalPrice) * 100);
      const incoming = Math.round(Number(amount));
      if (incoming !== expectedRaw && incoming !== expectedScaled) {
        await t.rollback();
        return { errCode: 4, errMessage: "Invalid amount from provider" };
      }
    }

    const txnRefTag = txnRef ? `[vnp_TxnRef:${txnRef}]` : "";
    const composedNote = [note, txnRefTag].filter(Boolean).join(" ").trim();

    let payment = await db.Payment.findOne({ where: { orderId }, transaction: t });
    if (payment) {
      payment.status = "completed";
      payment.transactionId = transactionId || payment.transactionId;
      payment.paymentDate = new Date();
      payment.note = composedNote
        ? `${payment.note ? payment.note + " | " : ""}${composedNote}`
        : payment.note;
      await payment.save({ transaction: t });
    } else {
      payment = await db.Payment.create(
        {
          orderId,
          userId: order.userId,
          amount: order.totalPrice,
          method: method || order.paymentMethod || "vnpay",
          note: composedNote || "Verified Webhook Confirmation",
          transactionId: transactionId || `TXN${Date.now()}${orderId}`,
          status: "completed",
          paymentDate: new Date(),
        },
        { transaction: t }
      );
    }

    const prevStatus = order.status;
    order.paymentStatus = "paid";
    if (order.status === "pending") {
      order.status = "confirmed";
    }

    const history = Array.isArray(order.confirmationHistory) ? order.confirmationHistory : [];
    history.push({
      status: order.status,
      date: new Date().toISOString(),
      actor: "Payment Provider Webhook",
      action: `Confirmed payment via ${method || "online"}`,
    });
    order.confirmationHistory = history;
    await order.save({ transaction: t });

    await t.commit();

    // Async notification & email
    setImmediate(async () => {
      try {
        const user = await db.User.findByPk(order.userId);
        if (prevStatus !== "confirmed") {
          await sendOrderConfirmedEmail(user, order);
        }
      } catch (mailErr) {
        logger.error("Webhook notification email error:", mailErr.message);
      }
    });

    return {
      errCode: 0,
      errMessage: "Payment confirmed successfully",
      alreadyPaid: false,
      data: payment,
    };
  } catch (e) {
    await t.rollback();
    logger.error("Error confirmPaymentFromWebhook:", e);
    return { errCode: 1, errMessage: e.message || "Internal server error" };
  } finally {
    await releaseLock(lockKey, lockToken);
  }
};

const createPaypalCheckoutOrder = async (orderPayload = {}, user = null) => {
  if (!user?.id) {
    return { errCode: 401, statusCode: 401, errMessage: "Vui lòng đăng nhập để thanh toán." };
  }

  if (!PaypalService.isPaypalConfigured()) {
    return {
      errCode: 503,
      statusCode: 503,
      errMessage: "Thanh toán PayPal chưa được cấu hình đầy đủ trên máy chủ.",
    };
  }

  const OrderCreationUseCase = require("./use-cases/OrderCreationUseCase");
  const OrderStatusUseCase = require("./use-cases/OrderStatusUseCase");

  const sanitizedOrderPayload = { ...orderPayload };
  delete sanitizedOrderPayload.paymentStatus;
  delete sanitizedOrderPayload.paypalDetails;

  const orderRes = await OrderCreationUseCase.createOrder(
    {
      ...sanitizedOrderPayload,
      userId: user.id,
      paymentMethod: "paypal",
    },
    user
  );

  if (!orderRes || orderRes.errCode !== 0 || !orderRes.data) {
    return orderRes || { errCode: 1, statusCode: 400, errMessage: "Không thể tạo đơn hàng." };
  }

  const order = orderRes.data;

  if (Number(order.totalPrice) <= 0) {
    await OrderStatusUseCase.updateOrderStatus(
      order.id,
      "cancelled",
      { id: user.id, role: "admin" },
      "Đơn hàng 0đ không hỗ trợ PayPal"
    );
    return {
      errCode: 1,
      statusCode: 400,
      errMessage: "Đơn hàng 0đ không cần thanh toán qua PayPal, vui lòng chọn COD.",
    };
  }

  const ppRes = await PaypalService.createPaypalOrder({
    orderCode: order.orderCode,
    totalPriceVnd: order.totalPrice,
  });

  if (!ppRes || ppRes.errCode !== 0 || !ppRes.data?.paypalOrderId) {
    await OrderStatusUseCase.updateOrderStatus(
      order.id,
      "cancelled",
      { id: user.id, role: "admin" },
      "Khởi tạo thanh toán PayPal thất bại"
    );
    return {
      errCode: ppRes?.errCode || 502,
      statusCode: ppRes?.errCode === 503 ? 503 : 502,
      errMessage: ppRes?.errMessage || "Không thể khởi tạo giao dịch PayPal.",
    };
  }

  await db.Payment.create({
    orderId: order.id,
    userId: order.userId,
    amount: order.totalPrice,
    method: "paypal",
    transactionId: ppRes.data.paypalOrderId,
    status: "pending",
    note: JSON.stringify({
      expectedUsd: ppRes.data.usdAmount,
      currency: ppRes.data.currency,
    }),
  });

  return {
    errCode: 0,
    errMessage: "Khởi tạo thanh toán PayPal thành công",
    data: {
      order,
      paypalOrderId: ppRes.data.paypalOrderId,
      usdAmount: ppRes.data.usdAmount,
      currency: ppRes.data.currency,
    },
  };
};

const capturePaypalCheckoutOrder = async ({ orderId, paypalOrderId }, user = null) => {
  if (!user?.id) {
    return { errCode: 401, statusCode: 401, errMessage: "Vui lòng đăng nhập để thanh toán." };
  }

  if (!PaypalService.isPaypalConfigured()) {
    return {
      errCode: 503,
      statusCode: 503,
      errMessage: "Thanh toán PayPal chưa được cấu hình đầy đủ trên máy chủ.",
    };
  }

  const order = await db.Order.findByPk(orderId);
  if (!order) {
    return { errCode: 3, statusCode: 404, errMessage: "Không tìm thấy đơn hàng." };
  }

  const { hasPermission, PERMISSIONS } = require("../../../config/rbac");
  const isElevated = hasPermission(user.role, PERMISSIONS.PAYMENTS_MANAGE);
  if (!isElevated && String(order.userId) !== String(user.id)) {
    return {
      errCode: 403,
      statusCode: 403,
      errMessage: "Bạn không có quyền xác nhận thanh toán đơn hàng này.",
    };
  }

  if (String(order.paymentMethod || "").toLowerCase() !== "paypal") {
    return {
      errCode: 4,
      statusCode: 400,
      errMessage: "Đơn hàng này không sử dụng phương thức PayPal.",
    };
  }

  if (order.status === "cancelled") {
    return {
      errCode: 5,
      statusCode: 400,
      errMessage: "Đơn hàng đã bị hủy, không thể xác nhận thanh toán.",
    };
  }

  if (order.paymentStatus === "paid") {
    return {
      errCode: 0,
      errMessage: "Đơn hàng đã được thanh toán",
      alreadyPaid: true,
      data: order,
    };
  }

  const pendingPayment = await db.Payment.findOne({ where: { orderId: order.id } });
  if (
    !pendingPayment ||
    String(pendingPayment.method || "").toLowerCase() !== "paypal" ||
    pendingPayment.transactionId !== paypalOrderId
  ) {
    return {
      errCode: 4,
      statusCode: 400,
      errMessage: "Mã giao dịch PayPal không khớp với đơn hàng.",
    };
  }

  let expectedUsd = null;
  try {
    const meta = JSON.parse(pendingPayment.note || "{}");
    if (meta.expectedUsd) expectedUsd = Number(meta.expectedUsd);
  } catch {
    expectedUsd = null;
  }
  if (!expectedUsd || !Number.isFinite(expectedUsd)) {
    expectedUsd = Number(await PaypalService.convertVndToUsd(order.totalPrice));
  }

  const captureRes = await PaypalService.capturePaypalOrder(paypalOrderId);
  if (!captureRes || captureRes.errCode !== 0 || !captureRes.data) {
    return {
      errCode: captureRes?.errCode || 502,
      statusCode: captureRes?.errCode === 503 ? 503 : 400,
      errMessage: captureRes?.errMessage || "Xác thực thanh toán PayPal thất bại.",
    };
  }

  const capturedCurrency = String(captureRes.data.currency || "").toUpperCase();
  const capturedUsd = Number(captureRes.data.amountUsd);
  if (
    capturedCurrency !== "USD" ||
    !Number.isFinite(capturedUsd) ||
    Math.abs(capturedUsd - expectedUsd) > 0.01
  ) {
    return {
      errCode: 4,
      statusCode: 400,
      errMessage: "Số tiền thanh toán PayPal không khớp với giá trị đơn hàng.",
    };
  }

  if (captureRes.data.customId && String(captureRes.data.customId) !== String(order.orderCode)) {
    return {
      errCode: 4,
      statusCode: 400,
      errMessage: "Mã tham chiếu đơn hàng PayPal không khớp.",
    };
  }

  const confirmRes = await confirmPaymentFromWebhook({
    orderId: order.id,
    transactionId: captureRes.data.captureId || paypalOrderId,
    method: "paypal",
    note: `PayPal Capture ${captureRes.data.captureId} (${captureRes.data.amountUsd} USD)`,
    amount: order.totalPrice,
  });

  if (!confirmRes || confirmRes.errCode !== 0) {
    return confirmRes;
  }

  const updatedOrder = await db.Order.findByPk(order.id, {
    include: [{ model: db.OrderItem, as: "orderItems" }],
  });

  return {
    errCode: 0,
    errMessage: "Thanh toán PayPal thành công!",
    data: updatedOrder || order,
  };
};

module.exports = { confirmPaymentFromWebhook, createPaypalCheckoutOrder, capturePaypalCheckoutOrder };
