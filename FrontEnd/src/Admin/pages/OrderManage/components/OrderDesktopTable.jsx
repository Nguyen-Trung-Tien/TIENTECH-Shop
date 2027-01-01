import { useTranslation } from "react-i18next";
import React from "react";
import {
  Calendar,
  User,
  CheckCircle2,
  RotateCcw,
  XCircle,
  Eye,
  RefreshCcw,
  Ban,
  Trash2,
} from "lucide-react";
import { statusMap } from "../../../../utils/StatusMap";
import { StatusBadge } from "../../../../components/ui";
import OrderItemsPreview from "./OrderItemsPreview";
import { formatOrderCurrency, formatOrderDate } from "../hooks/useAdminOrders";

const CANCELLABLE_STATUSES = ["pending", "confirmed", "processing", "shipped"];

const OrderDesktopTable = ({
  orders,
  loading,
  loadingId,
  isSelected,
  onToggleSelect,
  onToggleSelectAll,
  allSelected,
  someSelected,
  onSelectDetail,
  onOpenStatusModal,
  onOpenConfirmModal,
}) => {
  const { t } = useTranslation("admin");
  const selectableIds = orders.map((o) => o.id);
  return (
    <div className="hidden lg:block overflow-x-auto adm-scrollbar">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[var(--adm-surface-2)]/60 border-b border-[var(--adm-border)] text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
            <th className="pl-4 pr-2 py-2.5 w-10">
              <input
                type="checkbox"
                checked={Boolean(allSelected)}
                ref={(el) => {
                  if (el) el.indeterminate = Boolean(someSelected);
                }}
                onChange={() => onToggleSelectAll?.(selectableIds)}
                disabled={loading || orders.length === 0}
                aria-label={t("ordersUi.bulk.selectAllAria", "Chọn tất cả đơn hàng trên trang")}
                className="size-4 rounded border-[var(--adm-border)] text-[var(--adm-accent)] focus:ring-[var(--adm-accent)] cursor-pointer accent-primary"
              />
            </th>
            <th className="px-4 py-2.5">{t("ordersUi.colCodeDate")}</th>
            <th className="px-4 py-2.5">{t("ordersUi.colCustomer")}</th>
            <th className="px-4 py-2.5">{t("ordersUi.colProducts")}</th>
            <th className="px-4 py-2.5 text-right">{t("ordersUi.colTotalMethod")}</th>
            <th className="px-4 py-2.5 text-center">{t("ordersUi.colStatus")}</th>
            <th className="px-4 py-2.5 text-right">{t("ordersUi.colActions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--adm-border)] text-xs">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                <td colSpan="7" className="px-4 py-4 animate-pulse">
                  <div className="h-9 bg-[var(--adm-surface-2)] rounded-md w-full" />
                </td>
              </tr>
            ))
          ) : orders.length > 0 ? (
            orders.map((order) => {
              const returnCount =
                order.orderItems?.filter((i) => i.returnStatus === "requested")
                  .length || 0;
              const selected = isSelected ? isSelected(order.id) : false;
              return (
                <tr
                  key={order.id}
                  className={`transition-colors ${
                    selected
                      ? "bg-primary/5 dark:bg-primary/10"
                      : "hover:bg-[var(--adm-surface-2)]/50"
                  }`}
                >
                  <td className="pl-4 pr-2 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onToggleSelect?.(order.id)}
                      aria-label={t("ordersUi.bulk.selectOneAria", {
                        code: order.orderCode,
                        defaultValue: `Chọn đơn hàng #${order.orderCode}`,
                      })}
                      className="size-4 rounded border-[var(--adm-border)] text-[var(--adm-accent)] focus:ring-[var(--adm-accent)] cursor-pointer accent-primary"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => onSelectDetail(order)}
                        className="text-left font-semibold adm-mono text-[var(--adm-text-1)] hover:text-[var(--adm-accent)] transition-colors cursor-pointer"
                      >
                        #{order.orderCode}
                      </button>
                      <span className="text-[10px] adm-mono text-[var(--adm-text-3)] mt-0.5 flex items-center gap-1">
                        <Calendar className="size-3" />
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="size-7 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] flex items-center justify-center text-[var(--adm-text-2)] font-semibold text-[11px] shrink-0">
                        {order.user?.username ? (
                          order.user.username.charAt(0).toUpperCase()
                        ) : (
                          <User className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--adm-text-1)] truncate max-w-[140px]">
                          {order.user?.username || t("ordersUi.anonymous")}
                        </p>
                        <p className="text-[10px] adm-mono text-[var(--adm-text-3)] truncate">
                          {order.user?.phone || "—"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <OrderItemsPreview
                      items={order.orderItems}
                      formatCurrency={formatOrderCurrency}
                    />
                  </td>

                  <td className="px-4 py-3 text-right">
                    <p className="font-semibold adm-mono text-[var(--adm-text-1)]">
                      {formatOrderCurrency(order.totalPrice)}
                    </p>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      <span className="text-[9px] font-semibold uppercase adm-mono text-[var(--adm-text-3)] bg-[var(--adm-surface-2)] border border-[var(--adm-border)] px-1.5 py-0.5 rounded">
                        {order.paymentMethod || "COD"}
                      </span>
                      {order.paymentStatus === "paid" && (
                        <span className="text-[9px] font-semibold text-[var(--adm-emerald)] flex items-center gap-0.5">
                          <CheckCircle2 className="size-2.5" /> {t("ordersUi.paidShort")}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <StatusBadge
                        map={statusMap}
                        status={order.status}
                        className="text-[10px] px-2.5 py-0.5 font-semibold rounded"
                      />
                      {order.cancelReason && (
                        <span
                          className="text-[9px] text-[var(--adm-rose)] bg-[var(--adm-rose-soft)] px-1.5 py-0.5 rounded truncate max-w-[120px]"
                          title={order.cancelReason}
                        >
                          {t("ordersUi.reasonShort", { reason: order.cancelReason })}
                        </span>
                      )}
                      {returnCount > 0 && (
                        <span className="text-[9px] font-semibold text-[var(--adm-amber)] bg-[var(--adm-amber-soft)] border border-[var(--adm-amber)]/20 px-2 py-0.5 rounded flex items-center gap-1">
                          <RotateCcw className="size-2.5" />{" "}
                          {t("ordersUi.returnReqCount", { count: returnCount })}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1 flex-wrap">
                      {order.status === "cancel_requested" && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenConfirmModal("approve_cancel", order)}
                            title={t("ordersUi.approveCancelTooltip")}
                            className="px-2 h-7 rounded-md bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)] hover:bg-[var(--adm-emerald)] hover:text-white transition-colors text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer border border-[var(--adm-emerald)]/20"
                          >
                            <CheckCircle2 className="size-3" /> {t("ordersUi.approveCancelShort")}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenConfirmModal("reject_cancel", order)}
                            title={t("ordersUi.rejectCancelTooltip")}
                            className="px-2 h-7 rounded-md bg-[var(--adm-rose-soft)] text-[var(--adm-rose)] hover:bg-[var(--adm-rose)] hover:text-white transition-colors text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer border border-[var(--adm-rose)]/20"
                          >
                            <XCircle className="size-3" /> {t("ordersUi.rejectShort")}
                          </button>
                        </>
                      )}

                      {returnCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenConfirmModal("process_return", order)}
                          title={t("ordersUi.handleReturnTooltip")}
                          className="px-2 h-7 rounded-md bg-[var(--adm-amber-soft)] text-[var(--adm-amber)] hover:bg-[var(--adm-amber)] hover:text-white transition-colors text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer border border-[var(--adm-amber)]/20"
                        >
                          <RotateCcw className="size-3" /> {t("ordersUi.approveReturnShort")}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectDetail(order)}
                        title={t("ordersUi.detailTooltip")}
                        aria-label={t("ordersUi.detailAria", { code: order.orderCode })}
                        className="size-7 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-accent-solid)] hover:text-white hover:border-transparent transition-colors inline-flex items-center justify-center cursor-pointer"
                      >
                        <Eye className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenStatusModal(order)}
                        title={t("ordersUi.updateStatusTooltip")}
                        aria-label={t("ordersUi.updateStatusAria", { code: order.orderCode })}
                        className="size-7 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-accent-solid)] hover:text-white hover:border-transparent transition-colors inline-flex items-center justify-center cursor-pointer"
                      >
                        <RefreshCcw
                          className={`size-3.5 ${loadingId === order.id ? "animate-spin" : ""}`}
                        />
                      </button>

                      {CANCELLABLE_STATUSES.includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => onOpenConfirmModal("admin_cancel", order)}
                          title={t("ordersUi.adminCancelTooltip")}
                          aria-label={t("ordersUi.cancelAria", { code: order.orderCode })}
                          className="size-7 rounded-md bg-[var(--adm-amber-soft)] text-[var(--adm-amber)] border border-[var(--adm-amber)]/20 hover:bg-[var(--adm-rose)] hover:text-white hover:border-transparent transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <Ban className="size-3.5" />
                        </button>
                      )}

                      {order.status === "cancelled" && order.paymentStatus === "unpaid" && (
                        <button
                          type="button"
                          onClick={() => onOpenConfirmModal("delete", order)}
                          title={t("ordersUi.deleteTooltip")}
                          aria-label={t("ordersUi.deleteAria", { code: order.orderCode })}
                          className="size-7 rounded-md bg-[var(--adm-rose-soft)] text-[var(--adm-rose)] border border-[var(--adm-rose)]/20 hover:bg-[var(--adm-rose)] hover:text-white transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td
                colSpan="7"
                className="px-5 py-16 text-center text-[var(--adm-text-3)]"
              >
                {t("ordersUi.emptyOrders")}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default OrderDesktopTable;
