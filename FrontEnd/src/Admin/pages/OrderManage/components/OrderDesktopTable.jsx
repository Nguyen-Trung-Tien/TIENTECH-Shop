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
  onSelectDetail,
  onOpenStatusModal,
  onOpenConfirmModal,
}) => {
  const { t } = useTranslation("admin");
  return (
    <div className="hidden lg:block overflow-x-auto custom-scrollbar">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-slate-50/80 dark:bg-dark-bg/60 border-b border-slate-100 dark:border-dark-border text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-dark-text-secondary">
            <th className="px-5 py-4">{t("ordersUi.colCodeDate")}</th>
            <th className="px-5 py-4">{t("ordersUi.colCustomer")}</th>
            <th className="px-5 py-4">{t("ordersUi.colProducts")}</th>
            <th className="px-5 py-4 text-right">{t("ordersUi.colTotalMethod")}</th>
            <th className="px-5 py-4 text-center">{t("ordersUi.colStatus")}</th>
            <th className="px-5 py-4 text-right">{t("ordersUi.colActions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-dark-border/60 text-xs">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                <td colSpan="6" className="px-5 py-6 animate-pulse">
                  <div className="h-10 bg-slate-100 dark:bg-dark-bg rounded-xl w-full" />
                </td>
              </tr>
            ))
          ) : orders.length > 0 ? (
            orders.map((order) => {
              const returnCount =
                order.orderItems?.filter((i) => i.returnStatus === "requested")
                  .length || 0;
              return (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-dark-bg/40 transition-colors"
                >
                  <td className="px-5 py-4">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => onSelectDetail(order)}
                        className="text-left font-black text-slate-900 dark:text-white uppercase tracking-wider text-xs hover:text-primary transition-colors cursor-pointer"
                      >
                        #{order.orderCode}
                      </button>
                      <span className="text-[10px] font-medium text-slate-400 dark:text-dark-text-secondary mt-0.5 flex items-center gap-1">
                        <Calendar className="size-3 text-slate-400" />
                        {formatOrderDate(order.createdAt)}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="size-8 rounded-full bg-slate-100 dark:bg-dark-bg flex items-center justify-center text-slate-500 font-bold text-xs shrink-0">
                        {order.user?.username ? (
                          order.user.username.charAt(0).toUpperCase()
                        ) : (
                          <User className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate max-w-[140px]">
                          {order.user?.username || t("ordersUi.anonymous")}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium truncate">
                          {order.user?.phone || "—"}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <OrderItemsPreview
                      items={order.orderItems}
                      formatCurrency={formatOrderCurrency}
                    />
                  </td>

                  <td className="px-5 py-4 text-right">
                    <p className="font-black text-rose-600 dark:text-rose-400">
                      {formatOrderCurrency(order.totalPrice)}
                    </p>
                    <div className="flex items-center justify-end gap-1.5 mt-0.5">
                      <span className="text-[9px] font-bold uppercase text-slate-400 bg-slate-100 dark:bg-dark-bg px-1.5 py-0.5 rounded">
                        {order.paymentMethod || "COD"}
                      </span>
                      {order.paymentStatus === "paid" && (
                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                          <CheckCircle2 className="size-2.5" /> {t("ordersUi.paidShort")}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <StatusBadge
                        map={statusMap}
                        status={order.status}
                        className="text-[10px] px-3 py-1 font-bold rounded-lg"
                      />
                      {order.cancelReason && (
                        <span
                          className="text-[9px] text-rose-500 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded truncate max-w-[120px]"
                          title={order.cancelReason}
                        >
                          {t("ordersUi.reasonShort", { reason: order.cancelReason })}
                        </span>
                      )}
                      {returnCount > 0 && (
                        <span className="text-[9px] font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-900/40 flex items-center gap-1">
                          <RotateCcw className="size-2.5" /> {t("ordersUi.returnReqCount", { count: returnCount })}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {order.status === "cancel_requested" && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenConfirmModal("approve_cancel", order)}
                            title={t("ordersUi.approveCancelTooltip")}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all text-[11px] font-black flex items-center gap-1 cursor-pointer border border-emerald-200 dark:border-emerald-900/30 shadow-2xs"
                          >
                            <CheckCircle2 className="size-3.5" /> {t("ordersUi.approveCancelShort")}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenConfirmModal("reject_cancel", order)}
                            title={t("ordersUi.rejectCancelTooltip")}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-all text-[11px] font-black flex items-center gap-1 cursor-pointer border border-rose-200 dark:border-rose-900/30 shadow-2xs"
                          >
                            <XCircle className="size-3.5" /> {t("ordersUi.rejectShort")}
                          </button>
                        </>
                      )}

                      {returnCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenConfirmModal("process_return", order)}
                          title={t("ordersUi.handleReturnTooltip")}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 hover:bg-amber-600 hover:text-white transition-all text-[11px] font-black flex items-center gap-1 cursor-pointer border border-amber-200 dark:border-amber-900/30 shadow-2xs"
                        >
                          <RotateCcw className="size-3.5" /> {t("ordersUi.approveReturnShort")}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onSelectDetail(order)}
                        title={t("ordersUi.detailTooltip")}
                        aria-label={t("ordersUi.detailAria", { code: order.orderCode })}
                        className="size-8 rounded-xl bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-dark-text-secondary hover:bg-primary hover:text-white transition-all flex items-center justify-center cursor-pointer"
                      >
                        <Eye className="size-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenStatusModal(order)}
                        title={t("ordersUi.updateStatusTooltip")}
                        aria-label={t("ordersUi.updateStatusAria", { code: order.orderCode })}
                        className="size-8 rounded-xl bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-dark-text-secondary hover:bg-primary hover:text-white transition-all flex items-center justify-center cursor-pointer"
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
                          className="size-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 hover:bg-rose-600 hover:text-white transition-all flex items-center justify-center cursor-pointer"
                        >
                          <Ban className="size-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenConfirmModal("delete", order)}
                        title={t("ordersUi.deleteTooltip")}
                        aria-label={t("ordersUi.deleteAria", { code: order.orderCode })}
                        className="size-8 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-500 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td
                colSpan="6"
                className="px-5 py-20 text-center text-slate-400 font-semibold"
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
