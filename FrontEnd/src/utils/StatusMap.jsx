export const statusMap = {
  pending: { labelKey: "statusMap.order.pending", label: "Chờ xử lý", variant: "warning" },
  confirmed: { labelKey: "statusMap.order.confirmed", label: "Đã xác nhận", variant: "info" },
  processing: { labelKey: "statusMap.order.processing", label: "Đang xử lý", variant: "primary" },
  shipped: { labelKey: "statusMap.order.shipped", label: "Đang giao", variant: "primary" },
  shipping: { labelKey: "statusMap.order.shipping", label: "Đang giao hàng", variant: "primary" },
  delivered: { labelKey: "statusMap.order.delivered", label: "Đã giao", variant: "success" },
  completed: { labelKey: "statusMap.order.completed", label: "Đã nhận hàng", variant: "success" },
  cancelled: { labelKey: "statusMap.order.cancelled", label: "Đã hủy", variant: "danger" },
  cancel_requested: { labelKey: "statusMap.order.cancel_requested", label: "Yêu cầu hủy", variant: "danger" },
};

export const paymentStatusMap = {
  unpaid: { labelKey: "statusMap.payment.unpaid", label: "Chưa thanh toán", variant: "secondary" },
  paid: { labelKey: "statusMap.payment.paid", label: "Đã thanh toán", variant: "success" },
  refunded: { labelKey: "statusMap.payment.refunded", label: "Hoàn tiền", variant: "info" },
};

export const returnStatusMap = {
  none: { labelKey: "statusMap.return.none", label: "Không trả", variant: "secondary" },
  requested: { labelKey: "statusMap.return.requested", label: "Đã yêu cầu", variant: "warning" },
  approved: { labelKey: "statusMap.return.approved", label: "Được duyệt", variant: "success" },
  rejected: { labelKey: "statusMap.return.rejected", label: "Bị từ chối", variant: "danger" },
  completed: { labelKey: "statusMap.return.completed", label: "Hoàn tất", variant: "primary" },
};
