import {
  Activity as FiActivity,
  TrendingUp as FiTrendingUp,
  PieChart as FiPieChart,
  Zap as FiZap,
  ChevronUp as FiChevronUp,
} from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useRevenueForecastQuery } from "../../../features/shared/queries/adminQueries";
import { useOptionalTheme } from "../../../context/useTheme";
import { EmptyState, ErrorState, Skeleton, SkeletonText } from "../../../components/ui";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

const RevenueForecastWidget = () => {
  const { t } = useTranslation("admin");
  const { isDark } = useOptionalTheme();
  const [isExpanded, setIsExpanded] = useState(() => {
    const saved = localStorage.getItem("revenue_forecast_expanded");
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem("revenue_forecast_expanded", JSON.stringify(isExpanded));
  }, [isExpanded]);

  const {
    data,
    isLoading: loading,
    isError,
    refetch,
  } = useRevenueForecastQuery(isExpanded);

  const formatCurrency = (value) => currencyFormatter.format(value);
  const actualLabel = t("revenueForecast.actualSeries");
  const forecastLabel = t("revenueForecast.forecastSeries");

  const chartData = useMemo(() => {
    if (!data) return [];
    return [
      ...(data.history || []).map((h) => ({
        name: h.month,
        [actualLabel]: h.revenue,
        [forecastLabel]: null,
      })),
      ...(data.forecast || []).map((f) => ({
        name: f.month,
        [actualLabel]: null,
        [forecastLabel]: f.predictedRevenue,
      })),
    ];
  }, [data, actualLabel, forecastLabel]);

  return (
    <div className="glass-card overflow-hidden mt-8">
      <button
        type="button"
        aria-expanded={isExpanded}
        className="w-full p-5 sm:p-6 cursor-pointer flex items-center justify-between gap-4 bg-slate-50/40 dark:bg-dark-bg/40 hover:bg-slate-100/60 dark:hover:bg-dark-bg/70 transition-colors text-left"
        onClick={() => setIsExpanded((prev) => !prev)}
      >
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div
            className={`size-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
              isExpanded
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                : "bg-slate-200/80 dark:bg-dark-card border border-transparent dark:border-dark-border text-slate-600 dark:text-dark-text-secondary"
            }`}
          >
            <FiActivity className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
              {t("revenueForecast.title")}
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-dark-text-secondary truncate">
              {t("revenueForecast.subtitle")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div
            className={`size-8 rounded-xl flex items-center justify-center bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 transition-transform ${
              isExpanded ? "rotate-0" : "rotate-180"
            }`}
          >
            <FiChevronUp className="size-4" aria-hidden="true" />
          </div>
        </div>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="overflow-hidden border-t border-slate-200/70 dark:border-dark-border"
          >
            {loading ? (
              <div className="p-5 sm:p-8 space-y-6">
                <Skeleton className="h-[320px] w-full" rounded="rounded-2xl" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Skeleton className="h-28 w-full" rounded="rounded-2xl" />
                  <div className="md:col-span-2">
                    <SkeletonText lines={4} />
                  </div>
                </div>
              </div>
            ) : isError ? (
              <div className="p-5 sm:p-6">
                <ErrorState
                  title={t("revenueForecast.errorTitle")}
                  description={t("revenueForecast.errorDescription")}
                  retryText={t("revenueForecast.retry")}
                  onRetry={() => refetch()}
                />
              </div>
            ) : data ? (
              <div className="p-5 sm:p-8 space-y-8">
                <div className="h-[350px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.14} />
                          <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.14} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke={isDark ? "#1e293b" : "#f1f5f9"}
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fontWeight: 700, fill: isDark ? "#94a3b8" : "#64748b" }}
                        dy={10}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fontWeight: 700, fill: isDark ? "#94a3b8" : "#64748b" }}
                        tickFormatter={(val) => `${(val / 1000000).toFixed(0)}M`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? "rgba(17, 24, 39, 0.92)" : "rgba(255, 255, 255, 0.94)",
                          color: isDark ? "#f8fafc" : "#0f172a",
                          borderRadius: "16px",
                          border: isDark
                            ? "1px solid rgba(255,255,255,0.08)"
                            : "1px solid rgba(226,232,240,0.85)",
                          boxShadow: "0 10px 24px -6px rgb(0 0 0 / 0.15)",
                          fontSize: "12px",
                          fontWeight: "bold",
                        }}
                        formatter={(val) => formatCurrency(val)}
                      />
                      <Legend verticalAlign="top" align="right" height={36} />
                      <Area
                        type="monotone"
                        dataKey={actualLabel}
                        stroke="#1d4ed8"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorReal)"
                      />
                      <Area
                        type="monotone"
                        dataKey={forecastLabel}
                        stroke="#10b981"
                        strokeWidth={3}
                        strokeDasharray="8 8"
                        fillOpacity={1}
                        fill="url(#colorForecast)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
                  <div className="space-y-3 min-w-0">
                    <h4 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                      <FiPieChart className="size-4 text-emerald-500 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("revenueForecast.marketingBudget")}</span>
                    </h4>
                    <div className="bg-emerald-50/80 dark:bg-emerald-500/5 rounded-2xl p-5 border border-emerald-200/70 dark:border-emerald-500/15">
                      <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mb-2 break-words">
                        {formatCurrency(data.marketingBudget?.amount || 0)}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed break-words [overflow-wrap:anywhere]">
                        {data.marketingBudget?.note}
                      </p>
                    </div>
                  </div>

                  <div className="md:col-span-2 space-y-3 min-w-0">
                    <h4 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                      <FiZap className="size-4 text-amber-500 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("revenueForecast.growthStrategy")}</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {data.strategicActions?.map((item, i) => (
                        <div
                          key={i}
                          className="bg-slate-50/80 dark:bg-dark-bg/50 rounded-2xl p-4 border border-slate-200/60 dark:border-dark-border min-w-0"
                        >
                          <p className="text-xs font-bold text-slate-900 dark:text-white mb-1 uppercase tracking-tight break-words [overflow-wrap:anywhere]">
                            {item.action}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-dark-text-secondary font-medium break-words [overflow-wrap:anywhere]">
                            {item.impact}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 dark:bg-primary rounded-2xl p-6 text-white shadow-md">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="size-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <FiTrendingUp className="size-4" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-widest">
                      {t("revenueForecast.aiConclusion")}
                    </p>
                  </div>
                  <p className="text-sm font-medium leading-relaxed opacity-95 break-words [overflow-wrap:anywhere]">
                    {data.summary}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                <EmptyState
                  size="sm"
                  icon={FiActivity}
                  title={t("revenueForecast.emptyTitle")}
                  description={t("revenueForecast.emptyDescription")}
                />
              </div>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RevenueForecastWidget;
