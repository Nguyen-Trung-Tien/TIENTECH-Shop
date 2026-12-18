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
import { m as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import ChartCard from "../../components/ChartCardComponent/ChartCard";
import AIInsightsWidget from "../../components/AIInsightsWidget/AIInsightsWidget";
import { exportRevenue } from "../../../api/adminApi";
import { useAdminDashboardQuery } from "../../../features/shared/queries/adminQueries";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import DashboardSkeleton from "./components/DashboardSkeleton";
import { AlertBanner, StatCard } from "../../../components/ui";
import AdminPageShell from "../../components/AdminPageShell";
import { statusMap } from "../../../utils/StatusMap";
import { formatDate } from "../../../utils/format";

const PERIOD_OPTIONS = ["7d", "30d", "month"];

const Dashboard = () => {
  const { t, i18n } = useTranslation(["admin", "common"]);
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

  const loading = isLoading || isFetching;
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

  const stats = useMemo(() => {
    const {
      orders: changeOrders = 0,
      revenue: changeRevenue = 0,
    } = change;
    return [
      {
        title: t("admin:dashboard.kpi.revenue"),
        value: formatVnd(totalRevenue),
        icon: <DollarSign className="size-5" />,
        change: `${changeRevenue > 0 ? "+" : ""}${changeRevenue}%`,
        isIncrease: changeRevenue >= 0,
        link: "/admin/revenue",
      },
      {
        title: t("admin:dashboard.kpi.totalOrders"),
        value: Number(totalOrders).toLocaleString(),
        icon: <ShoppingCart className="size-5" />,
        change: `${changeOrders > 0 ? "+" : ""}${changeOrders}%`,
        isIncrease: changeOrders >= 0,
        link: "/admin/orders",
      },
      {
        title: t("admin:dashboard.kpi.pendingOrders"),
        value: Number(pendingOrdersCount).toLocaleString(),
        icon: <Clock className="size-5" />,
        isIncrease: Number(pendingOrdersCount) === 0,
        link: "/admin/orders?tab=pending",
      },
      {
        title: t("admin:dashboard.kpi.lowStockSku"),
        value: `${Number(lowStockCount).toLocaleString()} ${t("admin:dashboard.kpi.skuSuffix")}`,
        icon: <AlertTriangle className="size-5" />,
        isIncrease: Number(lowStockCount) === 0,
        link: "/admin/products",
      },
    ];
  }, [totalRevenue, totalOrders, pendingOrdersCount, lowStockCount, change, formatVnd, t]);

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
    <AdminPageShell className="text-slate-900 dark:text-dark-text-primary transition-colors duration-300">
      {/* Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-blue-50/90 via-indigo-50/50 to-slate-100/80 dark:from-slate-900 dark:via-[#0e1628] dark:to-slate-900 text-slate-900 dark:text-white p-5 sm:p-7 md:p-8 border border-blue-100/80 dark:border-slate-800 shadow-sm dark:shadow-xl transition-colors duration-300">
        <div className="absolute -top-16 -right-16 size-64 bg-primary/10 dark:bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 left-1/3 size-56 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white break-words">
              {greeting}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
              {t("admin:dashboard.subtitle")}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
            {/* Period Filter Segmented Control */}
            <div
              role="group"
              aria-label={t("admin:dashboard.period.label")}
              className="inline-flex items-center p-1 bg-white/90 dark:bg-dark-surface/80 border border-slate-200 dark:border-dark-border rounded-xl shadow-2xs"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePeriodChange(opt)}
                    className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? "bg-primary text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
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
              className="px-3.5 py-2.5 bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 active:scale-98 border border-slate-200 dark:border-white/15 backdrop-blur-md rounded-xl text-xs font-bold text-slate-700 dark:text-white transition-all shadow-xs disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 min-h-[42px]"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
              <span>{t("admin:dashboard.refresh")}</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="px-4 py-2.5 bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 active:scale-98 border border-slate-200 dark:border-white/15 backdrop-blur-md rounded-xl text-xs font-bold text-slate-700 dark:text-white transition-all shadow-xs disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2 min-h-[42px]"
            >
              {exporting ? (
                <>
                  <UnifiedSpinner size="xs" />
                  <span>{t("admin:dashboard.exporting")}</span>
                </>
              ) : (
                <>
                  <Download className="size-4" />
                  <span>{t("admin:dashboard.exportReport")}</span>
                </>
              )}
            </button>

            <Link
              to="/admin/products"
              className="px-4 py-2.5 bg-primary hover:bg-primary-hover active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-primary/30 flex items-center justify-center gap-2 text-center min-h-[42px]"
            >
              <Plus className="size-4" />
              <span>{t("admin:dashboard.addProduct")}</span>
            </Link>
          </div>
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <AlertBanner variant="error" message={error} onRetry={fetchDashboard} />
      ) : (
        <div className="space-y-6">
          {/* Primary Bento KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
            {stats.map((item, i) => (
              <Link key={i} to={item.link} className="block group min-w-0">
                <StatCard {...item} />
              </Link>
            ))}
          </div>

          {/* Action Queue Strip */}
          <Motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
          >
            <Link
              to="/admin/orders?tab=cancel_requested"
              className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-dark-surface border border-rose-200/80 dark:border-rose-900/40 hover:border-rose-400 transition-all shadow-xs min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <XCircle className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-500 dark:text-dark-text-secondary truncate">
                    {t("admin:dashboard.queue.cancelRequests")}
                  </p>
                  <p className="text-lg font-black text-slate-900 dark:text-white">
                    {actionQueue.cancelRequestedCount}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0">
                {t("admin:dashboard.queue.reviewNow")} <ArrowRight className="size-3.5" />
              </span>
            </Link>

            <Link
              to="/admin/orders?tab=return_requested"
              className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-dark-surface border border-amber-200/80 dark:border-amber-900/40 hover:border-amber-400 transition-all shadow-xs min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Undo2 className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-500 dark:text-dark-text-secondary truncate">
                    {t("admin:dashboard.queue.returnRequests")}
                  </p>
                  <p className="text-lg font-black text-slate-900 dark:text-white">
                    {actionQueue.returnRequestedCount}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                {t("admin:dashboard.queue.checkNow")} <ArrowRight className="size-3.5" />
              </span>
            </Link>

            <Link
              to="/admin/products"
              className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-dark-surface border border-orange-200/80 dark:border-orange-900/40 hover:border-orange-400 transition-all shadow-xs min-w-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-500 dark:text-dark-text-secondary truncate">
                    {t("admin:dashboard.queue.lowStockAlert")}
                  </p>
                  <p className="text-lg font-black text-slate-900 dark:text-white">
                    {lowStock.count} {t("admin:dashboard.kpi.skuSuffix")}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 dark:text-orange-400 shrink-0">
                {t("admin:dashboard.queue.restockNow")} <ArrowRight className="size-3.5" />
              </span>
            </Link>
          </Motion.div>

          {/* AI Insights Section */}
          <AIInsightsWidget />

          {/* Revenue Chart */}
          <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border shadow-xs overflow-hidden p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100 dark:border-dark-border">
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight mb-0.5 sm:mb-1">
                  {t("admin:dashboard.chart.title")}
                </h3>
                <p className="text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest">
                  {t("admin:dashboard.chart.subtitle")}
                </p>
              </div>
              <div className="self-start sm:self-auto flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-slate-50/50 dark:bg-dark-bg/50 rounded-full border border-slate-100/50 dark:border-dark-border/40 shrink-0">
                <div className="size-2 rounded-full bg-primary animate-pulse" />
                <span className="text-[10px] font-black text-slate-500 dark:text-dark-text-secondary uppercase tracking-widest">
                  {t("admin:dashboard.chart.liveUpdates")}
                </span>
              </div>
            </div>
            <ChartCard
              embedded={true}
              externalData={dashboardData}
              externalLoading={loading}
              onRefresh={fetchDashboard}
            />
          </div>

          {/* Bento Operational Grid: Recent Orders + Low Stock SKUs */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Recent Orders Table */}
            <div className="xl:col-span-7 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border shadow-xs overflow-hidden min-w-0 flex flex-col">
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-dark-border flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {t("admin:dashboard.recentOrders.title")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary truncate">
                    {t("admin:dashboard.recentOrders.subtitle")}
                  </p>
                </div>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline shrink-0"
                >
                  {t("admin:dashboard.recentOrders.viewAll")}
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="w-full overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[540px] text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-dark-bg/60 border-b border-slate-200/80 dark:border-dark-border">
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary">
                        {t("admin:dashboard.recentOrders.orderCode")}
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary">
                        {t("admin:dashboard.recentOrders.customer")}
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary text-right">
                        {t("admin:dashboard.recentOrders.total")}
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary">
                        {t("admin:dashboard.recentOrders.status")}
                      </th>
                      <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary text-right">
                        {t("admin:dashboard.recentOrders.action")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-dark-border">
                    {recentOrders.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-xs font-medium text-slate-400 dark:text-dark-text-secondary"
                        >
                          {t("admin:dashboard.recentOrders.empty")}
                        </td>
                      </tr>
                    ) : (
                      recentOrders.map((order) => {
                        const statusInfo = statusMap[order.status] || {
                          label: order.status,
                          color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
                        };
                        return (
                          <tr
                            key={order.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-dark-bg/40 transition-colors"
                          >
                            <td className="px-4 py-3 text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                              <div>#{order.orderCode}</div>
                              <div className="text-[10px] font-medium text-slate-400">
                                {formatDate(order.createdAt, i18n.language)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold text-slate-700 dark:text-slate-300 max-w-[160px] truncate">
                              {order.receiverName || "-"}
                            </td>
                            <td className="px-4 py-3 text-xs font-black text-slate-900 dark:text-white text-right whitespace-nowrap">
                              {formatVnd(order.totalPrice)}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${statusInfo.color || "bg-slate-100 text-slate-700"}`}
                              >
                                {statusInfo.label || order.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <Link
                                to={`/admin/orders?search=${encodeURIComponent(order.orderCode || "")}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary hover:text-white transition-colors"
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

            {/* Low-Stock SKU List */}
            <div className="xl:col-span-5 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border shadow-xs overflow-hidden min-w-0 flex flex-col">
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-dark-border flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {t("admin:dashboard.lowStock.title")}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-dark-text-secondary truncate">
                    {t("admin:dashboard.lowStock.subtitle")}
                  </p>
                </div>
                <Link
                  to="/admin/products"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline shrink-0"
                >
                  {t("admin:dashboard.lowStock.viewAll")}
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-dark-border flex-1">
                {lowStock.products.length === 0 ? (
                  <div className="p-8 text-center text-xs font-medium text-slate-400 dark:text-dark-text-secondary">
                    {t("admin:dashboard.lowStock.empty")}
                  </div>
                ) : (
                  lowStock.products.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-dark-bg/40 transition-colors min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="size-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                          <Package className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {prod.name}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 dark:text-dark-text-secondary truncate">
                            {prod.sku || `ID-${prod.id}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                            Number(prod.totalStock) <= 0
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {t("admin:dashboard.lowStock.stockLeft", {
                            count: Number(prod.totalStock) || 0,
                          })}
                        </span>
                        <Link
                          to={`/admin/product/edit/${prod.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary hover:text-white transition-colors"
                        >
                          {t("admin:dashboard.lowStock.restockAction")}
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
};

export default Dashboard;
