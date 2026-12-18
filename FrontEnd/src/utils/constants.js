export const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPING: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  CANCEL_REQUESTED: "cancel_requested",
  RETURNED: "returned",
  COMPLETED: "completed",
};

export const PAYMENT_STATUS = {
  UNPAID: "unpaid",
  PAID: "paid",
  REFUNDED: "refunded",
};

export const orderStatusMap = {
  [ORDER_STATUS.PENDING]: { label: "Chờ xác nhận", variant: "warning" },
  [ORDER_STATUS.CONFIRMED]: { label: "Đã xác nhận", variant: "info" },
  [ORDER_STATUS.PROCESSING]: { label: "Đang xử lý", variant: "primary" },
  [ORDER_STATUS.SHIPPING]: { label: "Đang giao hàng", variant: "primary" },
  shipping: { label: "Đang giao hàng", variant: "primary" },
  [ORDER_STATUS.DELIVERED]: { label: "Đã giao hàng", variant: "success" },
  [ORDER_STATUS.COMPLETED]: { label: "Đã nhận hàng", variant: "success" },
  [ORDER_STATUS.CANCELLED]: { label: "Đã hủy", variant: "danger" },
  [ORDER_STATUS.CANCEL_REQUESTED]: { label: "Yêu cầu hủy", variant: "danger" },
  [ORDER_STATUS.RETURNED]: { label: "Trả hàng", variant: "secondary" },
};

export const paymentStatusMap = {
  [PAYMENT_STATUS.UNPAID]: { label: "Chưa thanh toán", variant: "danger" },
  [PAYMENT_STATUS.PAID]: { label: "Đã thanh toán", variant: "success" },
  [PAYMENT_STATUS.REFUNDED]: { label: "Đã hoàn tiền", variant: "info" },
};

export const RETURN_WINDOW_DAYS = 7;

export const isWithinReturnWindow = (order, maxDays = RETURN_WINDOW_DAYS) => {
  if (!order || !["delivered", "completed"].includes(order.status)) return false;
  const refDate = order.deliveredAt || order.updatedAt || order.orderDate;
  if (!refDate) return true;
  const diffMs = Date.now() - new Date(refDate).getTime();
  return diffMs <= maxDays * 24 * 60 * 60 * 1000;
};
