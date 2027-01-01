const VALID_ORDER_TRANSITIONS = {
  pending: ["confirmed", "processing", "shipping", "shipped", "cancelled"],
  confirmed: ["processing", "shipping", "shipped", "cancel_requested", "cancelled"],
  processing: ["shipping", "shipped", "cancel_requested", "cancelled"],
  shipping: ["delivered", "completed", "cancel_requested"],
  shipped: ["delivered", "completed", "cancel_requested"],
  delivered: ["completed"],
  cancel_requested: ["cancelled", "confirmed", "processing", "shipping", "shipped"],
  completed: [],
  cancelled: [],
};

const canTransitionOrderStatus = (fromStatus, toStatus) => {
  if (!fromStatus || !toStatus) return false;
  if (fromStatus === toStatus) return true;
  const allowed = VALID_ORDER_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
};

module.exports = {
  VALID_ORDER_TRANSITIONS,
  canTransitionOrderStatus,
};
