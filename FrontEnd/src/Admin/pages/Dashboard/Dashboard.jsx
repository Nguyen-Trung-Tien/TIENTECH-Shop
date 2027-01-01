import {
  ShoppingCart,
  DollarSign,
  Clock,
  AlertTriangle,
  Undo2,
  XCircle,
  Plus,
  Download,
  RefreshCw,
  ArrowRight,
  Package,
} from "lucide-react";
import React, { useState, useMemo, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { hasPermission, PERMISSIONS } from "../../../utils/rbac";
import ChartCard from "../../components/ChartCardComponent/ChartCard";
import AIInsightsWidget from "../../components/AIInsightsWidget/AIInsightsWidget";
import SmartActionStrip from "../../components/SmartActionStrip/SmartActionStrip";
import { exportRevenue, getAdminCounters } from "../../../api/adminApi";
import { useAdminDashboardQuery } from "../../../features/shared/queries/adminQueries";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import DashboardSkeleton from "./components/DashboardSkeleton";
import { AlertBanner } from "../../../components/ui";
import AdminPageShell from "../../components/AdminPageShell";
import AdminMetricStrip from "../../components/AdminMetricStrip";
import { statusMap } from "../../../utils/StatusMap";
import { formatDate } from "../../../utils/format";

const PERIOD_OPTIONS = ["7d", "30d", "month"];

const Dashboard = () => {
  const { t, i18n } = useTranslation(["admin", "common"]);
  const user = useSelector((state) => state.user.user);
  const canViewRevenue = hasPermission(user?.role, PERMISSIONS.REVENUE_VIEW);
  const canReadOrders = hasPermission(user?.role, PERMISSIONS.ORDERS_READ);
  const canReadProducts = hasPermission(user?.role, PERMISSIONS.PRODUCTS_READ);
  const canManageProducts = hasPermission(user?.role, PERMISSIONS.PRODUCTS_MANAGE);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawPeriod = searchParams.get("period") || "7d";
  const period = PERIOD_OPTIONS.includes(rawPeriod) ? rawPeriod : "7d";

  const handlePeriodChange = useCallback(
    (nextPeriod) => {
      const nextParams = new URLSearchParams(searchParams);
      if (nextPeriod === "7d") nextParams.delete("period");
      else nextParams.set("period", nextPeriod);
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const [exporting, setExporting] = useState(false);
  const {
    data: rawDashboard,
    isLoading,
    isFetching,
    error: queryError,
    refetch: fetchDashboard,
  } = useAdminDashboardQuery(period);
  const { data: counters = {} } = useQuery({
    queryKey: ["admin", "counters"],
    queryFn: async () => {
      const res = await getAdminCounters();
      return res?.errCode === 0 && res.data ? res.data : res?.data ?? res ?? {};
    },
    staleTime: 30_000,
  });

  const loading = isLoading;
  const error = queryError ? queryError.message || t("admin:dashboard.loadError") : null;

  const dashboardData = useMemo(() => {
    if (!rawDashboard) return {};
    return Array.isArray(rawDashboard) ? rawDashboard[0] || {} : rawDashboard;
  }, [rawDashboard]);

  const {
    totalOrders = 0,
    pendingOrdersCount = 0,
    totalRevenue = 0,
    cancelRequestedCount = 0,
    returnRequestedCount = 0,
    lowStockCount = 0,
    lowStockProducts = [],
    recentOrders = [],
    change = {},
  } = dashboardData;

  const actionQueue = {
    cancelRequestedCount: Number(cancelRequestedCount) || 0,
    returnRequestedCount: Number(returnRequestedCount) || 0,
  };
  const lowStock = {
    count: Number(lowStockCount) || 0,
    products: Array.isArray(lowStockProducts) ? lowStockProducts : [],
  };

  const formatVnd = useCallback(
    (value) =>
      new Intl.NumberFormat(i18n.language === "en" ? "en-US" : "vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }).format(Number(value) || 0),
    [i18n.language],
  );

  const metricItems = useMemo(() => {
    const { orders: changeOrders = 0, revenue: changeRevenue = 0 } = change;
    return [
      {
        id: "revenue",
        label: t("admin:dashboard.kpi.revenue"),
        value: formatVnd(totalRevenue),
        icon: <DollarSign className="size-3.5" />,
        delta: `${changeRevenue > 0 ? "+" : ""}${changeRevenue}%`,
        isPositive: changeRevenue >= 0,
        tone: "accent",
        to: canViewRevenue ? "/admin/revenue" : undefined,
      },
      {
        id: "orders",
        label: t("admin:dashboard.kpi.totalOrders"),
        value: Number(totalOrders).toLocaleString(),
        icon: <ShoppingCart className="size-3.5" />,
        delta: `${changeOrders > 0 ? "+" : ""}${changeOrders}%`,
        isPositive: changeOrders >= 0,
        tone: "emerald",
        to: canReadOrders ? "/admin/orders" : undefined,
      },
      {
        id: "pending",
        label: t("admin:dashboard.kpi.pendingOrders"),
        value: Number(pendingOrdersCount).toLocaleString(),
        icon: <Clock className="size-3.5" />,
        tone: Number(pendingOrdersCount) > 0 ? "amber" : "emerald",
        to: canReadOrders ? "/admin/orders?tab=pending" : undefined,
      },
      {
        id: "low-stock",
        label: t("admin:dashboard.kpi.lowStockSku"),
        value: `${Number(lowStockCount).toLocaleString()} ${t("admin:dashboard.kpi.skuSuffix")}`,
        icon: <AlertTriangle className="size-3.5" />,
        tone: Number(lowStockCount) > 0 ? "rose" : "emerald",
        to: canReadProducts ? "/admin/products" : undefined,
      },
    ];
  }, [totalRevenue, totalOrders, pendingOrdersCount, lowStockCount, change, formatVnd, t, canViewRevenue, canReadOrders, canReadProducts]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await exportRevenue();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Bao-cao-doanh-thu-${new Date().toLocaleDateString("vi-VN")}.xlsx`,
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      showSuccessToast(t("admin:dashboard.exportSuccess"));
    } catch (e) {
      showErrorToast(e, t("admin:dashboard.exportError"));
    } finally {
      setExporting(false);
    }
  };

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t("admin:dashboard.greetingMorning");
    if (hour < 18) return t("admin:dashboard.greetingAfternoon");
    return t("admin:dashboard.greetingEvening");
  }, [t]);

  return (
    <AdminPageShell
      title={greeting}
      subtitle={t("admin:dashboard.subtitle")}
      badge={
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--adm-emerald-soft)] border border-[var(--adm-emerald)]/20 text-[10px] font-medium text-[var(--adm-emerald)] adm-mono">
          <span className="size-1.5 rounded-full bg-[var(--adm-emerald)] animate-pulse" />
          LIVE
        </span>
      }
      actions={
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div
            role="group"
            aria-label={t("admin:dashboard.period.label")}
            className="inline-flex items-center p-0.5 bg-[var(--adm-surface-2)] border border-[var(--adm-border)] rounded-md"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePeriodChange(opt)}
                  className={`px-2.5 h-7 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] shadow-xs border border-[var(--adm-border)]"
                      : "text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] border border-transparent"
                  }`}
                >
                  {t(`admin:dashboard.period.${opt}`)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => fetchDashboard()}
            disabled={loading}
            aria-label={t("admin:dashboard.refresh")}
            className="h-8 px-2.5 rounded-md bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] border border-[var(--adm-border)] text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{t("admin:dashboard.refresh")}</span>
          </button>

          {canViewRevenue && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="h-8 px-2.5 rounded-md bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] border border-[var(--adm-border)] text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              {exporting ? (
                <>
                  <UnifiedSpinner size="xs" />
                  <span>{t("admin:dashboard.exporting")}</span>
                </>
              ) : (
                <>
                  <Download className="size-3.5" />
                  <span className="hidden sm:inline">{t("admin:dashboard.exportReport")}</span>
                </>
              )}
            </button>
          )}

          {canManageProducts && (
            <Link
              to="/admin/products"
              className="h-8 px-3 rounded-md bg-[var(--adm-accent-solid)] hover:bg-[var(--adm-accent-hover)] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5"
            >
              <Plus className="size-3.5" />
              <span>{t("admin:dashboard.addProduct")}</span>
            </Link>
          )}
        </div>
      }
      stats={<AdminMetricStrip items={metricItems} loading={loading} />}
    >
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <AlertBanner variant="error" message={error} onRetry={fetchDashboard} />
      ) : (
        <div className="space-y-4">
          {/* Smart Actions & Quick-Create Strip */}
          <SmartActionStrip dashboardData={dashboardData} counters={counters} />

          {/* Primary Asymmetric Grid: 8/4 */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-8 adm-panel p-4 min-w-0 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-3 border-b border-[var(--adm-border)]">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--adm-text-1)] tracking-tight">
                    {t("admin:dashboard.chart.title")}
                  </h2>
                  <p className="text-[11px] text-[var(--adm-text-3)]">
                    {t("admin:dashboard.chart.subtitle")}
                  </p>
                </div>
                <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[10px] adm-mono text-[var(--adm-text-3)] uppercase">
                  <span className="size-1.5 rounded-full bg-[var(--adm-accent)]" />
                  {t("admin:dashboard.chart.liveUpdates")}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <ChartCard
                  embedded={true}
                  externalData={dashboardData}
                  externalLoading={loading}
                  onRefresh={fetchDashboard}
                />
              </div>
            </div>

            <div className="xl:col-span-4 flex flex-col gap-4 min-w-0">
              {/* Action Queue Panel (filtered by delegated RBAC feature permissions) */}
              {(canReadOrders || canReadProducts) && (
                <div className="adm-panel overflow-hidden divide-y divide-[var(--adm-border)]">
                  <div className="px-3.5 py-2.5 bg-[var(--adm-surface-2)]/60 flex items-center justify-between">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-2)]">
                      {t("admin:dashboard.queue.title")}
                    </h3>
                    <span className="text-[10px] adm-mono text-[var(--adm-text-3)]">
                      {t("admin:dashboard.queue.itemsCount", {
                        count:
                          (canReadOrders
                            ? actionQueue.cancelRequestedCount + actionQueue.returnRequestedCount
                            : 0) + (canReadProducts ? lowStock.count : 0),
                      })}
                    </span>
                  </div>

                  {canReadOrders && (
                    <>
                      <Link
                        to="/admin/orders?tab=cancel_requested"
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--adm-surface-2)] transition-colors min-w-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="size-7 rounded-md bg-[var(--adm-rose-soft)] text-[var(--adm-rose)] flex items-center justify-center shrink-0">
                            <XCircle className="size-3.5" />
                          </span>
                          <span className="text-xs font-medium text-[var(--adm-text-2)] truncate">
                            {t("admin:dashboard.queue.cancelRequests")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold adm-mono text-[var(--adm-text-1)]">
                            {actionQueue.cancelRequestedCount}
                          </span>
                          <ArrowRight className="size-3.5 text-[var(--adm-text-3)]" />
                        </div>
                      </Link>

                      <Link
                        to="/admin/orders?tab=return_requested"
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--adm-surface-2)] transition-colors min-w-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="size-7 rounded-md bg-[var(--adm-amber-soft)] text-[var(--adm-amber)] flex items-center justify-center shrink-0">
                            <Undo2 className="size-3.5" />
                          </span>
                          <span className="text-xs font-medium text-[var(--adm-text-2)] truncate">
                            {t("admin:dashboard.queue.returnRequests")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold adm-mono text-[var(--adm-text-1)]">
                            {actionQueue.returnRequestedCount}
                          </span>
                          <ArrowRight className="size-3.5 text-[var(--adm-text-3)]" />
                        </div>
                      </Link>
                    </>
                  )}

                  {canReadProducts && (
                    <Link
                      to="/admin/products"
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--adm-surface-2)] transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="size-7 rounded-md bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] flex items-center justify-center shrink-0">
                          <AlertTriangle className="size-3.5" />
                        </span>
                        <span className="text-xs font-medium text-[var(--adm-text-2)] truncate">
                          {t("admin:dashboard.queue.lowStockAlert")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold adm-mono text-[var(--adm-text-1)]">
                          {lowStock.count} {t("admin:dashboard.kpi.skuSuffix")}
                        </span>
                        <ArrowRight className="size-3.5 text-[var(--adm-text-3)]" />
                      </div>
                    </Link>
                  )}
                </div>
              )}

              {/* Low-Stock Watchlist */}
              <div className="flex-1 adm-panel overflow-hidden min-w-0 flex flex-col">
                <div className="px-3.5 py-2.5 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-2)] truncate">
                    {t("admin:dashboard.lowStock.title")}
                  </h3>
                  <Link
                    to="/admin/products"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--adm-accent)] hover:underline shrink-0"
                  >
                    {t("admin:dashboard.lowStock.viewAll")}
                    <ArrowRight className="size-3" />
                  </Link>
                </div>

                <div className="divide-y divide-[var(--adm-border)] flex-1">
                  {lowStock.products.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[var(--adm-text-3)]">
                      {t("admin:dashboard.lowStock.empty")}
                    </div>
                  ) : (
                    lowStock.products.slice(0, 6).map((prod) => (
                      <div
                        key={prod.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-[var(--adm-surface-2)]/60 transition-colors min-w-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="size-7 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-amber)] flex items-center justify-center shrink-0">
                            <Package className="size-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p
                              className="text-xs font-medium text-[var(--adm-text-1)] line-clamp-1"
                              title={prod.name}
                            >
                              {prod.name}
                            </p>
                            <p className="text-[10px] adm-mono text-[var(--adm-text-3)] whitespace-nowrap">
                              {prod.sku || `ID-${prod.id}`}
                            </p>
                          </div>
                        </div>

                        <Link
                          to={`/admin/product/edit/${prod.id}`}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold adm-mono shrink-0 transition-colors ${
                            Number(prod.totalStock) <= 0
                              ? "bg-[var(--adm-rose-soft)] text-[var(--adm-rose)]"
                              : "bg-[var(--adm-amber-soft)] text-[var(--adm-amber)]"
                          }`}
                        >
                          {t("admin:dashboard.lowStock.stockLeft", {
                            count: Number(prod.totalStock) || 0,
                          })}
                        </Link>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Split Grid: 7/5 */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-7 adm-panel overflow-hidden min-w-0 flex flex-col">
              <div className="px-4 py-3 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--adm-text-1)] truncate">
                    {t("admin:dashboard.recentOrders.title")}
                  </h3>
                  <p className="text-[11px] text-[var(--adm-text-3)] truncate">
                    {t("admin:dashboard.recentOrders.subtitle")}
                  </p>
                </div>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--adm-accent)] hover:underline shrink-0"
                >
                  {t("admin:dashboard.recentOrders.viewAll")}
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="w-full overflow-x-auto adm-scrollbar flex-1">
                <table className="w-full min-w-[520px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/30">
                      <th className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
                        {t("admin:dashboard.recentOrders.orderCode")}
                      </th>
                      <th className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
                        {t("admin:dashboard.recentOrders.customer")}
                      </th>
                      <th className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">
                        {t("admin:dashboard.recentOrders.total")}
                      </th>
                      <th className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
                        {t("admin:dashboard.recentOrders.status")}
                      </th>
                      <th className="px-3.5 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)] text-right">
                        {t("admin:dashboard.recentOrders.action")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-xs text-[var(--adm-text-3)]"
                        >
                          {t("admin:dashboard.recentOrders.empty")}
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => {
                        const statusInfo = statusMap[order.status] || {
                          label: order.status,
                          color: "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]",
                        };
                        return (
                          <tr
                            key={order.id}
                            className="hover:bg-[var(--adm-surface-2)]/60 transition-colors"
                          >
                            <td className="px-3.5 py-2.5 text-xs font-semibold adm-mono text-[var(--adm-text-1)] whitespace-nowrap">
                              <div>#{order.orderCode}</div>
                              <div className="text-[10px] font-normal text-[var(--adm-text-3)]">
                                {formatDate(order.createdAt, i18n.language)}
                              </div>
                            </td>
                            <td
                              className="px-3.5 py-2.5 text-xs text-[var(--adm-text-2)] max-w-[180px]"
                              title={order.receiverName || "-"}
                            >
                              <span className="line-clamp-2 break-words">
                                {order.receiverName || "-"}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-xs font-semibold adm-mono text-[var(--adm-text-1)] text-right whitespace-nowrap">
                              {formatVnd(order.totalPrice)}
                            </td>
                            <td className="px-3.5 py-2.5 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  statusInfo.color || "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]"
                                }`}
                              >
                                {statusInfo.label || order.status}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                              <Link
                                to={`/admin/orders?search=${encodeURIComponent(order.orderCode || "")}`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium text-[var(--adm-accent)] bg-[var(--adm-accent-soft)] hover:bg-[var(--adm-accent-solid)] hover:text-white transition-colors"
                              >
                                {t("admin:dashboard.recentOrders.processNow")}
                                <ArrowRight className="size-3" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-5 min-w-0 flex flex-col">
              <AIInsightsWidget />
            </div>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
};

export default Dashboard;
