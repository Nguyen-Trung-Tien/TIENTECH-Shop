const crypto = require("crypto");
const db = require("../../models");
const { formatDateYYYYMMDDHHmmss } = require("../../utils/dateFormatter");
const OrderService = require("./OrderService");
const { hasPermission, PERMISSIONS } = require("../../config/rbac");
const { getFrontendUrl } = require("../../config/corsConfig");

const sortObject = (obj) => {
  const sorted = {};
  Object.keys(obj)
    .sort()
    .forEach((key) => {
      sorted[key] = obj[key];
    });
  return sorted;
};

const extractOrderCodeFromTxnRef = (txnRef) => {
  const raw = String(txnRef || "").trim();
  if (!raw) return "";
  const match = raw.match(/^(.+)_(\d{10,})$/);
  return match ? match[1] : raw;
};

const buildSignData = (params) =>
  Object.keys(params)
    .sort()
    .map(
      (key) => `${key}=${encodeURIComponent(params[key]).replace(/%20/g, "+")}`,
    )
    .join("&");

const isValidSignature = (secureHash, generatedHash) => {
  if (typeof secureHash !== "string" || typeof generatedHash !== "string") {
    return false;
  }
  const a = Buffer.from(secureHash, "utf8");
  const b = Buffer.from(generatedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const signHmacSha512 = (data, secretKey) =>
  crypto.createHmac("sha512", secretKey).update(data, "utf-8").digest("hex");

const isVnpaySecretConfigured = () => Boolean(process.env.VNP_HASH_SECRET);
const isStrictEnv = () =>
  process.env.NODE_ENV === "production" || process.env.NODE_ENV === "staging";

class VnpayService {
  async createPaymentUrl({ orderCode, user, clientIp }) {
    if (!orderCode) {
      return { statusCode: 400, errCode: 1, code: "VALIDATION_ERROR" };
    }
    if (!isVnpaySecretConfigured() && isStrictEnv()) {
      return { statusCode: 503, errCode: 503, code: "SERVICE_UNAVAILABLE" };
    }

    const orderResult = await OrderService.getOrderByCode(orderCode);
    if (orderResult.errCode !== 0 || !orderResult.data) {
      return { statusCode: 404, errCode: 2, code: "RESOURCE_NOT_FOUND" };
    }

    const order = orderResult.data;
    const isElevated = user && hasPermission(user.role, PERMISSIONS.PAYMENTS_MANAGE);
    if (user && !isElevated && String(order.userId) !== String(user.id)) {
      return { statusCode: 403, errCode: 403, code: "FORBIDDEN_RESOURCE_ACCESS" };
    }

    if (order.status === "cancelled") {
      return { statusCode: 409, errCode: 5, code: "ORDER_ALREADY_CANCELLED" };
    }

    if (order.paymentStatus === "paid") {
      return { statusCode: 409, errCode: 4, code: "CONFLICT" };
    }

    const secureAmount = Number(order.totalPrice);
    if (!Number.isFinite(secureAmount) || secureAmount < 0) {
      return { statusCode: 400, errCode: 3, code: "PAYMENT_AMOUNT_MISMATCH" };
    }

    if (secureAmount === 0) {
      const PaymentService = require("./PaymentService");
      const zeroConfirm = await PaymentService.confirmPaymentFromWebhook({
        orderId: order.id,
        transactionId: `ZERO-${order.orderCode}`,
        method: "vnpay",
        note: "ZERO_AMOUNT_AUTO_CONFIRM",
        amount: 0,
      });
      if (!zeroConfirm || zeroConfirm.errCode !== 0) {
        return {
          statusCode: 500,
          errCode: 1,
          code: zeroConfirm?.code || "INTERNAL_SERVER_ERROR",
        };
      }
      return {
        statusCode: 200,
        errCode: 0,
        data: {
          paymentUrl: null,
          zeroAmountCompleted: true,
          orderCode: order.orderCode,
        },
      };
    }

    const now = new Date();
    const expireDate = new Date(now.getTime() + 25 * 60 * 1000);
    const vnp_Params = {
      vnp_Version: "2.1.0",
      vnp_Command: "pay",
      vnp_TmnCode: process.env.VNP_TMN_CODE,
      vnp_Locale: "vn",
      vnp_CurrCode: "VND",
      vnp_TxnRef: `${orderCode}_${Date.now()}`,
      vnp_OrderInfo: `Thanh toan don hang ${orderCode}`,
      vnp_OrderType: "billpayment",
      vnp_Amount: Math.round(secureAmount * 100),
      vnp_ReturnUrl: process.env.VNP_RETURN_URL,
      vnp_IpAddr: clientIp,
      vnp_CreateDate: formatDateYYYYMMDDHHmmss(now),
      vnp_ExpireDate: formatDateYYYYMMDDHHmmss(expireDate),
    };

    const signData = buildSignData(sortObject(vnp_Params));
    vnp_Params.vnp_SecureHashType = "SHA512";
    vnp_Params.vnp_SecureHash = signHmacSha512(signData, process.env.VNP_HASH_SECRET);

    return {
      statusCode: 200,
      errCode: 0,
      errMessage: "OK",
      data: {
        paymentUrl: `${process.env.VNP_URL}?${buildSignData(vnp_Params)}`,
        orderCode,
      },
    };
  }

  async processReturn(rawQuery) {
    if (!isVnpaySecretConfigured()) {
      return { statusCode: 503, errCode: 503, code: "SERVICE_UNAVAILABLE" };
    }
    const vnp_Params = { ...rawQuery };
    const secureHash = vnp_Params.vnp_SecureHash;
    if (!secureHash) {
      return { statusCode: 400, errCode: 1, code: "PAYMENT_SIGNATURE_INVALID" };
    }

    delete vnp_Params.vnp_SecureHash;
    delete vnp_Params.vnp_SecureHashType;

    const generatedHash = signHmacSha512(
      buildSignData(sortObject(vnp_Params)),
      process.env.VNP_HASH_SECRET,
    );
    if (!isValidSignature(secureHash, generatedHash)) {
      return { statusCode: 400, errCode: 2, code: "PAYMENT_SIGNATURE_INVALID" };
    }

    const orderCode = extractOrderCodeFromTxnRef(vnp_Params.vnp_TxnRef);
    const rspCode = vnp_Params.vnp_ResponseCode;
    const vnpAmount = Number(vnp_Params.vnp_Amount);

    const orderResult = await OrderService.getOrderByCode(orderCode);
    if (orderResult.errCode !== 0 || !orderResult.data) {
      return { statusCode: 404, errCode: 3, code: "RESOURCE_NOT_FOUND" };
    }

    const order = orderResult.data;
    if (!Number.isFinite(vnpAmount) || Math.round(Number(order.totalPrice) * 100) !== vnpAmount) {
      return { statusCode: 400, errCode: 4, code: "PAYMENT_AMOUNT_MISMATCH" };
    }

    const frontendUrl = getFrontendUrl();
    if (rspCode === "00") {
      const PaymentService = require("./PaymentService");
      const confirmRes = await PaymentService.confirmPaymentFromWebhook({
        orderId: order.id,
        transactionId: vnp_Params.vnp_TransactionNo,
        txnRef: vnp_Params.vnp_TxnRef,
        method: "vnpay",
        note: "VNPay Return Auto Confirm",
        amount: vnpAmount,
      });

      return {
        redirectUrl:
          confirmRes?.errCode === 0
            ? `${frontendUrl}/checkout-success/${orderCode}`
            : `${frontendUrl}/checkout-failed/${orderCode}`,
      };
    }

    if (order.paymentStatus !== "paid") {
      const t = await db.sequelize.transaction();
      try {
        const lockedOrder = await db.Order.findByPk(order.id, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });
        if (lockedOrder && lockedOrder.paymentStatus !== "paid") {
          await lockedOrder.update({ paymentStatus: "unpaid" }, { transaction: t });
        }
        await t.commit();
      } catch (err) {
        await t.rollback();
        throw err;
      }
    }
    return { redirectUrl: `${frontendUrl}/checkout-failed/${orderCode}` };
  }

  async processIPN(rawQuery) {
    if (!isVnpaySecretConfigured()) {
      return { RspCode: "99", Message: "Payment gateway misconfigured" };
    }
    const vnp_Params = { ...rawQuery };
    const secureHash = vnp_Params.vnp_SecureHash;
    delete vnp_Params.vnp_SecureHash;
    delete vnp_Params.vnp_SecureHashType;

    const generatedHash = signHmacSha512(
      buildSignData(sortObject(vnp_Params)),
      process.env.VNP_HASH_SECRET,
    );
    if (!isValidSignature(secureHash, generatedHash)) {
      return { RspCode: "97", Message: "Invalid checksum" };
    }

    const orderCode = extractOrderCodeFromTxnRef(vnp_Params.vnp_TxnRef);
    const rspCode = vnp_Params.vnp_ResponseCode;
    const vnp_Amount = vnp_Params.vnp_Amount;

    const orderResult = await OrderService.getOrderByCode(orderCode);
    if (orderResult.errCode !== 0 || !orderResult.data) {
      return { RspCode: "01", Message: "Order not found" };
    }

    const order = orderResult.data;
    if (Math.round(order.totalPrice * 100) !== Number(vnp_Amount)) {
      return { RspCode: "04", Message: "Invalid amount" };
    }
    if (order.paymentStatus === "paid") {
      return { RspCode: "02", Message: "Order already confirmed" };
    }

    if (rspCode === "00") {
      const PaymentService = require("./PaymentService");
      const confirmRes = await PaymentService.confirmPaymentFromWebhook({
        orderId: order.id,
        transactionId: vnp_Params.vnp_TransactionNo,
        txnRef: vnp_Params.vnp_TxnRef,
        method: "vnpay",
        note: "VNPay IPN Auto Confirm",
        amount: vnp_Amount,
      });

      if (confirmRes.errCode === 0) return { RspCode: "00", Message: "Confirm Success" };
      if (confirmRes.errCode === 4) return { RspCode: "04", Message: "Invalid amount" };
      return { RspCode: "02", Message: "Order already confirmed" };
    }

    return { RspCode: "00", Message: "Confirm Success (Payment Failed)" };
  }
}

module.exports = new VnpayService();
module.exports.extractOrderCodeFromTxnRef = extractOrderCodeFromTxnRef;
