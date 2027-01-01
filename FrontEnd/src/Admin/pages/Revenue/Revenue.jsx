import {
  DollarSign as FiDollarSign,
  TrendingUp as FiTrendingUp,
  ShoppingBag as FiShoppingBag,
  Users as FiUsers,
  Download as FiDownload,
  ArrowUpRight as FiArrowUpRight,
  BarChart2 as FiBarChart2,
} from "lucide-react";
import React, { useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { exportRevenue } from "../../../api/adminApi";
import { useAdminRevenueQuery } from "../../../features/shared/queries/adminQueries";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import ChartCard from "../../components/ChartCardComponent/ChartCard";
import RevenueForecastWidget from "../../components/RevenueForecastWidget/RevenueForecastWidget";
import AdminPageShell from "../../components/AdminPageShell";
import AdminMetricStrip from "../../components/AdminMetricStrip";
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

  const [isExporting, setIsExporting] = React.useState(false);

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await exportRevenue();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `DoanhThu-${new Date().toLocaleDateString()}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      showSuccessToast(t("revenue.exportSuccess"));
    } catch (e) {
      showErrorToast(e, t("revenue.exportError"));
    } finally {
      setIsExporting(false);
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

  const metricItems = useMemo(() => {
    const rev = formatTrend(stats?.change?.revenue);
    const prof = formatTrend(stats?.change?.profit);
    const ord = formatTrend(stats?.change?.orders);
    const usr = formatTrend(stats?.change?.users);
    return [
      {
        id: "revenue",
        label: t("revenue.cards.totalRevenue"),
        value: formatVnd(stats?.totalRevenue || 0),
        icon: <FiDollarSign className="size-3.5" aria-hidden="true" />,
        tone: "accent",
        delta: rev.trend,
        isPositive: rev.isUp,
        hint: t("revenue.vsPrevPeriod"),
      },
      {
        id: "profit",
        label: t("revenue.cards.estimatedProfit"),
        value: formatVnd(stats?.totalProfit || 0),
        icon: <FiTrendingUp className="size-3.5" aria-hidden="true" />,
        tone: "emerald",
        delta: prof.trend,
        isPositive: prof.isUp,
        hint: t("revenue.vsPrevPeriod"),
      },
      {
        id: "orders",
        label: t("revenue.cards.totalOrders"),
        value: Number(stats?.totalOrders || 0).toLocaleString("vi-VN"),
        icon: <FiShoppingBag className="size-3.5" aria-hidden="true" />,
        tone: "amber",
        delta: ord.trend,
        isPositive: ord.isUp,
        hint: t("revenue.vsPrevPeriod"),
      },
      {
        id: "users",
        label: t("revenue.cards.newCustomers"),
        value: Number(stats?.newUsers || 0).toLocaleString("vi-VN"),
        icon: <FiUsers className="size-3.5" aria-hidden="true" />,
        tone: "accent",
        delta: usr.trend,
        isPositive: usr.isUp,
        hint: t("revenue.vsPrevPeriod"),
      },
    ];
  }, [stats, t]);

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2 min-w-0">
          <span className="size-7 rounded-md bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] text-[var(--adm-accent)] flex items-center justify-center shrink-0">
            <FiBarChart2 className="size-3.5" aria-hidden="true" />
          </span>
          <span className="truncate">{t("revenue.title")}</span>
        </span>
      }
      subtitle={t("revenue.subtitle")}
      actions={
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] overflow-x-auto">
            {VALID_PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPagePeriod(p)}
                className={`px-2.5 h-7 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  period === p
                    ? "bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] border border-[var(--adm-border)] shadow-xs"
                    : "text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] border border-transparent"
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
            disabled={isExporting}
            loading={isExporting}
            icon={<FiDownload className="size-3.5" aria-hidden="true" />}
            className="h-8 px-3 rounded-md text-xs font-medium border-[var(--adm-border)] bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] text-[var(--adm-text-1)]"
          >
            {t("revenue.exportExcel")}
          </Button>
        </div>
      }
      stats={!isError ? <AdminMetricStrip items={metricItems} loading={loading} /> : null}
    >
      {isError ? (
        <ErrorState
          title={t("revenue.loadError")}
          retryText={t("aiInsights.retry")}
          onRetry={() => refetch()}
        />
      ) : loading ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <Skeleton className="xl:col-span-8 h-80 w-full" rounded="rounded-lg" />
          <Skeleton className="xl:col-span-4 h-80 w-full" rounded="rounded-lg" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          <div className="xl:col-span-8 adm-panel p-4 min-w-0">
            <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-[var(--adm-border)]">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[var(--adm-text-1)] truncate">
                  {t("revenue.growthChartTitle")}
                </h3>
                <p className="text-[11px] text-[var(--adm-text-3)]">
                  {t("revenue.growthChartSubtitle")}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)] text-[10px] font-medium adm-mono shrink-0">
                <span className="size-1.5 rounded-full bg-[var(--adm-emerald)] animate-pulse" />
                {t("revenue.live")}
              </span>
            </div>
            <ChartCard embedded={true} />
          </div>

          <div className="xl:col-span-4 adm-panel overflow-hidden flex flex-col min-w-0">
            <div className="px-4 py-3 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60">
              <h3 className="text-sm font-semibold text-[var(--adm-text-1)]">
                {t("revenue.topProductsTitle")}
              </h3>
              <p className="text-[11px] text-[var(--adm-text-3)]">
                {t("revenue.topProductsSubtitle")}
              </p>
            </div>

            <div className="flex-1 divide-y divide-[var(--adm-border)] overflow-y-auto adm-scrollbar">
              {(stats?.topProducts || []).length > 0 ? (
                stats.topProducts.map((product, i) => (
                  <div
                    key={i}
                    className="px-4 py-2.5 flex items-center gap-3 hover:bg-[var(--adm-surface-2)]/60 transition-colors min-w-0"
                  >
                    <span className="size-7 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] flex items-center justify-center adm-mono font-semibold text-[var(--adm-accent)] text-[11px] shrink-0">
                      #{i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-[var(--adm-text-1)] truncate">
                        {product.productName}
                      </p>
                      <p className="text-[10px] text-[var(--adm-text-3)] adm-mono">
                        {t("revenue.soldOrders", { count: product.totalSold })}
                      </p>
                    </div>
                    <p className="text-xs font-semibold adm-mono text-[var(--adm-emerald)] shrink-0">
                      {formatVnd(product.totalRevenue)}
                    </p>
                  </div>
                ))
              ) : (
                <div className="p-6">
                  <EmptyState
                    size="sm"
                    icon={FiShoppingBag}
                    title={t("revenue.emptyProducts")}
                  />
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[var(--adm-border)] bg-[var(--adm-surface-2)]/40">
              <Link
                to="/admin/products"
                className="flex items-center justify-center gap-1.5 w-full h-8 rounded-md bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-solid)] text-[var(--adm-text-2)] hover:text-white border border-[var(--adm-border)] hover:border-transparent text-xs font-medium transition-colors"
              >
                <span>{t("revenue.manageInventory")}</span>
                <FiArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
      <RevenueForecastWidget />
    </AdminPageShell>
  );
};

export default Revenue;
