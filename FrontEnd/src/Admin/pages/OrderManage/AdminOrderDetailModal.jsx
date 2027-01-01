import { useTranslation } from "react-i18next";
import { Printer as FiPrinter, CheckCircle2 as FiCheckCircle, XCircle as FiXCircle, AlertCircle as FiAlertCircle, Calendar as FiCalendar, User as FiUser, Phone as FiPhone, MapPin as FiMapPin, Package as FiPackage, Clock as FiClock, Truck, Copy } from "lucide-react";
import React, { useState } from "react";
import MediaThumb from "../../components/MediaThumb";
import { StatusBadge } from "../../../components/ui";
import { statusMap, paymentStatusMap } from "../../../utils/StatusMap";
import { printInvoice } from "../../../pages/OrderDetail/printInvoice";
import { processReturn } from "../../../api/orderItemApi";
import { updateOrderStatus } from "../../../api/orderApi";
import { createShipmentApi } from "../../../api/shippingApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import { Modal, Button } from "../../../components/ui";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";

const ALLOWED_ORDER_TRANSITIONS = {
  pending: ["confirmed", "processing", "shipped", "shipping", "cancelled"],
  confirmed: ["processing", "shipped", "shipping", "cancelled"],
  processing: ["shipped", "shipping", "cancelled"],
  shipped: ["delivered", "completed"],
  shipping: ["delivered", "completed"],
  delivered: ["completed"],
  cancel_requested: ["cancelled", "confirmed", "processing"],
  completed: [],
  cancelled: [],
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount || 0);

const formatDate = (dateString) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const AdminOrderDetailModal = ({ order, isOpen, onClose, onOrderUpdated }) => {
  const { t } = useTranslation("admin");
  const [processingAction, setProcessingAction] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [shippingProvider, setShippingProvider] = useState(order?.shippingProvider || "ghn");
  const [creatingShipment, setCreatingShipment] = useState(false);

  if (!isOpen || !order) return null;

  const allowedNextStatuses = ALLOWED_ORDER_TRANSITIONS[order.status] || [];

  const handleCreateShipment = async () => {
    setCreatingShipment(true);
    try {
      const res = await createShipmentApi(order.id, { provider: shippingProvider });
      if (res?.errCode === 0) {
        showSuccessToast(
          `Created ${shippingProvider.toUpperCase()} shipment: ${res.data?.trackingCode || ""}`,
        );
        if (onOrderUpdated) onOrderUpdated();
      } else {
        showErrorToast(res?.errMessage || "Failed to create shipment");
      }
    } catch (err) {
      showErrorToast(err, t("ordersUi.serverConnErr"));
    } finally {
      setCreatingShipment(false);
    }
  };

  const handleApproveCancel = async () => {
    setProcessingAction(true);
    try {
      const res = await updateOrderStatus(
        order.id,
        "cancelled",
        t("ordersUi.adminApproveCancelNote"),
      );
      if (res?.errCode === 0) {
        showSuccessToast(t("ordersUi.approveCancelSuccess"));
        if (onOrderUpdated) onOrderUpdated();
        onClose();
      } else {
        showErrorToast(res?.errMessage, t("ordersUi.cancelOrderFail"));
      }
    } catch (err) {
      showErrorToast(err, t("ordersUi.serverConnErr"));
    } finally {
      setProcessingAction(false);
    }
  };

  const handleRejectCancel = async () => {
    setProcessingAction(true);
    try {
      const res = await updateOrderStatus(
        order.id,
        "confirmed",
        rejectReason || t("ordersUi.adminRejectCancelNote"),
      );
      if (res?.errCode === 0) {
        showSuccessToast(
          t("ordersUi.rejectCancelSuccess"),
        );
        if (onOrderUpdated) onOrderUpdated();
        onClose();
      } else {
        showErrorToast(res?.errMessage, t("ordersUi.rejectCancelFail"));
      }
    } catch (err) {
      showErrorToast(err, t("ordersUi.serverConnErr"));
    } finally {
      setProcessingAction(false);
    }
  };

  const handleProcessItemReturn = async (itemId, approve) => {
    setProcessingAction(true);
    try {
      const status = approve ? "completed" : "rejected";
      const res = await processReturn(itemId, status);
      if (res?.errCode === 0) {
        showSuccessToast(
          approve
            ? t("ordersUi.approveReturnSuccess")
            : t("ordersUi.rejectReturnSuccess"),
        );
        if (onOrderUpdated) onOrderUpdated();
      } else {
        showErrorToast(res?.errMessage, t("ordersUi.returnHandleFail"));
      }
    } catch (err) {
      showErrorToast(err, t("ordersUi.serverConnErr"));
    } finally {
      setProcessingAction(false);
    }
  };

  const handleBatchReturn = async (approve) => {
    const requestedItems =
      order.orderItems?.filter((item) => item.returnStatus === "requested") || [];
    if (requestedItems.length === 0) return;

    setProcessingAction(true);
    try {
      const status = approve ? "completed" : "rejected";
      for (const item of requestedItems) {
        await processReturn(item.id, status);
      }
      showSuccessToast(
        approve
          ? t("ordersUi.approveReturnSuccess", { count: requestedItems.length })
          : t("ordersUi.rejectReturnSuccess", { count: requestedItems.length }),
      );
      if (onOrderUpdated) onOrderUpdated();
    } catch (err) {
      showErrorToast(err, t("ordersUi.serverConnErr"));
    } finally {
      setProcessingAction(false);
    }
  };

  const handleDirectStatusChange = async (newStatus) => {
    setProcessingAction(true);
    try {
      const res = await updateOrderStatus(
        order.id,
        newStatus,
        t("ordersUi.adminStatusNote", { status: newStatus }),
      );
      if (res?.errCode === 0) {
        showSuccessToast(t("ordersUi.statusUpdatedToast", { status: newStatus }));
        if (onOrderUpdated) onOrderUpdated();
      } else {
        showErrorToast(res?.errMessage, t("ordersUi.statusUpdateFail"));
      }
    } catch (err) {
      showErrorToast(err, t("ordersUi.serverConnErr"));
    } finally {
      setProcessingAction(false);
    }
  };

  const hasReturnRequests = order.orderItems?.some(
    (item) => item.returnStatus === "requested",
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="4xl"
      showClose={true}
      loading={processingAction}
      loadingMessage={t("ordersUi.processingReq")}
      headerClassName="bg-slate-50/70 dark:bg-dark-bg/60"
      bodyClassName="p-0"
      title={
        <div className="flex items-center gap-3 flex-wrap">
          <span>{t("ordersUi.orderNumberTitle", { code: order.orderCode })}</span>
          <StatusBadge map={statusMap} status={order.status} />
          <span
            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
              order.paymentStatus === "paid"
                ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40"
                : "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40"
            }`}
          >
            {paymentStatusMap[order.paymentStatus]?.label ||
              paymentStatusMap[order.paymentStatus]?.text ||
              order.paymentStatus}
          </span>
        </div>
      }
      subtitle={t("ordersUi.placedAt", { time: formatDate(order.createdAt) })}
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => printInvoice(order)}
            icon={FiPrinter}
          >
            {t("ordersUi.printInvoice")}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t("ordersUi.close")}
          </Button>
        </div>
      }
    >
        {/* Modal Body */}
        <div className="p-5 sm:p-8 overflow-y-auto space-y-6 custom-scrollbar">
          {/* Cancel Requested Banner */}
          {order.status === "cancel_requested" && (
            <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40">
              <div className="flex items-start gap-3.5">
                <div className="size-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <FiAlertCircle size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-rose-700 dark:text-rose-400 uppercase tracking-wide">
                    {t("ordersUi.customerCancelReqTitle")}
                  </h3>
                  <p className="text-xs text-rose-600/90 dark:text-rose-300 mt-1 break-words [overflow-wrap:anywhere]">
                    <span className="font-bold">{t("ordersUi.reasonLabel")}</span>{" "}
                    {order.cancelReason || t("ordersUi.noReasonProvided")}
                  </p>

                  <div className="flex items-center gap-2.5 mt-3 flex-wrap">
                    <button
                      onClick={handleApproveCancel}
                      disabled={processingAction}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {processingAction ? (
                        <UnifiedSpinner size="xs" />
                      ) : (
                        <FiCheckCircle className="size-4 shrink-0" />
                      )}
                      {t("ordersUi.approveCancelRestock")}
                    </button>
                    {!showRejectInput ? (
                      <button
                        onClick={() => setShowRejectInput(true)}
                        className="px-4 py-2 rounded-xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-700 dark:text-dark-text-primary text-xs font-bold hover:bg-slate-100 dark:hover:bg-dark-bg transition-all cursor-pointer"
                      >
                        {t("ordersUi.rejectReqBtn")}
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 w-full mt-2">
                        <input
                          type="text"
                          placeholder={t("ordersUi.rejectCancelPlaceholder")}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          className="tt-input text-xs py-1.5 flex-1"
                        />
                        <button
                          onClick={handleRejectCancel}
                          disabled={processingAction}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 transition-colors shrink-0"
                        >
                          {t("ordersUi.confirm")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Return Requested Banner */}
          {hasReturnRequests && (
            <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40">
              <div className="flex items-start gap-3.5">
                <div className="size-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <FiAlertCircle size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-amber-800 dark:text-amber-400 uppercase tracking-wide">
                    {t("ordersUi.customerReturnReqTitle")}
                  </h3>
                  <p className="text-xs text-amber-700/90 dark:text-amber-300 mt-1">
                    {t("ordersUi.orderHasPrefix")}{" "}
                    <span className="font-bold">
                      {
                        order.orderItems?.filter(
                          (i) => i.returnStatus === "requested",
                        ).length
                      }
                    </span>{" "}
                    {t("ordersUi.pendingReturnSuffix")}
                  </p>
                  <div className="flex items-center gap-2.5 mt-3 flex-wrap">
                    <button
                      onClick={() => handleBatchReturn(true)}
                      disabled={processingAction}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {processingAction ? (
                        <UnifiedSpinner size="xs" />
                      ) : (
                        <FiCheckCircle className="size-4 shrink-0" />
                      )}
                      {t("ordersUi.approveAllReturnBtn")}
                    </button>
                    <button
                      onClick={() => handleBatchReturn(false)}
                      disabled={processingAction}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {processingAction ? (
                        <UnifiedSpinner size="xs" />
                      ) : (
                        <FiXCircle className="size-4 shrink-0" />
                      )}
                      {t("ordersUi.rejectAllBtn")}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Customer & Delivery Information Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/60 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border space-y-2.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-dark-text-secondary flex items-center gap-2">
                <FiUser className="size-4 text-primary shrink-0" /> {t("ordersUi.customerInfoTitle")}
              </h4>
              <div className="space-y-1.5 text-xs text-slate-700 dark:text-dark-text-primary min-w-0">
                <p className="font-bold text-slate-900 dark:text-white break-words [overflow-wrap:anywhere]">
                  {order.receiverName ||
                    order.user?.username ||
                    t("ordersUi.guestCustomer")}
                </p>
                <p className="flex items-center gap-1.5 text-slate-500 dark:text-dark-text-secondary break-words [overflow-wrap:anywhere]">
                  <FiPhone size={13} className="shrink-0" />{" "}
                  {order.receiverPhone || order.shippingPhone || t("ordersUi.noPhone")}
                </p>
                <p className="text-slate-500 dark:text-dark-text-secondary break-words [overflow-wrap:anywhere]">
                  Email: {order.user?.email || "N/A"}
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/60 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border space-y-2.5 min-w-0">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-dark-text-secondary flex items-center gap-2">
                <FiMapPin className="size-4 text-primary shrink-0" /> {t("ordersUi.shippingAddressTitle")}
              </h4>
              <p className="text-xs text-slate-700 dark:text-dark-text-primary font-medium leading-relaxed break-words [overflow-wrap:anywhere]">
                {order.shippingAddress || t("ordersUi.noAddress")}
              </p>
              {order.note && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 italic break-words [overflow-wrap:anywhere]">
                  <span className="font-bold">{t("ordersUi.noteLabel")}</span> {order.note}
                </p>
              )}
            </div>
          </div>

          {/* Products Table */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-dark-text-secondary flex items-center gap-2">
              <FiPackage className="size-4 text-primary shrink-0" /> {t("ordersUi.itemsListTitlePrefix")}
              {order.orderItems?.length || 0})
            </h4>

            <div className="border border-slate-100 dark:border-dark-border rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-dark-border">
              {order.orderItems?.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-slate-50/50 dark:hover:bg-dark-bg/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <MediaThumb
                      src={item.image}
                      alt={item.productName}
                      variant="table"
                      fallbackType="product"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug"
                        title={item.productName}
                      >
                        {item.productName}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-dark-text-secondary mt-0.5">
                        {item.variantName
                          ? t("ordersUi.variantPrefix", { name: item.variantName })
                          : ""}
                        {t("ordersUi.unitPrice", { price: formatCurrency(item.price) })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-17 sm:pl-0">
                    <span className="text-xs font-bold text-slate-600 dark:text-dark-text-secondary">
                      SL:{" "}
                      <span className="text-primary font-black">
                        x{item.quantity}
                      </span>
                    </span>
                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white min-w-[90px] text-right">
                      {formatCurrency(
                        item.subtotal || item.price * item.quantity,
                      )}
                    </span>
                  </div>

                  {/* Return Request inline action */}
                  {item.returnStatus === "requested" && (
                    <div className="w-full sm:w-auto p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-amber-700 dark:text-amber-400">
                          {t("ordersUi.returnReqPrefix")}
                        </span>
                        <p className="text-[11px] text-amber-600 truncate">
                          {item.returnReason || t("ordersUi.noReasonProvided")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleProcessItemReturn(item.id, true)}
                          disabled={processingAction}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          {t("ordersUi.approveBtn")}
                        </button>
                        <button
                          onClick={() =>
                            handleProcessItemReturn(item.id, false)
                          }
                          disabled={processingAction}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          {t("ordersUi.rejectBtn")}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Payment Summary */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/60 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="text-xs text-slate-500 dark:text-dark-text-secondary space-y-1">
              <p>
                <span className="font-bold text-slate-700 dark:text-dark-text-primary">
                  {t("ordersUi.methodColon")}
                </span>{" "}
                <span className="uppercase font-black">
                  {order.paymentMethod || "COD"}
                </span>
              </p>
              {order.voucherCode && (
                <p>
                  <span className="font-bold text-slate-700 dark:text-dark-text-primary">
                    {t("ordersUi.voucherColon")}
                  </span>{" "}
                  <span className="text-primary font-bold">
                    {order.voucherCode}
                  </span>
                </p>
              )}
            </div>

            <div className="text-right self-end sm:self-auto space-y-1">
              <p className="text-xs text-slate-400 dark:text-dark-text-secondary font-medium uppercase">
                {t("ordersUi.totalPayment")}
              </p>
              <p className="text-xl sm:text-2xl font-black text-primary">
                {formatCurrency(order.totalPrice)}
              </p>
            </div>
          </div>

          {/* Fulfillment & GHN/GHTK Shipment Dispatch */}
          <div className="p-4 sm:p-5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/40 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--adm-text-2)] flex items-center gap-2">
                <Truck className="size-4 text-primary shrink-0" /> Shipping &amp; Fulfillment
              </h4>
              {order.shippingStatus && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-primary/10 text-primary">
                  {order.shippingStatus}
                </span>
              )}
            </div>
            {order.trackingCode ? (
              <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[var(--adm-surface-1)] border border-[var(--adm-border)] text-xs">
                <div className="min-w-0">
                  <span className="text-[var(--adm-text-3)] uppercase font-mono mr-2">
                    {(order.shippingProvider || "GHN").toUpperCase()}
                  </span>
                  <span className="font-mono font-bold text-[var(--adm-text-1)] break-all">
                    {order.trackingCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(order.trackingCode);
                    showSuccessToast("Copied tracking code");
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--adm-border)] hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] cursor-pointer shrink-0"
                >
                  <Copy className="size-3.5" /> Copy
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <select
                  value={shippingProvider}
                  onChange={(e) => setShippingProvider(e.target.value)}
                  disabled={creatingShipment || ["cancelled", "completed"].includes(order.status)}
                  className="h-9 px-3 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-xs font-semibold text-[var(--adm-text-1)]"
                >
                  <option value="ghn">GHN (Giao Hàng Nhanh)</option>
                  <option value="ghtk">GHTK (Giao Hàng Tiết Kiệm)</option>
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={creatingShipment || ["cancelled", "completed"].includes(order.status)}
                  onClick={handleCreateShipment}
                >
                  {creatingShipment ? "Dispatching..." : "Create Carrier Shipment"}
                </Button>
              </div>
            )}
          </div>

          {/* Quick Status Workflow Progression */}
          <div className="p-4 sm:p-5 rounded-xl border border-[var(--adm-border)] space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--adm-text-3)]">
              {t("ordersUi.quickStatusTitle")}
            </h4>
            <div className="flex items-center gap-2 flex-wrap">
              {[
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "completed",
              ].map((st) => {
                const isCurrent = order.status === st;
                const isAllowed = allowedNextStatuses.includes(st);
                return (
                <button
                  key={st}
                  onClick={() => handleDirectStatusChange(st)}
                  disabled={processingAction || isCurrent || !isAllowed}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                    isCurrent
                      ? "bg-primary text-white border-primary shadow-xs"
                      : isAllowed
                        ? "bg-[var(--adm-surface-1)] border-[var(--adm-border)] text-[var(--adm-text-1)] hover:border-primary hover:text-primary"
                        : "bg-[var(--adm-surface-2)]/40 border-[var(--adm-border)] text-[var(--adm-text-3)] opacity-45 cursor-not-allowed"
                  } disabled:opacity-50`}
                >
                  {st === "confirmed" && t("ordersUi.stConfirmed")}
                  {st === "processing" && t("ordersUi.stProcessing")}
                  {st === "shipped" && t("ordersUi.stShipped")}
                  {st === "delivered" && t("ordersUi.stDelivered")}
                  {st === "completed" && t("ordersUi.stCompleted")}
                </button>
              );
              })}
            </div>
          </div>

          {/* Audit History Timeline */}
          {Array.isArray(order.confirmationHistory) &&
            order.confirmationHistory.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/60 dark:bg-dark-bg/40 border border-slate-100 dark:border-dark-border space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 dark:text-dark-text-secondary flex items-center gap-2">
                  <FiClock className="size-4 text-primary shrink-0" /> {t("ordersUi.historyTitle")}
                </h4>
                <div className="space-y-2.5 pl-2 border-l-2 border-slate-200 dark:border-dark-border ml-1">
                  {order.confirmationHistory.map((hist, idx) => (
                    <div key={idx} className="relative pl-4 text-xs">
                      <span className="absolute -left-[21px] top-1 size-2 rounded-full bg-primary ring-4 ring-white dark:ring-dark-surface" />
                      <p className="font-bold text-slate-800 dark:text-slate-200 break-words [overflow-wrap:anywhere]">
                        {hist.status || hist.action || t("ordersUi.statusUpdateFallback")}
                        {hist.reason ? ` - ${hist.reason}` : ""}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {hist.date || hist.timestamp || hist.time
                          ? formatDate(hist.date || hist.timestamp || hist.time)
                          : ""}
                        {(hist.date || hist.timestamp || hist.time) && (hist.actor || hist.by)
                          ? " • "
                          : ""}
                        {hist.actor || hist.by
                          ? t("ordersUi.byUser", { by: hist.actor || hist.by })
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
    </Modal>
  );
};

export default AdminOrderDetailModal;
