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
  X,
  Package,
  Star,
  MonitorSmartphone,
  Award,
  Sparkles,
} from "lucide-react";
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
  active: { label: "Còn hạn", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  in_repair: { label: "Đang bảo hành", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  replaced: { label: "Đã đổi máy", cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  expired: { label: "Hết hạn", cls: "bg-slate-500/15 text-slate-600 dark:text-slate-400" },
  void: { label: "Từ chối BH", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const TRADE_IN_STATUS = {
  pending: { label: "Chờ báo giá", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  quoted: { label: "Đã báo giá", cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  accepted: { label: "Đã chốt", cls: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400" },
  completed: { label: "Hoàn tất", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  rejected: { label: "Từ chối", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const CustomerHubPage = () => {
  const { t } = useTranslation("features");
  const user = useSelector((state) => state.user.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [claimTarget, setClaimTarget] = useState(null);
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
      showSuccessToast("Đã hủy theo dõi cảnh báo.");
      queryClient.invalidateQueries({ queryKey: ["my-product-alerts"] });
    },
    onError: () => {
      showErrorToast("Không thể hủy cảnh báo lúc này.");
    },
  });

  const claimMutation = useMutation({
    mutationFn: ({ id, note }) => requestWarrantyClaimApi(id, { note }),
    onSuccess: () => {
      showSuccessToast("Đã gửi yêu cầu bảo hành. Bộ phận kỹ thuật sẽ liên hệ sớm!");
      setClaimTarget(null);
      setClaimNote("");
      queryClient.invalidateQueries({ queryKey: ["my-warranties"] });
    },
    onError: () => {
      showErrorToast("Không thể gửi yêu cầu bảo hành lúc này.");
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
          Về hồ sơ cá nhân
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
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Đơn hàng đang xử lý</h2>
              <Link to="/orders" className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700">
                Xem tất cả đơn
              </Link>
            </div>
            {activeOrdersQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : activeOrdersQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">Không thể tải đơn hàng đang xử lý.</p>
                <button type="button" onClick={() => activeOrdersQuery.refetch()} className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white cursor-pointer">
                  Thử lại
                </button>
              </div>
            ) : activeOrders.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Package className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">Hiện không có đơn hàng nào đang xử lý.</p>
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
                      <p className="text-xs text-slate-500">{order.createdAt ? new Date(order.createdAt).toLocaleDateString("vi-VN") : ""}</p>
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
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Đánh giá của tôi</h2>
            {myReviewsQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : myReviewsQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">Không thể tải đánh giá của bạn.</p>
                <button type="button" onClick={() => myReviewsQuery.refetch()} className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white cursor-pointer">
                  Thử lại
                </button>
              </div>
            ) : myReviews.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Star className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">Bạn chưa viết đánh giá sản phẩm nào.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {myReviews.map((rv) => (
                  <div key={rv.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{rv.product?.name || `Sản phẩm #${rv.productId}`}</p>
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
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Thiết bị bảo hành của bạn</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => warrantiesQuery.refetch()}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Làm mới bảo hành"
                >
                  <RefreshCw className="size-4" />
                </button>
                <Link
                  to="/warranty-lookup"
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  Tra cứu IMEI
                </Link>
              </div>
            </div>
            {warrantiesQuery.isLoading ? (
              <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : warrantiesQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">Không thể tải danh sách bảo hành.</p>
                <button
                  type="button"
                  onClick={() => warrantiesQuery.refetch()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : warranties.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <ShieldCheck className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">Bạn chưa có thiết bị bảo hành điện tử nào.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {warranties.map((w) => {
                  const meta = WARRANTY_STATUS[w.status] || WARRANTY_STATUS.active;
                  return (
                    <div key={w.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">{w.product?.name || "Sản phẩm"}</p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">IMEI/Serial: {w.serialOrImei}</p>
                        </div>
                        <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.cls}`}>{meta.label}</span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>Đơn: {w.order?.orderCode || `#${w.orderId}`}</span>
                          <span>Hết hạn: {w.expiresAt ? new Date(w.expiresAt).toLocaleDateString("vi-VN") : "—"}</span>
                        </div>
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
                            Gửi yêu cầu BH
                          </button>
                        )}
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
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Lịch sử Thu cũ đổi mới</h2>
              <Link
                to="/trade-in"
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
              >
                Tạo yêu cầu mới
              </Link>
            </div>
            {tradeInQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : tradeInQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">Không thể tải yêu cầu thu cũ.</p>
                <button
                  type="button"
                  onClick={() => tradeInQuery.refetch()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : tradeIns.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <ArrowLeftRight className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">Bạn chưa gửi yêu cầu thu cũ đổi mới nào.</p>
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
                          {item.deviceCategory} • Tình trạng: {item.conditionGrade}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[11px] text-slate-500">Giá đề xuất</p>
                          <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
                            {item.finalOfferPrice != null ? formatPrice(item.finalOfferPrice) : "Đang thẩm định"}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${meta.cls}`}>{meta.label}</span>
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
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Cảnh báo Giá & Có hàng lại</h2>
            {alertsQuery.isLoading ? (
              <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
            ) : alertsQuery.isError ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-rose-500">Không thể tải danh sách cảnh báo.</p>
                <button
                  type="button"
                  onClick={() => alertsQuery.refetch()}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  Thử lại
                </button>
              </div>
            ) : alerts.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Bell className="size-10 mx-auto text-slate-300 dark:text-slate-600" />
                <p className="text-sm text-slate-600 dark:text-slate-400">Bạn chưa đăng ký nhận cảnh báo sản phẩm nào.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {alert.product?.name || `Sản phẩm #${alert.productId}`}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {alert.alertType === "price_drop"
                          ? `Báo khi giảm giá${alert.targetPrice ? ` dưới ${formatPrice(alert.targetPrice)}` : ""}`
                          : "Báo khi có hàng lại"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={deleteAlertMutation.isPending}
                      onClick={() => deleteAlertMutation.mutate(alert.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Hủy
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
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Phiếu hỗ trợ & Chăm sóc khách hàng</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Xem lịch sử yêu cầu hỗ trợ kỹ thuật, khiếu nại đơn hàng hoặc gửi yêu cầu mới tới đội ngũ TienTech.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/support-tickets"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
              >
                Mở trang Phiếu hỗ trợ
              </Link>
              <Link
                to="/contact"
                className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Gửi liên hệ mới
              </Link>
            </div>
          </div>
        )}

        {activeTab === "sessions" && <ActiveSessionsTab />}
      </div>

      {claimTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Gửi yêu cầu bảo hành
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                  {claimTarget.serialOrImei}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClaimTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (claimNote.trim().length < 5) {
                  showErrorToast("Vui lòng mô tả lỗi tối thiểu 5 ký tự.");
                  return;
                }
                claimMutation.mutate({ id: claimTarget.id, note: claimNote.trim() });
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Mô tả tình trạng lỗi
                </label>
                <textarea
                  required
                  rows={4}
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder="Ví dụ: Màn hình nhấp nháy khi bật độ sáng tối đa, không lên nguồn..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClaimTarget(null)}
                  className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={claimMutation.isPending}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  Gửi yêu cầu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerHubPage;
