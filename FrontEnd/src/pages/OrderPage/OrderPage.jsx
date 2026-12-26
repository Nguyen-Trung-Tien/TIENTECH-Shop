import { Eye as FiEye, Clock as FiClock, CheckCircle2 as FiCheckCircle, HelpCircle as FiHelpCircle, Truck as FiTruck, XCircle as FiXCircle, Box as FiBox, AlertTriangle as FiAlertTriangle, RefreshCw as FiRefreshCw, List as FiList, RotateCcw as FiRotateCcw, Check as FiCheck, Search as FiSearch, Copy, ExternalLink, Package } from "lucide-react";
import React, { useState, useCallback, useMemo } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";

import { AlertBanner, EmptyState, Tabs } from "../../components/ui";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import ConfirmDialog from "../../components/shared/ConfirmDialog";
import { updateOrderStatus } from "../../api/orderApi";
import { addCart, getAllCartItems } from "../../api/cartApi";
import { setCartItems } from "../../redux/cartSlice";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";
import AppPagination from "../../components/Pagination/Pagination";
import { statusMap, paymentStatusMap } from "../../utils/StatusMap";
import { isWithinReturnWindow } from "../../utils/constants";
import { getProductImage, handleImageError } from "../../utils/imageHelper";
import { StatusBadge } from "../../components/ui";
import ReviewModal from "../../components/ReviewComponent/ReviewModal";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { OrderCardSkeleton } from "../../components/Loading";
import OrderReturnModal from "../../components/Order/OrderReturnModal";
import { useModalState } from "../../features/shared/hooks/useModalState";
import {
  useUserOrdersQuery,
  useInvalidateOrders,
  useCancelOrderMutation,
} from "../../features/shared/queries/orderQueries";

const OrderPage = () => {
  const { t, i18n } = useTranslation("orders");
  const navigate = useNavigate();

  const statusTabs = useMemo(() => [
    { key: "all", label: t("status.ALL"), icon: FiList },
    { key: "pending", label: t("status.PENDING"), icon: FiClock },
    { key: "confirmed", label: t("status.CONFIRMED"), icon: Package },
    { key: "shipped", label: t("status.SHIPPED"), icon: FiTruck },
    { key: "delivered", label: t("status.DELIVERED"), icon: FiCheckCircle },
    { key: "completed", label: t("list.stepper.completed"), icon: FiCheckCircle },
    { key: "cancelled", label: t("status.CANCELLED"), icon: FiXCircle },
  ], [t]);
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const activeTab = searchParams.get("tab") || "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [receivingId, setReceivingId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [copiedCode, setCopiedCode] = useState(null);
  const modal = useModalState();
  const invalidateOrders = useInvalidateOrders();
  const cancelOrderMutation = useCancelOrderMutation();
  const limit = 5;
  const filterStatus = activeTab === "all" ? "" : activeTab;

  const { data: ordersRes, isLoading, isFetching, isError, error: ordersError, refetch } = useUserOrdersQuery(
    user?.id,
    page,
    limit,
    filterStatus
  );
  const orders = useMemo(() => {
    const rawOrders = ordersRes?.data || [];
    const q = orderSearch.trim().toLowerCase();
    if (!q) return rawOrders;
    return rawOrders.filter((o) => {
      const code = String(o.orderCode || `DH${o.id}`).toLowerCase();
      const itemMatch = o.orderItems?.some((i) =>
        String(i.productName || "").toLowerCase().includes(q)
      );
      return code.includes(q) || itemMatch;
    });
  }, [ordersRes?.data, orderSearch]);
  const totalPages = ordersRes?.pagination?.totalPages || 1;
  const loading = isLoading;

  const fetchOrders = useCallback(() => {
    invalidateOrders();
    refetch();
  }, [invalidateOrders, refetch]);

  const setPage = useCallback(
    (nextPage) => {
      const params = new URLSearchParams(searchParams);
      if (nextPage <= 1) params.delete("page");
      else params.set("page", String(nextPage));
      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const handleTabSelect = (tabKey) => {
    const params = new URLSearchParams(searchParams);
    if (tabKey === "all") params.delete("tab");
    else params.set("tab", tabKey);
    params.delete("page");
    setSearchParams(params);
  };

  const handleReceiveOrder = async (id) => {
    setReceivingId(id);
    try {
      const res = await updateOrderStatus(id, "completed");
      if (res?.errCode === 0) {
        showSuccessToast(res?.errMessage, t("list.receiveSuccess"));
        fetchOrders(page, activeTab);
      } else {
        showErrorToast(res?.errMessage, t("list.receiveFailed"));
      }
    } catch (err) {
      showErrorToast(err, t("list.receiveError"));
    } finally {
      setReceivingId(null);
    }
  };

  const handleReorder = async (order) => {
    const items = Array.isArray(order?.orderItems) ? order.orderItems : [];
    if (items.length === 0) {
      showWarningToast(t("list.reorderNoItems"));
      return;
    }

    setReorderingId(order.id);
    let addedCount = 0;
    try {
      for (const item of items) {
        if (!item?.productId) continue;
        try {
          const res = await addCart({
            productId: item.productId,
            variantId: item.variantId || null,
            quantity: Math.max(1, Number(item.quantity) || 1),
          });
          if (res?.errCode === 0) addedCount += 1;
        } catch {
          // Skip out-of-stock or discontinued items
        }
      }

      if (addedCount > 0) {
        const cartRes = await getAllCartItems(1, 100);
        if (cartRes?.errCode === 0 && Array.isArray(cartRes.data)) {
          dispatch(setCartItems(cartRes.data));
        }
        showSuccessToast(
          t("list.reorderSuccess", { added: addedCount, total: items.length })
        );
        navigate("/cart");
      } else {
        showWarningToast(t("list.reorderAllUnavailable"));
      }
    } catch (err) {
      showErrorToast(err, t("list.reorderError"));
    } finally {
      setReorderingId(null);
    }
  };

  const handleCancelOrder = async () => {
    const orderToCancel = modal.payload;
    if (!orderToCancel) return;
    try {
      await cancelOrderMutation.mutateAsync({
        orderId: orderToCancel.id,
        reason: cancelReason.trim(),
      });
      showSuccessToast(t("actions.cancelSuccess"));
      setCancelReason("");
      modal.close();
    } catch (err) {
      showErrorToast(err, t("list.cancelError"));
    }
  };

  const handleReturnOrder = async ({ selectedItems, returnReason }) => {
    const orderToReturn = modal.payload;
    if (!orderToReturn) return;
    if (!returnReason?.trim()) return showWarningToast(t("list.returnReasonRequired"));
    if (!selectedItems?.length) return showWarningToast(t("list.returnItemsRequired"));
    setSubmitting(true);
    try {
      const { requestReturn } = await import("../../api/orderItemApi");
      await Promise.all(selectedItems.map((itemId) => requestReturn(itemId, returnReason)));
      showSuccessToast(t("list.returnSuccess"));
      fetchOrders();
    } catch (err) {
      showErrorToast(err, t("list.returnError"));
    } finally {
      modal.close();
      setSubmitting(false);
    }
  };

  const openReviewModal = (order) => modal.open("review", order);

  const formatCurrency = (v) =>
    (Number(v) || 0).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN") + " ₫";

  const handleCopyText = (val, label) => {
    if (!val || !navigator?.clipboard?.writeText) return;
    navigator.clipboard.writeText(String(val)).then(() => {
      setCopiedCode(val);
      showSuccessToast(label || t("orderDetail.copiedCodeToast", { code: val }));
      setTimeout(() => setCopiedCode((prev) => (prev === val ? null : prev)), 1800);
    });
  };

  const rawOrdersList = ordersRes?.data || [];
  const totalOrdersCount = Number(ordersRes?.pagination?.totalItems ?? rawOrdersList.length);
  const pendingCountOnPage = rawOrdersList.filter((o) => ["pending", "confirmed", "processing"].includes(o.status)).length;
  const shippingCountOnPage = rawOrdersList.filter((o) => ["shipped", "shipping", "delivered"].includes(o.status)).length;
  const completedCountOnPage = rawOrdersList.filter((o) => o.status === "completed").length;

  return (
    <AccountLayout
      title={t("list.title")}
      subtitle={t("list.subtitle")}
      actions={
        <>
          <Link
            to="/support-tickets"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 bg-[var(--accent-primary-subtle)] border border-blue-500/20 rounded-xl text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 transition-opacity"
          >
            <FiHelpCircle size={14} aria-hidden="true" /> {t("list.supportBtn")}
          </Link>
          <button
            type="button"
            onClick={() => fetchOrders(page, activeTab)}
            disabled={loading || isFetching}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors group cursor-pointer disabled:opacity-60"
          >
            {loading || isFetching ? (
              <UnifiedSpinner size="xs" variant="primary" />
            ) : (
              <FiRefreshCw className="size-3.5 group-hover:rotate-180 transition-transform duration-500" aria-hidden="true" />
            )}
            <span>{t("list.refreshBtn")}</span>
          </button>
        </>
      }
    >
      {/* 4 Quick Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { key: "all", label: t("list.kpiTotal"), value: totalOrdersCount, accent: "text-[var(--text-primary)]" },
          { key: "pending", label: t("list.kpiPending"), value: pendingCountOnPage, accent: "text-amber-600 dark:text-amber-400" },
          { key: "shipped", label: t("list.kpiShipping"), value: shippingCountOnPage, accent: "text-[var(--accent-primary)]" },
          { key: "completed", label: t("list.kpiCompleted"), value: completedCountOnPage, accent: "text-emerald-600 dark:text-emerald-400" },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => handleTabSelect(card.key)}
            className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
              activeTab === card.key
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)]/40"
                : "border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-[var(--accent-primary)]/50"
            }`}
          >
            <p className="text-[11px] font-medium text-[var(--text-muted)] truncate">{card.label}</p>
            <p className={`text-xl font-extrabold font-mono tabular-nums mt-0.5 ${card.accent}`}>
              {card.value}
            </p>
          </button>
        ))}
      </div>

        {/* Compact Tabs + Order Code Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <Tabs
            items={statusTabs}
            activeKey={activeTab}
            onChange={handleTabSelect}
            className="min-w-0"
          />
          <div className="relative w-full sm:w-56 shrink-0">
            <FiSearch className="size-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder={t("list.searchPlaceholder", { defaultValue: "Tìm mã đơn, sản phẩm..." })}
              aria-label={t("list.searchPlaceholder", { defaultValue: "Tìm mã đơn, sản phẩm..." })}
              className="w-full h-9 pl-8 pr-3 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-md text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        {isError && (
          <div className="mb-4">
            <AlertBanner
              variant="error"
              message={ordersError?.message || t("list.loadError", { defaultValue: "Không thể tải danh sách đơn hàng. Vui lòng thử lại." })}
              onRetry={() => refetch()}
            />
          </div>
        )}

        {loading ? (
          <OrderCardSkeleton count={3} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={FiBox}
            title={t("list.emptyTitle")}
            description={t("list.emptyDescription")}
            actionLabel={t("list.continueShopping")}
            onAction={() => navigate("/products")}
          />
        ) : (
          <div className="space-y-4">
            {orders.map((o) => (
              <Motion.div
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={o.id}
                className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] shadow-xs hover:border-[var(--accent-primary)]/40 transition-colors overflow-hidden"
              >
                {/* Order Top Bar */}
                <div className="px-4 sm:px-5 py-3 bg-[var(--surface-0)]/60 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopyText(o.orderCode || `DH${o.id}`)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)] px-2.5 py-1 rounded-lg border border-blue-500/20 hover:opacity-85 cursor-pointer"
                    >
                      <span>#{o.orderCode || `DH${o.id}`}</span>
                      {copiedCode === (o.orderCode || `DH${o.id}`) ? (
                        <FiCheck className="size-3 text-emerald-500" aria-hidden="true" />
                      ) : (
                        <Copy className="size-3 opacity-75" aria-hidden="true" />
                      )}
                    </button>
                    <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1.5">
                      <FiClock className="size-3.5 shrink-0" aria-hidden="true" />{" "}
                      {new Date(o.createdAt).toLocaleDateString(i18n.language === "en" ? "en-US" : "vi-VN")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      map={statusMap}
                      status={o.status}
                      className="text-[10px] px-2.5 py-1 font-bold uppercase rounded-lg"
                    />
                    <StatusBadge
                      map={paymentStatusMap}
                      status={o.paymentStatus}
                      className="text-[10px] px-2.5 py-1 font-bold uppercase rounded-lg"
                    />
                  </div>
                </div>

                {/* Shipping Tracking Strip */}
                {(o.trackingCode || o.shippingProvider || o.estimatedDeliveryAt) && (
                  <div className="px-4 sm:px-5 py-2.5 bg-[var(--surface-0)]/30 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2.5 font-mono">
                      {o.shippingProvider && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-primary)] font-bold uppercase text-[10px]">
                          <FiTruck className="size-3 text-[var(--accent-primary)]" aria-hidden="true" />
                          {o.shippingProvider}
                        </span>
                      )}
                      {o.trackingCode && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              o.trackingCode,
                              t("orderDetail.copiedTrackingToast", { code: o.trackingCode }),
                            )
                          }
                          className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-semibold hover:underline cursor-pointer"
                        >
                          <span>{o.trackingCode}</span>
                          {copiedCode === o.trackingCode ? (
                            <FiCheck className="size-3 text-emerald-500" aria-hidden="true" />
                          ) : (
                            <Copy className="size-3 opacity-70" aria-hidden="true" />
                          )}
                        </button>
                      )}
                      {o.estimatedDeliveryAt && (
                        <span className="text-[var(--text-muted)]">
                          · {t("orderDetail.estimatedDelivery")}:{" "}
                          {new Date(o.estimatedDeliveryAt).toLocaleDateString(
                            i18n.language === "en" ? "en-US" : "vi-VN",
                          )}
                        </span>
                      )}
                    </div>
                    {o.orderCode && (
                      <Link
                        to={`/track-order?code=${encodeURIComponent(o.orderCode)}`}
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        <span>{t("orderDetail.trackJourneyBtn")}</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}

                {/* Order Status Stepper Progress */}
                {o.status !== "cancelled" && o.status !== "cancel_requested" && (
                  <div className="px-5 py-3 bg-slate-50/80 dark:bg-dark-bg/40 border-b border-slate-100 dark:border-dark-border">
                    <div className="flex items-center justify-between max-w-xl mx-auto">
                      {[
                        { key: "pending", label: t("list.stepper.pending") },
                        { key: "confirmed", label: t("list.stepper.confirmed") },
                        { key: "shipped", label: t("list.stepper.shipped") },
                        { key: "completed", label: t("list.stepper.completed") },
                      ].map((step, idx, arr) => {
                        const stepOrder = ["pending", "confirmed", "processing", "shipped", "delivered", "completed"];
                        const normalizedStatus = o.status === "shipping" ? "shipped" : o.status;
                        const currentIdx = stepOrder.indexOf(normalizedStatus);
                        const stepIdx = stepOrder.indexOf(step.key);
                        const isDone = currentIdx >= stepIdx;

                        return (
                          <React.Fragment key={step.key}>
                            <div className="flex flex-col items-center gap-1">
                              <div
                                className={`size-6 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
                                  isDone
                                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                                    : "bg-slate-200 dark:bg-dark-border text-slate-400 dark:text-dark-text-secondary"
                                }`}
                              >
                                {isDone ? <FiCheck className="size-3.5" /> : idx + 1}
                              </div>
                              <span
                                className={`text-[9px] font-bold uppercase tracking-wider ${
                                  isDone ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400 dark:text-dark-text-secondary"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                            {idx < arr.length - 1 && (
                              <div
                                className={`flex-1 h-0.5 mx-2 -mt-4 transition-all ${
                                  currentIdx > stepIdx ? "bg-emerald-500" : "bg-slate-200 dark:bg-dark-border"
                                }`}
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Order Items */}
                <div className="p-4 sm:p-5">
                  <div className="space-y-4">
                    {o.orderItems?.map((i) => {
                      return (
                        <div key={i.id} className="flex flex-col gap-3">
                          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center min-w-0">
                            <div className="size-16 bg-slate-50 dark:bg-dark-bg rounded-xl border border-slate-100 dark:border-dark-border p-2 shrink-0 flex items-center justify-center overflow-hidden">
                              <img
                                src={getProductImage(i)}
                                alt={i.productName || "Sản phẩm"}
                                onError={handleImageError}
                                className="w-full h-full object-contain dark:mix-blend-normal"
                                loading="lazy"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4
                                className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2 sm:line-clamp-1 hover:text-primary dark:hover:text-brand transition-colors cursor-pointer break-words [overflow-wrap:anywhere]"
                                onClick={() =>
                                  navigate(`/orders-detail/${o.id}`)
                                }
                              >
                                {i.productName}
                              </h4>
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 text-[11px] font-medium text-slate-400 dark:text-dark-text-secondary">
                                <span>
                                  {t("list.quantity")}{" "}
                                  <span className="text-slate-900 dark:text-white font-bold">
                                    {i.quantity}
                                  </span>
                                </span>
                                <div className="size-1 bg-slate-200 dark:bg-dark-border rounded-full hidden sm:block"></div>
                                <span>
                                  {t("list.unitPrice")}{" "}
                                  <span className="text-slate-900 dark:text-white font-bold">
                                    {formatCurrency(i.price)}
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>
                          {i.returnStatus !== "none" && i.returnReason && (
                            <div className="sm:ml-20 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 rounded-xl break-words [overflow-wrap:anywhere]">
                              <p className="text-[9px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest mb-1 flex items-center gap-2">
                                <FiRefreshCw size={10} /> {t("list.returnReason")}
                              </p>
                              <p className="text-xs text-amber-700 dark:text-amber-300 font-medium italic">
                                "{i.returnReason}"
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Order Footer */}
                  <div className="mt-6 pt-5 border-t border-slate-100 dark:border-dark-border flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left w-full sm:w-auto">
                      <p className="text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-wider mb-0.5">
                        {t("list.totalPayment")}
                      </p>
                      <span className="text-xl font-bold text-primary dark:text-brand">
                        {formatCurrency(o.totalPrice)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => navigate(`/orders-detail/${o.id}`)}
                        className="flex-1 sm:flex-none h-10 px-5 bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-dark-text-secondary rounded-xl text-xs font-bold hover:bg-slate-200 dark:hover:bg-dark-border transition-all flex items-center justify-center gap-2"
                      >
                        <FiEye size={16} /> {t("list.detailBtn")}
                      </button>

                      {o.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelReason("");
                            modal.open("cancel", o);
                          }}
                          className="flex-1 sm:flex-none h-10 px-5 bg-rose-50 dark:bg-rose-900/10 text-rose-600 dark:text-rose-400 rounded-xl text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-900/20 transition-all flex items-center justify-center gap-2 border border-rose-100 dark:border-rose-900/30 cursor-pointer"
                        >
                          <FiXCircle size={16} /> {t("list.cancelBtn")}
                        </button>
                      )}

                      {o.status === "delivered" && (
                        <button
                          disabled={receivingId === o.id}
                          onClick={() => handleReceiveOrder(o.id)}
                          className="flex-1 sm:flex-none h-10 px-5 bg-primary dark:bg-brand text-white rounded-xl text-xs font-bold hover:bg-slate-800 dark:hover:bg-brand/80 transition-all shadow-md shadow-primary/20 dark:shadow-none flex items-center justify-center gap-2"
                        >
                          {receivingId === o.id ? (
                            <FiRefreshCw className="size-4 animate-spin" />
                          ) : (
                            <FiCheckCircle size={16} />
                          )}{" "}
                          {t("list.receiveBtn")}
                        </button>
                      )}

                      {["delivered", "completed"].includes(o.status) && (
                        <>
                          {isWithinReturnWindow(o) &&
                            (!o.orderItems?.length ||
                              o.orderItems.some(
                                (item) => !item.returnStatus || item.returnStatus === "none",
                              )) && (
                              <button
                                type="button" onClick={() => modal.open("return", o)}
                                className="flex-1 sm:flex-none h-10 px-5 bg-warning text-white rounded-xl text-xs font-bold hover:bg-amber-600 transition-all shadow-md shadow-warning/20 dark:shadow-none flex items-center justify-center gap-2"
                              >
                                <FiRotateCcw size={16} /> {t("list.returnBtn")}
                              </button>
                            )}
                          <button
                            onClick={() => openReviewModal(o)}
                            className="flex-1 sm:flex-none h-10 px-5 bg-emerald-500 dark:bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-600 dark:hover:bg-emerald-700 transition-all shadow-md shadow-emerald-500/20 dark:shadow-none flex items-center justify-center gap-2"
                          >
                            <FiCheckCircle size={16} /> {t("list.reviewBtn")}
                          </button>
                        </>
                      )}

                      {["delivered", "completed", "cancelled"].includes(o.status) && (
                        <button
                          type="button"
                          disabled={reorderingId === o.id}
                          onClick={() => handleReorder(o)}
                          className="flex-1 sm:flex-none h-10 px-5 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all border border-blue-200/70 dark:border-blue-800/60 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <FiRefreshCw className={reorderingId === o.id ? "animate-spin" : ""} size={15} />
                          {t("list.reorderBtn")}
                        </button>
                      )}
                    </div>
                  </div>
                  {/* Cancel Reason Display in List */}
                  {o.cancelReason && (
                    <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-900/10 border border-rose-100 dark:border-rose-900/20 rounded-xl">
                      <p className="text-[9px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest mb-1 flex items-center gap-2">
                        <FiAlertTriangle size={10} /> {t("list.cancelReason")}
                      </p>
                      <p className="text-xs text-rose-700 dark:text-rose-300 font-medium italic break-words [overflow-wrap:anywhere]">
                        "{o.cancelReason}"
                      </p>
                    </div>
                  )}
                </div>
              </Motion.div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex justify-center">
            <AppPagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              loading={loading}
            />
          </div>
        )}

      <ReviewModal
        isOpen={modal.isOpen("review")}
        onClose={modal.close}
        order={modal.isOpen("review") ? modal.payload : null}
        onReviewSuccess={fetchOrders}
      />

      <ConfirmDialog
        isOpen={modal.isOpen("cancel")}
        onClose={() => !cancelOrderMutation.isPending && modal.close()}
        onConfirm={handleCancelOrder}
        title={t("actions.cancelTitle")}
        message={t("list.cancelConfirmMessage", { code: modal.payload?.orderCode || modal.payload?.id || "" })}
        confirmText={t("actions.cancelOrder")}
        cancelText={t("list.closeBtn")}
        variant="danger"
        loading={cancelOrderMutation.isPending}
      >
        <div className="mt-3 text-left">
          <label
            htmlFor="order-page-cancel-reason"
            className="block text-xs font-semibold text-surface-600 dark:text-dark-text-secondary mb-1.5"
          >
            {t("list.cancelReasonOptional")}
          </label>
          <textarea
            id="order-page-cancel-reason"
            rows={2}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder={t("actions.cancelReasonPlaceholder")}
            className="w-full rounded-xl border border-surface-200 dark:border-dark-border bg-surface-50 dark:bg-dark-bg px-3 py-2 text-sm text-surface-900 dark:text-white focus:border-primary outline-none resize-none"
          />
        </div>
      </ConfirmDialog>

      <OrderReturnModal
        isOpen={modal.isOpen("return")}
        onClose={modal.close}
        onConfirm={handleReturnOrder}
        order={modal.isOpen("return") ? modal.payload : null}
        submitting={submitting}
      />
    </AccountLayout>
  );
};

export default OrderPage;
