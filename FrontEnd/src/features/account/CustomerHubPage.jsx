import React, { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import {
  ShieldCheck,
  ArrowLeftRight,
  Bell,
  Ticket,
  Trash2,
  ExternalLink,
  RefreshCw,
  Wrench,
  Package,
  Star,
  MonitorSmartphone,
  Award,
  Sparkles,
  ReceiptText,
  History,
  Clock,
} from "lucide-react";
import { Modal, Button } from "../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../components/shared/ModalFieldHelpers";
import ActiveSessionsTab from "./components/ActiveSessionsTab";
import { getMyWarrantiesApi, requestWarrantyClaimApi } from "../warranty/warrantyApi";
import { getMyTradeInRequestsApi } from "../trade-in/tradeInApi";
import { getMyAlertsApi, unsubscribeAlertApi } from "../alerts/alertApi";
import { getActiveOrdersByUserApi } from "../../api/orderApi";
import { getMyReviewsApi } from "../../api/reviewApi";
import { formatCurrency as formatPrice } from "../../utils/format";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";

const TABS = [
  { id: "active-orders", labelKey: "customerHub.tabs.activeOrders", icon: Package },
  { id: "warranties", labelKey: "customerHub.tabs.warranties", icon: ShieldCheck },
  { id: "trade-in", labelKey: "customerHub.tabs.tradeIn", icon: ArrowLeftRight },
  { id: "alerts", labelKey: "customerHub.tabs.alerts", icon: Bell },
  { id: "reviews", labelKey: "customerHub.tabs.reviews", icon: Star },
  { id: "tickets", labelKey: "customerHub.tabs.tickets", icon: Ticket },
  { id: "sessions", labelKey: "customerHub.tabs.sessions", icon: MonitorSmartphone },
];

const WARRANTY_STATUS = {
  active: { cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  in_repair: { cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  replaced: { cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  expired: { cls: "bg-slate-500/15 text-slate-600 dark:text-slate-400" },
  void: { cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const TRADE_IN_STATUS = {
  pending: { cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  quoted: { cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  accepted: { cls: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400" },
  completed: { cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  rejected: { cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const CustomerHubPage = () => {
  const { t, i18n } = useTranslation("features");
  const dateLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const user = useSelector((state) => state.user.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [claimTarget, setClaimTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [claimNote, setClaimNote] = useState("");

  const activeTab = useMemo(() => {
    const tab = searchParams.get("tab");
    return TABS.some((t) => t.id === tab) ? tab : "warranties";
  }, [searchParams]);

  const setTab = (id) => setSearchParams({ tab: id });

  const warrantiesQuery = useQuery({
    queryKey: ["my-warranties"],
    enabled: activeTab === "warranties",
    queryFn: async () => {
      const res = await getMyWarrantiesApi();
      return res?.data ?? res ?? [];
    },
  });

  const tradeInQuery = useQuery({
    queryKey: ["my-trade-in-requests"],
    enabled: activeTab === "trade-in",
    queryFn: async () => {
      const res = await getMyTradeInRequestsApi();
      return res?.data ?? res ?? [];
    },
  });

  const alertsQuery = useQuery({
    queryKey: ["my-product-alerts"],
    enabled: activeTab === "alerts",
    queryFn: async () => {
      const res = await getMyAlertsApi();
      return res?.data ?? res ?? [];
    },
  });

  const activeOrdersQuery = useQuery({
    queryKey: ["my-active-orders", user?.id],
    enabled: activeTab === "active-orders" && Boolean(user?.id),
    queryFn: async () => {
      const res = await getActiveOrdersByUserApi(user.id);
      return res?.data ?? res ?? [];
    },
  });

  const myReviewsQuery = useQuery({
    queryKey: ["my-reviews"],
    enabled: activeTab === "reviews",
    queryFn: async () => {
      const res = await getMyReviewsApi();
      return res?.data ?? res ?? [];
    },
  });

  const deleteAlertMutation = useMutation({
    mutationFn: (id) => unsubscribeAlertApi(id),
    onSuccess: () => {
      showSuccessToast(t("customerHub.alertUnsubSuccess"));
      queryClient.invalidateQueries({ queryKey: ["my-product-alerts"] });
    },
    onError: () => {
      showErrorToast(t("customerHub.alertUnsubError"));
    },
  });

  const claimMutation = useMutation({
    mutationFn: ({ id, note }) => requestWarrantyClaimApi(id, { note }),
    onSuccess: () => {
      showSuccessToast(t("customerHub.claimSuccess"));
      setClaimTarget(null);
      setClaimNote("");
      queryClient.invalidateQueries({ queryKey: ["my-warranties"] });
    },
    onError: () => {
      showErrorToast(t("customerHub.claimError"));
    },
  });

  const warranties = Array.isArray(warrantiesQuery.data) ? warrantiesQuery.data : [];
  const tradeIns = Array.isArray(tradeInQuery.data) ? tradeInQuery.data : [];
  const alerts = Array.isArray(alertsQuery.data) ? alertsQuery.data : [];
  const activeOrders = Array.isArray(activeOrdersQuery.data) ? activeOrdersQuery.data : [];
  const myReviews = Array.isArray(myReviewsQuery.data) ? myReviewsQuery.data : [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("customerHub.title")}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t("customerHub.subtitle")}
          </p>
        </div>
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          {t("customerHub.backToProfile")}
          <ExternalLink className="size-4" />
        </Link>
      </div>

      {/* Smart Next-Step Suggestions */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 sm:p-4 space-y-2.5">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-primary dark:text-blue-400">
          <Sparkles className="size-3.5" aria-hidden="true" />
          <span>{t("customerHub.smartBanner.title")}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/track-order"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-primary/50"
          >
            <Package className="size-3.5 text-blue-500" aria-hidden="true" />
            <span>{t("customerHub.smartBanner.trackOrder")}</span>
          </Link>
          <Link
            to="/warranty-lookup"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-primary/50"
          >
            <ShieldCheck className="size-3.5 text-indigo-500" aria-hidden="true" />
            <span>{t("customerHub.smartBanner.lookupWarranty")}</span>
          </Link>
          <Link
            to="/loyalty"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-primary/50"
          >
            <Award className="size-3.5 text-amber-500" aria-hidden="true" />
            <span>{t("customerHub.smartBanner.checkLoyalty")}</span>
          </Link>
          <Link
            to="/trade-in"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-primary/50"
          >
            <ArrowLeftRight className="size-3.5 text-emerald-500" aria-hidden="true" />
            <span>{t("customerHub.smartBanner.startTradeIn")}</span>
          </Link>
          <Link
            to="/my-invoices"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-primary/50"
          >
            <ReceiptText className="size-3.5 text-cyan-500" aria-hidden="true" />
            <span>{t("orders:vatInvoices.manageLink")}</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/60">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                isActive
                  ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Icon className="size-4" />
              {t(tab.labelKey)}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 min-h-[320px]">
        {activeTab === "active-orders" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t("customerHub.activeOrdersTitle")}</h2>
              <Link to="/orders" className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700">
                {t("customerHub.viewAllOrders")}
              </Link>
            </div>
            {activeOrdersQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : activeOrdersQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">{t("customerHub.activeOrdersError")}</p>
                <button type="button" onClick={() => activeOrdersQuery.refetch()} className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white cursor-pointer">
                  {t("customerHub.retry")}
                </button>
              </div>
            ) : activeOrders.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Package className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">{t("customerHub.activeOrdersEmpty")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeOrders.map((order) => (
                  <Link
                    key={order.id}
                    to={`/orders-detail/${order.id}`}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 flex flex-wrap items-center justify-between gap-3 transition-colors"
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-slate-900 dark:text-white">{order.orderCode || `#${order.id}`}</p>
                      <p className="text-xs text-slate-500">{order.createdAt ? new Date(order.createdAt).toLocaleDateString(dateLocale) : ""}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-blue-600 dark:text-blue-400 tabular-nums">{formatPrice(order.totalPrice || 0)}</span>
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400">{order.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "reviews" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t("customerHub.myReviewsTitle")}</h2>
            {myReviewsQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : myReviewsQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">{t("customerHub.myReviewsError")}</p>
                <button type="button" onClick={() => myReviewsQuery.refetch()} className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white cursor-pointer">
                  {t("customerHub.retry")}
                </button>
              </div>
            ) : myReviews.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Star className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">{t("customerHub.myReviewsEmpty")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {myReviews.map((rv) => (
                  <div key={rv.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{rv.product?.name || t("customerHub.productFallback", { id: rv.productId })}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500 shrink-0">
                        <Star className="size-3.5 fill-amber-500" /> {rv.rating}/5
                      </span>
                    </div>
                    {rv.comment && <p className="text-sm text-slate-600 dark:text-slate-300">{rv.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "warranties" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t("customerHub.warrantiesTitle")}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => warrantiesQuery.refetch()}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label={t("customerHub.refreshWarrantiesAria")}
                >
                  <RefreshCw className="size-4" />
                </button>
                <Link
                  to="/warranty-lookup"
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  {t("customerHub.lookupImeiBtn")}
                </Link>
              </div>
            </div>
            {warrantiesQuery.isLoading ? (
              <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : warrantiesQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">{t("customerHub.warrantiesError")}</p>
                <button
                  type="button"
                  onClick={() => warrantiesQuery.refetch()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  {t("customerHub.retry")}
                </button>
              </div>
            ) : warranties.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <ShieldCheck className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">{t("customerHub.warrantiesEmpty")}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {warranties.map((w) => {
                  const meta = WARRANTY_STATUS[w.status] || WARRANTY_STATUS.active;
                  const historyList = Array.isArray(w.claimHistory) ? w.claimHistory : [];
                  const latestEntry = historyList.length > 0 ? historyList[historyList.length - 1] : null;
                  return (
                    <div key={w.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5 flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">{w.product?.name || t("customerHub.productAlt")}</p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">IMEI/Serial: {w.serialOrImei}</p>
                        </div>
                        <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.cls}`}>{t(`customerHub.warrantyStatus.${WARRANTY_STATUS[w.status] ? w.status : "active"}`)}</span>
                      </div>

                      {latestEntry && (
                        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 text-xs space-y-0.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                              <Clock className="size-3 shrink-0" aria-hidden="true" />
                              {t(`customerHub.warrantyHistoryActions.${latestEntry.action}`, { defaultValue: latestEntry.action || t("customerHub.warrantyHistoryUpdate") })}
                            </span>
                            <span className="font-mono shrink-0">
                              {latestEntry.at ? new Date(latestEntry.at).toLocaleDateString(dateLocale) : ""}
                            </span>
                          </div>
                          {latestEntry.note && (
                            <p className="text-slate-600 dark:text-slate-300 line-clamp-2 break-words">
                              {latestEntry.note}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2 mt-auto pt-1">
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>{t("customerHub.orderPrefix")} {w.order?.orderCode || `#${w.orderId}`}</span>
                          <span>{t("customerHub.expiresPrefix")} {w.expiresAt ? new Date(w.expiresAt).toLocaleDateString(dateLocale) : "—"}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setHistoryTarget(w)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <History className="size-3" />
                            <span>{t("customerHub.warrantyHistoryBtn")}</span>
                            {historyList.length > 0 && (
                              <span className="px-1 rounded bg-slate-200/80 dark:bg-slate-700 text-[10px] font-mono">
                                {historyList.length}
                              </span>
                            )}
                          </button>
                          {w.status === "active" && (
                            <button
                              type="button"
                              onClick={() => {
                                setClaimTarget(w);
                                setClaimNote("");
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                            >
                              <Wrench className="size-3" />
                              {t("customerHub.sendWarrantyClaim")}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "trade-in" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t("customerHub.tradeInTitle")}</h2>
              <Link
                to="/trade-in"
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
              >
                {t("customerHub.createTradeInBtn")}
              </Link>
            </div>
            {tradeInQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : tradeInQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">{t("customerHub.tradeInError")}</p>
                <button
                  type="button"
                  onClick={() => tradeInQuery.refetch()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  {t("customerHub.retry")}
                </button>
              </div>
            ) : tradeIns.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <ArrowLeftRight className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">{t("customerHub.tradeInEmpty")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tradeIns.map((item) => {
                  const meta = TRADE_IN_STATUS[item.status] || TRADE_IN_STATUS.pending;
                  return (
                    <div key={item.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{item.deviceModel}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.deviceCategory} • {t("customerHub.conditionPrefix")} {item.conditionGrade}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[11px] text-slate-500">{t("customerHub.offeredPriceLabel")}</p>
                          <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
                            {item.finalOfferPrice != null ? formatPrice(item.finalOfferPrice) : t("customerHub.appraising")}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${meta.cls}`}>{t(`customerHub.tradeInStatus.${TRADE_IN_STATUS[item.status] ? item.status : "pending"}`)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "alerts" && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t("customerHub.alertsTitle")}</h2>
            {alertsQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : alertsQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">{t("customerHub.alertsError")}</p>
                <button
                  type="button"
                  onClick={() => alertsQuery.refetch()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  {t("customerHub.retry")}
                </button>
              </div>
            ) : alerts.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Bell className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">{t("customerHub.alertsEmpty")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {alert.product?.name || t("customerHub.productFallback", { id: alert.productId })}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {alert.alertType === "price_drop"
                          ? (alert.targetPrice
                              ? t("customerHub.priceDropBelow", { price: formatPrice(alert.targetPrice) })
                              : t("customerHub.priceDropAlert"))
                          : t("customerHub.backInStockAlert")}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deleteAlertMutation.isPending}
                      onClick={() => deleteAlertMutation.mutate(alert.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      {t("customerHub.cancel")}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "tickets" && (
          <div className="py-8 text-center space-y-4">
            <Ticket className="size-10 mx-auto text-blue-600 dark:text-blue-400" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{t("customerHub.ticketsTitle")}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                {t("customerHub.ticketsDesc")}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/support-tickets"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
              >
                {t("customerHub.openTicketsBtn")}
              </Link>
              <Link
                to="/contact"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t("customerHub.newContactBtn")}
              </Link>
            </div>
          </div>
        )}

        {activeTab === "sessions" && <ActiveSessionsTab />}
      </div>

      <Modal
        isOpen={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        title={t("warrantyClaim.title")}
        subtitle={claimTarget?.serialOrImei}
        size="md"
        loading={claimMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setClaimTarget(null)}>
              {t("warrantyClaim.cancel")}
            </Button>
            <Button type="submit" form="customer-hub-claim-form" loading={claimMutation.isPending}>
              {t("warrantyClaim.submit")}
            </Button>
          </>
        }
      >
        <form
          id="customer-hub-claim-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!claimTarget) return;
            if (claimNote.trim().length < 5) {
              showErrorToast(t("customerHub.claimNoteMin"));
              return;
            }
            claimMutation.mutate({ id: claimTarget.id, note: claimNote.trim() });
          }}
          className="space-y-4"
        >
          <ModalGuideBanner>
            {t("customerHub.claimGuide")}
          </ModalGuideBanner>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              {t("warrantyClaim.noteLabel")} <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              minLength={5}
              maxLength={500}
              rows={4}
              value={claimNote}
              onChange={(e) => setClaimNote(e.target.value)}
              placeholder={t("warrantyClaim.notePlaceholder")}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
            <FieldMeta helperText={t("customerHub.claimHelper")} value={claimNote} minLength={5} maxLength={500} />
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={t("customerHub.warrantyHistoryTitle")}
        subtitle={historyTarget?.serialOrImei}
        size="lg"
      >
        {Array.isArray(historyTarget?.claimHistory) && historyTarget.claimHistory.length > 0 ? (
          <div className="space-y-2.5">
            {[...historyTarget.claimHistory].reverse().map((entry, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {t(`customerHub.warrantyHistoryActions.${entry.action}`, { defaultValue: entry.action || t("customerHub.warrantyHistoryUpdate") })}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                    {entry.at ? new Date(entry.at).toLocaleString(dateLocale) : "—"}
                  </span>
                </div>
                {entry.note && (
                  <p className="text-slate-600 dark:text-slate-300 break-words">{entry.note}</p>
                )}
                {entry.replacementSerial && (
                  <p className="font-mono text-blue-600 dark:text-blue-400">
                    {t("customerHub.warrantyReplacementPrefix")} {entry.replacementSerial}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
            {t("customerHub.warrantyHistoryEmpty")}
          </p>
        )}
      </Modal>
    </div>
  );
};

export default CustomerHubPage;
