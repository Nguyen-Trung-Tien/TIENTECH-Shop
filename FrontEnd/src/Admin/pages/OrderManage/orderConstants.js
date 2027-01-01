import { Clock as FiClock, CheckCircle2 as FiCheckCircle, Package as FiPackage, Truck as FiTruck, XCircle as FiXCircle } from "lucide-react";

export const TABS = [
  { id: "all", labelKey: "ordersUi.tabs.all", label: "Tất cả" },
  { id: "pending", labelKey: "ordersUi.tabs.pending", label: "Chờ xử lý" },
  { id: "confirmed", labelKey: "ordersUi.tabs.confirmed", label: "Đã xác nhận" },
  { id: "processing", labelKey: "ordersUi.tabs.processing", label: "Đang xử lý" },
  { id: "shipped", labelKey: "ordersUi.tabs.shipped", label: "Đang giao" },
  { id: "delivered", labelKey: "ordersUi.tabs.delivered", label: "Đã giao" },
  { id: "completed", labelKey: "ordersUi.tabs.completed", label: "Hoàn tất" },
  { id: "cancel_requested", labelKey: "ordersUi.tabs.cancel_requested", label: "Duyệt hủy đơn" },
  { id: "return_requested", labelKey: "ordersUi.tabs.return_requested", label: "Duyệt trả hàng" },
  { id: "cancelled", labelKey: "ordersUi.tabs.cancelled", label: "Đã hủy" },
];

export const STATUS_FLOW = [
  {
    key: "pending",
    labelKey: "ordersUi.timeline.pending.label",
    descKey: "ordersUi.timeline.pending.desc",
    label: "Chờ xử lý",
    icon: FiClock,
    desc: "Đơn hàng mới tạo, chờ xác nhận",
  },
  {
    key: "confirmed",
    labelKey: "ordersUi.timeline.confirmed.label",
    descKey: "ordersUi.timeline.confirmed.desc",
    label: "Đã xác nhận",
    icon: FiCheckCircle,
    desc: "Đã xác nhận thông tin đơn hàng",
  },
  {
    key: "processing",
    labelKey: "ordersUi.timeline.processing.label",
    descKey: "ordersUi.timeline.processing.desc",
    label: "Đang xử lý",
    icon: FiPackage,
    desc: "Đang đóng gói và chuẩn bị sản phẩm",
  },
  {
    key: "shipped",
    labelKey: "ordersUi.timeline.shipped.label",
    descKey: "ordersUi.timeline.shipped.desc",
    label: "Đang giao",
    icon: FiTruck,
    desc: "Đang bàn giao cho đơn vị vận chuyển",
  },
  {
    key: "delivered",
    labelKey: "ordersUi.timeline.delivered.label",
    descKey: "ordersUi.timeline.delivered.desc",
    label: "Đã giao",
    icon: FiCheckCircle,
    desc: "Khách hàng đã nhận hàng thành công",
  },
  {
    key: "completed",
    labelKey: "ordersUi.timeline.completed.label",
    descKey: "ordersUi.timeline.completed.desc",
    label: "Hoàn tất",
    icon: FiCheckCircle,
    desc: "Đơn hàng hoàn tất giao dịch",
  },
  {
    key: "cancelled",
    labelKey: "ordersUi.timeline.cancelled.label",
    descKey: "ordersUi.timeline.cancelled.desc",
    label: "Đã hủy",
    icon: FiXCircle,
    desc: "Hủy đơn hàng và hoàn stock",
  },
];

export const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "shipping", "shipped", "cancelled"],
  processing: ["shipping", "shipped", "cancelled"],
  shipping: ["delivered"],
  shipped: ["delivered"],
  delivered: ["completed"],
  completed: [],
  cancelled: [],
  cancel_requested: ["confirmed", "processing", "shipping", "shipped", "cancelled"],
};
