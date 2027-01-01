const crypto = require("crypto");
const db = require("../../models");
const NotificationService = require("../notification/NotificationService");

const SHIPPING_NOTIFY_LABELS = {
  delivering: {
    title: "Đơn hàng đang trên đường giao",
    body: (code) => `Đơn hàng #${code} đang được giao đến bạn. Vui lòng giữ liên lạc điện thoại.`,
  },
  delivered: {
    title: "Giao hàng thành công",
    body: (code) => `Đơn hàng #${code} đã được giao thành công. Cảm ơn bạn đã mua sắm tại TIENTECH Shop!`,
  },
  delivery_fail: {
    title: "Giao hàng không thành công",
    body: (code) => `Đơn vị vận chuyển chưa thể giao đơn #${code}. Vui lòng kiểm tra thông tin liên hệ.`,
  },
  returning: {
    title: "Đơn hàng đang hoàn về",
    body: (code) => `Đơn hàng #${code} đang trong quá trình hoàn về kho.`,
  },
  returned: {
    title: "Đơn hàng đã hoàn về kho",
    body: (code) => `Đơn hàng #${code} đã được hoàn trả về kho TIENTECH Shop.`,
  },
  cancelled: {
    title: "Vận đơn đã bị hủy",
    body: (code) => `Vận đơn của đơn hàng #${code} đã được hủy.`,
  },
};

const ALLOWED_SHIPPING_STATUSES = new Set([
  "ready_to_pick",
  "picking",
  "picked",
  "storing",
  "in_transit",
  "delivering",
  "delivered",
  "delivery_fail",
  "returning",
  "returned",
  "cancelled",
]);

const PROVIDER_STATUS_MAP = {
  ready_to_pick: "ready_to_pick",
  picking: "picking",
  picked: "picked",
  storing: "storing",
  transporting: "in_transit",
  sorting: "in_transit",
  in_transit: "in_transit",
  delivering: "delivering",
  delivered: "delivered",
  delivery_fail: "delivery_fail",
  return: "returning",
  return_transporting: "returning",
  returning: "returning",
  returned: "returned",
  cancel: "cancelled",
  cancelled: "cancelled",
};

const verifyWebhookSignature = (provider, headers = {}, rawBody = null) => {
  const secret =
    provider === "ghtk"
      ? process.env.GHTK_WEBHOOK_SECRET || process.env.SHIPPING_WEBHOOK_SECRET
      : process.env.GHN_WEBHOOK_SECRET || process.env.SHIPPING_WEBHOOK_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, statusCode: 503, code: "SERVICE_UNAVAILABLE" };
    }
    // In dev/test without secret configured, allow only when explicitly opted out
    return process.env.NODE_ENV === "test"
      ? { ok: true }
      : { ok: false, statusCode: 401, code: "WEBHOOK_SECRET_NOT_CONFIGURED" };
  }

  const providedSig = String(
    headers["x-webhook-signature"] ||
      headers["x-signature"] ||
      headers["x-shipping-token"] ||
      headers["token"] ||
      "",
  ).trim();

  if (!providedSig) {
    return { ok: false, statusCode: 401, code: "UNAUTHORIZED" };
  }

  const payloadString = rawBody
    ? typeof rawBody === "string"
      ? rawBody
      : JSON.stringify(rawBody)
    : "";
  const expectedHmac = crypto
    .createHmac("sha256", secret)
    .update(payloadString)
    .digest("hex");

  const sigBuf = Buffer.from(providedSig);
  const hmacBuf = Buffer.from(expectedHmac);
  const secretBuf = Buffer.from(secret);

  const matchHmac =
    sigBuf.length === hmacBuf.length && crypto.timingSafeEqual(sigBuf, hmacBuf);
  const matchToken =
    sigBuf.length === secretBuf.length && crypto.timingSafeEqual(sigBuf, secretBuf);

  if (!matchHmac && !matchToken) {
    return { ok: false, statusCode: 401, code: "INVALID_WEBHOOK_SIGNATURE" };
  }

  return { ok: true };
};

const PROVINCE_BASE_FEES = {
  "ho chi minh": 22000,
  "tp ho chi minh": 22000,
  "ha noi": 25000,
  "da nang": 28000,
  "can tho": 30000,
};

const normalize = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

const DEFAULT_FREESHIP_THRESHOLD = 1000000;

const calculateFee = ({
  provider = "ghn",
  province = "",
  weightGrams = 1000,
  orderTotal = 0,
  freeshipThreshold = DEFAULT_FREESHIP_THRESHOLD,
} = {}) => {
  const safeProvider = ["ghn", "ghtk"].includes(String(provider).toLowerCase())
    ? String(provider).toLowerCase()
    : "ghn";
  const key = normalize(province);
  let base = PROVINCE_BASE_FEES[key];
  if (base === undefined && key) {
    const matchedProvince = Object.keys(PROVINCE_BASE_FEES).find((p) => key.includes(p));
    base = matchedProvince ? PROVINCE_BASE_FEES[matchedProvince] : 35000;
  }
  if (base === undefined) base = 35000;
  const extraKg = Math.max(0, Math.ceil((Number(weightGrams) - 1000) / 1000));
  const rawFee = base + extraKg * (safeProvider === "ghtk" ? 5000 : 6000);
  const threshold = Number.isFinite(Number(freeshipThreshold)) && Number(freeshipThreshold) >= 0
    ? Number(freeshipThreshold)
    : DEFAULT_FREESHIP_THRESHOLD;
  const isFreeShip = Number(orderTotal) >= threshold;
  const fee = isFreeShip ? 0 : rawFee;
  const days = base <= 25000 ? 2 : 4;
  const estimatedDeliveryAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  return {
    errCode: 0,
    data: {
      provider: safeProvider,
      fee,
      originalFee: rawFee,
      isFreeShip,
      freeshipThreshold: threshold,
      estimatedDays: days,
      estimatedDeliveryAt,
      mode: process.env.GHN_API_TOKEN || process.env.GHTK_API_TOKEN ? "live" : "sandbox",
    },
  };
};

const calculateFeeAsync = async (params = {}) => {
  let threshold = DEFAULT_FREESHIP_THRESHOLD;
  try {
    const SystemSettingService = require("../system/SystemSettingService");
    const configured = Number(
      await SystemSettingService.getSetting("FREESHIP_MIN_ORDER", DEFAULT_FREESHIP_THRESHOLD),
    );
    if (Number.isFinite(configured) && configured >= 0) {
      threshold = configured;
    }
  } catch {
    threshold = DEFAULT_FREESHIP_THRESHOLD;
  }
  return calculateFee({ ...params, freeshipThreshold: threshold });
};

const createShipment = async (orderId, { provider = "ghn" } = {}, io = null) => {
  const order = await db.Order.findByPk(orderId);
  if (!order) return { errCode: 1, statusCode: 404, errMessage: "ORDER_NOT_FOUND" };

  if (["cancelled", "delivered", "completed"].includes(order.status)) {
    return {
      errCode: 400,
      statusCode: 400,
      code: "ORDER_INVALID_TRANSITION",
      errMessage: "ORDER_INVALID_TRANSITION",
    };
  }
  const payMethod = String(order.paymentMethod || "cod").toLowerCase();
  if (payMethod !== "cod" && order.paymentStatus !== "paid") {
    return {
      errCode: 400,
      statusCode: 400,
      code: "ORDER_PAYMENT_REQUIRED",
      errMessage: "ORDER_PAYMENT_REQUIRED",
    };
  }
  if (order.trackingCode) {
    return {
      errCode: 409,
      statusCode: 409,
      code: "SHIPMENT_ALREADY_EXISTS",
      errMessage: "SHIPMENT_ALREADY_EXISTS",
    };
  }

  const safeProvider = ["ghn", "ghtk"].includes(String(provider).toLowerCase())
    ? String(provider).toLowerCase()
    : "ghn";
  const trackingCode = `${safeProvider.toUpperCase()}-${order.orderCode || order.id}-${Date.now().toString().slice(-5)}`;
  const eta = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);

  await order.update({
    shippingProvider: safeProvider,
    trackingCode,
    shippingStatus: "ready_to_pick",
    estimatedDeliveryAt: eta,
    shippingMeta: { createdAt: new Date().toISOString(), mode: "sandbox" },
  });

  if (order.userId) {
    NotificationService.createNotification(
      {
        userId: order.userId,
        title: "Đơn hàng đã tạo vận đơn",
        message: `Đơn #${order.orderCode || order.id} đã bàn giao cho ${safeProvider.toUpperCase()}. Mã vận đơn: ${trackingCode}.`,
        type: "order",
        link: `/orders-detail/${order.id}`,
        metadata: { orderId: order.id, trackingCode, provider: safeProvider },
      },
      null,
      io,
    ).catch(() => {});
  }

  return {
    errCode: 0,
    data: {
      orderId: order.id,
      shippingProvider: safeProvider,
      trackingCode,
      shippingStatus: "ready_to_pick",
      estimatedDeliveryAt: eta.toISOString(),
    },
  };
};

const handleWebhook = async (provider, payload = {}, headers = {}, io = null, rawBody = null) => {
  const safeProvider = String(provider || "").toLowerCase();
  if (!["ghn", "ghtk"].includes(safeProvider)) {
    return { errCode: 1, statusCode: 400, errMessage: "INVALID_SHIPPING_PROVIDER" };
  }

  const authCheck = verifyWebhookSignature(safeProvider, headers, rawBody || payload);
  if (!authCheck.ok) {
    return {
      errCode: 1,
      statusCode: authCheck.statusCode,
      errMessage: authCheck.code,
    };
  }

  const trackingCode = payload.OrderCode || payload.label_id || payload.trackingCode;
  if (!trackingCode) {
    return { errCode: 1, statusCode: 400, errMessage: "MISSING_TRACKING_CODE" };
  }
  const order = await db.Order.findOne({ where: { trackingCode } });
  if (!order) {
    return { errCode: 1, statusCode: 404, errMessage: "SHIPMENT_NOT_FOUND" };
  }
  const rawStatus = String(payload.Status || payload.status || "in_transit")
    .trim()
    .toLowerCase();
  const nextStatus = PROVIDER_STATUS_MAP[rawStatus];
  if (!nextStatus || !ALLOWED_SHIPPING_STATUSES.has(nextStatus)) {
    return { errCode: 1, statusCode: 400, errMessage: "INVALID_SHIPPING_STATUS" };
  }

  await order.update({
    shippingStatus: nextStatus,
    shippingMeta: {
      ...(order.shippingMeta || {}),
      lastWebhookAt: new Date().toISOString(),
      provider: safeProvider,
      lastRawStatus: rawStatus,
    },
  });

  const notifyTemplate = SHIPPING_NOTIFY_LABELS[nextStatus];
  if (order.userId && notifyTemplate) {
    const codeLabel = order.orderCode || order.id;
    NotificationService.createNotification(
      {
        userId: order.userId,
        title: notifyTemplate.title,
        message: notifyTemplate.body(codeLabel),
        type: "order",
        link: `/orders-detail/${order.id}`,
        metadata: { orderId: order.id, trackingCode, shippingStatus: nextStatus },
      },
      null,
      io,
    ).catch(() => {});
  }

  return { errCode: 0, data: { orderId: order.id, trackingCode, shippingStatus: nextStatus } };
};

module.exports = {
  calculateFee,
  calculateFeeAsync,
  createShipment,
  handleWebhook,
  verifyWebhookSignature,
  ALLOWED_SHIPPING_STATUSES,
  DEFAULT_FREESHIP_THRESHOLD,
};
