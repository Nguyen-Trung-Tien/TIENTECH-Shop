import {
  DollarSign as FiDollarSign,
  TrendingUp as FiTrendingUp,
  ShoppingBag as FiShoppingBag,
  Users as FiUsers,
  Download as FiDownload,
  ArrowUpRight as FiArrowUpRight,
  ArrowDownRight as FiArrowDownRight,
  BarChart2 as FiBarChart2,
} from "lucide-react";
import React, { useEffect } from "react";
import { m as Motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exportRevenue } from "../../../api/adminApi";
import { useAdminRevenueQuery } from "../../../features/shared/queries/adminQueries";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import ChartCard from "../../components/ChartCardComponent/ChartCard";
import RevenueForecastWidget from "../../components/RevenueForecastWidget/RevenueForecastWidget";
import AdminPageShell from "../../components/AdminPageShell";
import { Button, EmptyState, ErrorState, Skeleton } from "../../../components/ui";

const VALID_PERIODS = ["today", "week", "month", "year"];

const formatVnd = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(Number(value || 0));

const Revenue = () => {
  const { t } = useTranslation("admin");
  const [searchParams, setSearchParams] = useSearchParams();
  const rawPeriod = searchParams.get("period") || "month";
  const period = VALID_PERIODS.includes(rawPeriod) ? rawPeriod : "month";

  const setPagePeriod = (nextPeriod) => {
    const params = new URLSearchParams(searchParams);
    if (nextPeriod === "month") params.delete("period");
    else params.set("period", nextPeriod);
    setSearchParams(params, { replace: true });
  };

  const {
    data: stats = null,
    isLoading: loading,
    isError,
    error,
    refetch,
  } = useAdminRevenueQuery(period);

  useEffect(() => {
    if (error) {
      showErrorToast(error, t("revenue.loadError"));
    }
  }, [error, t]);

  const handleExport = async () => {
    try {
      const blob = await exportRevenue();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `DoanhThu-${new Date().toLocaleDateString()}.xlsx`,
      );
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      showSuccessToast(t("revenue.exportSuccess"));
    } catch (e) {
      showErrorToast(e, t("revenue.exportError"));
    }
  };

  const formatTrend = (changeVal) => {
    const num = Number(changeVal ?? 0);
    const safe = Number.isFinite(num) ? num : 0;
    return {
      trend: `${safe >= 0 ? "+" : ""}${safe}%`,
      isUp: safe >= 0,
    };
  };

  const revenueTrend = formatTrend(stats?.change?.revenue);
  const profitTrend = formatTrend(stats?.change?.profit);
  const ordersTrend = formatTrend(stats?.change?.orders);
  const usersTrend = formatTrend(stats?.change?.users);

  const statCards = [
    {
      title: t("revenue.cards.totalRevenue"),
      value: stats?.totalRevenue || 0,
      isCurrency: true,
      icon: <FiDollarSign className="size-5 sm:size-6" aria-hidden="true" />,
      color: "bg-primary",
      trend: revenueTrend.trend,
      isUp: revenueTrend.isUp,
    },
    {
      title: t("revenue.cards.estimatedProfit"),
      value: stats?.totalProfit || 0,
      isCurrency: true,
      icon: <FiTrendingUp className="size-5 sm:size-6" aria-hidden="true" />,
      color: "bg-emerald-500",
      trend: profitTrend.trend,
      isUp: profitTrend.isUp,
    },
    {
      title: t("revenue.cards.totalOrders"),
      value: stats?.totalOrders || 0,
      isCurrency: false,
      icon: <FiShoppingBag className="size-5 sm:size-6" aria-hidden="true" />,
      color: "bg-orange-500",
      trend: ordersTrend.trend,
      isUp: ordersTrend.isUp,
    },
    {
      title: t("revenue.cards.newCustomers"),
      value: stats?.newUsers || 0,
      isCurrency: false,
      icon: <FiUsers className="size-5 sm:size-6" aria-hidden="true" />,
      color: "bg-violet-500",
      trend: usersTrend.trend,
      isUp: usersTrend.isUp,
    },
  ];

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-3 min-w-0">
          <span className="size-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-md shadow-primary/20 shrink-0">
            <FiBarChart2 className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 truncate">{t("revenue.title")}</span>
        </span>
      }
      subtitle={t("revenue.subtitle")}
      actions={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <div className="glass-card p-1 sm:p-1.5 flex items-center justify-between sm:justify-start overflow-x-auto touch-pan-x">
            {VALID_PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPagePeriod(p)}
                className={`px-3 sm:px-5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer min-h-[36px] ${
                  period === p
                    ? "bg-primary text-white shadow-md shadow-primary/20"
                    : "text-slate-500 dark:text-dark-text-secondary hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                {t(`revenue.periods.${p}`)}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={handleExport}
            icon={<FiDownload className="size-4.5" aria-hidden="true" />}
            className="font-bold text-xs sm:text-sm min-h-[44px] px-5 sm:px-6 rounded-xl"
          >
            {t("revenue.exportExcel")}
          </Button>
        </div>
      }
    >
      {isError ? (
        <ErrorState
          title={t("revenue.loadError")}
          retryText={t("aiInsights.retry")}
          onRetry={() => refetch()}
        />
      ) : loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-44 w-full" rounded="rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            <Skeleton className="lg:col-span-2 h-80 w-full" rounded="rounded-2xl" />
            <Skeleton className="h-80 w-full" rounded="rounded-2xl" />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {statCards.map((card, i) => (
              <Motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                key={i}
                className="glass-card p-4 sm:p-6 relative overflow-hidden group hover:shadow-lg transition-all duration-300"
              >
                <div
                  className={`size-11 sm:size-12 ${card.color} text-white rounded-xl flex items-center justify-center mb-4 shadow-md group-hover:scale-105 transition-transform`}
                >
                  {card.icon}
                </div>
                <p className="text-[11px] font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                  {card.title}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1 truncate">
                  {card.isCurrency
                    ? formatVnd(card.value)
                    : Number(card.value || 0).toLocaleString("vi-VN")}
                </h3>
                <div className="flex items-center gap-2 mt-3 sm:mt-4">
                  <span
                    className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                      card.isUp
                        ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {card.isUp ? (
                      <FiArrowUpRight className="size-3" aria-hidden="true" />
                    ) : (
                      <FiArrowDownRight className="size-3" aria-hidden="true" />
                    )}{" "}
                    {card.trend}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-dark-text-secondary uppercase">
                    {t("revenue.vsPrevPeriod")}
                  </span>
                </div>
              </Motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
            <div className="lg:col-span-2 glass-card p-4 sm:p-8 min-w-0">
              <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200/70 dark:border-dark-border">
                <div className="min-w-0">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                    {t("revenue.growthChartTitle")}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider mt-0.5">
                    {t("revenue.growthChartSubtitle")}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-primary dark:text-primary-light bg-primary/10 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider shrink-0">
                  <span className="w-1.5 h-1.5 bg-primary dark:bg-primary-light rounded-full animate-pulse" />
                  <span>{t("revenue.live")}</span>
                </div>
              </div>
              <div className="w-full min-w-0">
                <ChartCard embedded={true} />
              </div>
            </div>

            <div className="glass-card p-4 sm:p-8 text-slate-900 dark:text-white relative overflow-hidden min-w-0">
              <div className="relative z-10 space-y-6">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold">
                    {t("revenue.topProductsTitle")}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider mt-0.5">
                    {t("revenue.topProductsSubtitle")}
                  </p>
                </div>

                <div className="space-y-4">
                  {(stats?.topProducts || []).length > 0 ? (
                    stats.topProducts.map((product, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 sm:gap-4 group min-w-0"
                      >
                        <div className="size-10 sm:size-11 rounded-xl bg-slate-50 dark:bg-dark-bg border border-slate-200/70 dark:border-dark-border flex items-center justify-center font-bold text-primary text-xs sm:text-sm group-hover:bg-primary group-hover:text-white transition-all shrink-0">
                          #{i + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-bold truncate group-hover:text-primary dark:group-hover:text-primary-light transition-colors">
                            {product.productName}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                            {t("revenue.soldOrders", { count: product.totalSold })}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-primary dark:text-primary-light">
                            {formatVnd(product.totalRevenue)}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState
                      size="sm"
                      icon={FiShoppingBag}
                      title={t("revenue.emptyProducts")}
                    />
                  )}
                </div>

                <div className="pt-4 border-t border-slate-200/70 dark:border-dark-border">
                  <Link
                    to="/admin/products"
                    className="flex items-center justify-center gap-2 w-full py-3 bg-slate-100/80 dark:bg-dark-bg text-slate-700 dark:text-dark-text-secondary text-xs font-bold uppercase tracking-wider hover:bg-primary hover:text-white dark:hover:bg-primary dark:hover:text-white rounded-xl transition-all min-h-[44px]"
                  >
                    <span>{t("revenue.manageInventory")}</span>
                    <FiArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
      <RevenueForecastWidget />
    </AdminPageShell>
  );
};

export default Revenue;
