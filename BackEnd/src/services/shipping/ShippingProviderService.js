const db = require("../../models");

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

const calculateFee = ({ provider = "ghn", province = "", weightGrams = 1000, orderTotal = 0 } = {}) => {
  const safeProvider = ["ghn", "ghtk"].includes(String(provider).toLowerCase())
    ? String(provider).toLowerCase()
    : "ghn";
  const key = normalize(province);
  const base = PROVINCE_BASE_FEES[key] || 35000;
  const extraKg = Math.max(0, Math.ceil((Number(weightGrams) - 1000) / 1000));
  const rawFee = base + extraKg * (safeProvider === "ghtk" ? 5000 : 6000);
  const isFreeShip = Number(orderTotal) >= 5000000;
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
      estimatedDays: days,
      estimatedDeliveryAt,
      mode: process.env.GHN_API_TOKEN || process.env.GHTK_API_TOKEN ? "live" : "sandbox",
    },
  };
};

const createShipment = async (orderId, { provider = "ghn" } = {}) => {
  const order = await db.Order.findByPk(orderId);
  if (!order) return { errCode: 1, statusCode: 404, errMessage: "ORDER_NOT_FOUND" };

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

const handleWebhook = async (provider, payload = {}) => {
  const trackingCode = payload.OrderCode || payload.label_id || payload.trackingCode;
  if (!trackingCode) {
    return { errCode: 1, statusCode: 400, errMessage: "MISSING_TRACKING_CODE" };
  }
  const order = await db.Order.findOne({ where: { trackingCode } });
  if (!order) {
    return { errCode: 1, statusCode: 404, errMessage: "SHIPMENT_NOT_FOUND" };
  }
  const nextStatus = payload.Status || payload.status || "in_transit";
  await order.update({
    shippingStatus: String(nextStatus),
    shippingMeta: { ...(order.shippingMeta || {}), lastWebhookAt: new Date().toISOString(), provider },
  });
  return { errCode: 0, data: { orderId: order.id, trackingCode, shippingStatus: nextStatus } };
};

module.exports = {
  calculateFee,
  createShipment,
  handleWebhook,
};
