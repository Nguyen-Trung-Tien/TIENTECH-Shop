import { useTranslation } from "react-i18next";
import { RefreshCw as FiRefreshCw } from "lucide-react";
import { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useAdminDashboardQuery } from "../../../features/shared/queries/adminQueries";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import { useOptionalTheme } from "../../../context/useTheme";

const PERIOD = { WEEK: "week", MONTH: "month", YEAR: "year" };

const convertRevenueData = (arr, labelKey, valueKey) =>
  (arr || []).map((item) => ({
    name: item[labelKey] ?? "N/A",
    value: parseFloat(item[valueKey]) || 0,
  }));

const formatCurrency = (value, billionLabel = "B", millionLabel = "M", locale = "vi-VN") => {
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)} ${billionLabel}`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}${millionLabel}`;
  if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
  return value.toLocaleString(locale);
};

const ChartCard = ({
  embedded = false,
  externalData = null,
  externalLoading = false,
  onRefresh,
}) => {
  const { t, i18n } = useTranslation("admin");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const millionUnit = i18n.language === "en" ? "M" : "tr";
  const { isDark } = useOptionalTheme();
  const [type, setType] = useState(PERIOD.WEEK);

  const {
    data: queriedData,
    isLoading,
    isFetching,
    refetch,
  } = useAdminDashboardQuery("30d", { enabled: !externalData });

  const loading = externalData ? externalLoading : isLoading;
  const fetchDashboard = onRefresh || refetch;

  const dashboardData = useMemo(() => {
    const resolvedRaw = externalData || queriedData || {};
    return {
      totalRevenue: parseFloat(resolvedRaw?.totalRevenue) || 0,
      revenueByWeek: convertRevenueData(resolvedRaw?.revenueByWeek, "date", "revenue"),
      revenueByMonth: convertRevenueData(resolvedRaw?.revenueByMonth, "date", "revenue"),
      revenueByYear: convertRevenueData(resolvedRaw?.revenueByYear, "date", "revenue"),
    };
  }, [externalData, queriedData]);

  const selectedData = useMemo(() => {
    const data =
      type === PERIOD.WEEK
        ? dashboardData.revenueByWeek
        : type === PERIOD.MONTH
          ? dashboardData.revenueByMonth
          : dashboardData.revenueByYear;
    return Array.isArray(data) ? data : [];
  }, [type, dashboardData]);

  const strokeColor = isDark ? "#818cf8" : "#4f46e5";

  return (
    <div className={`w-full ${embedded ? "" : "adm-panel p-4 sm:p-5"}`}>
      {!embedded && (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 pb-3 border-b border-[var(--adm-border)]">
          <div>
            <h5 className="text-sm font-semibold text-[var(--adm-text-1)] tracking-tight">
              {t("chartCard.title")}
            </h5>
            <p className="text-[11px] text-[var(--adm-text-3)] mt-0.5">
              {t("chartCard.subtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="flex items-center gap-1.5 h-8 px-3 bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] rounded-md text-xs font-medium border border-[var(--adm-border)] cursor-pointer transition-colors"
          >
            {loading ? (
              <UnifiedSpinner size="xs" variant="primary" />
            ) : (
              <FiRefreshCw className="size-3.5" />
            )}
            <span>{t("chartCard.refreshData")}</span>
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
        <div>
          <p className="text-[10px] font-semibold text-[var(--adm-text-3)] uppercase tracking-wider mb-0.5">
            {t("chartCard.totalRevenue")}
          </p>
          <p className="text-xl sm:text-2xl font-bold text-[var(--adm-text-1)] adm-mono tracking-tight">
            {formatCurrency(dashboardData.totalRevenue, t("chartCard.billion"), millionUnit, numLocale)}{" "}
            <span className="text-sm font-medium text-[var(--adm-text-3)]">₫</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center p-0.5 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)]">
            {Object.values(PERIOD).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setType(p)}
                className={`px-2.5 h-7 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  type === p
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)]"
                }`}
              >
                {p === "week"
                  ? t("chartCard.periodWeek")
                  : p === "month"
                    ? t("chartCard.periodMonth")
                    : t("chartCard.periodYear")}
              </button>
            ))}
          </div>
          {embedded && (
            <button
              type="button"
              onClick={fetchDashboard}
              disabled={loading}
              className="size-8 inline-flex items-center justify-center rounded-md bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] border border-[var(--adm-border)] text-[var(--adm-text-2)] cursor-pointer transition-colors"
              title={t("chartCard.refreshData")}
            >
              {loading ? (
                <UnifiedSpinner size="xs" variant="primary" />
              ) : (
                <FiRefreshCw className="size-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      <div className="h-[250px] sm:h-[300px] w-full rounded-lg bg-[var(--adm-surface-0)] border border-[var(--adm-border)] p-2 sm:p-3 overflow-x-auto adm-scrollbar">
        {loading ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2">
            <UnifiedSpinner size="md" variant="primary" />
            <span className="text-[11px] text-[var(--adm-text-3)]">{t("chartCard.analyzing")}</span>
          </div>
        ) : selectedData.length === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-1 text-center p-4">
            <p className="text-xs font-medium text-[var(--adm-text-2)]">
              {t("chartCard.emptyTitle")}
            </p>
            <p className="text-[11px] text-[var(--adm-text-3)]">{t("chartCard.emptyDesc")}</p>
          </div>
        ) : (
          <div className="h-full min-w-[460px] sm:min-w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={selectedData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="admRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokeColor} stopOpacity={isDark ? 0.28 : 0.16} />
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(9,9,11,0.06)"}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? "#71717a" : "#71717a", fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? "#71717a" : "#71717a", fontSize: 10, fontFamily: "JetBrains Mono, monospace" }}
                  tickFormatter={(v) => formatCurrency(v, t("chartCard.billion"), millionUnit, numLocale)}
                />
                <Tooltip
                  formatter={(value) => [
                    new Intl.NumberFormat(numLocale, {
                      style: "currency",
                      currency: "VND",
                      maximumFractionDigits: 0,
                    }).format(Number(value) || 0),
                    t("chartCard.revenueLabel", { defaultValue: "Revenue" }),
                  ]}
                  contentStyle={{
                    backgroundColor: isDark ? "#12141a" : "#ffffff",
                    borderRadius: "8px",
                    border: isDark ? "1px solid rgba(255,255,255,0.12)" : "1px solid #e4e4e7",
                    boxShadow: isDark ? "0 12px 32px rgba(0,0,0,0.5)" : "0 8px 24px rgba(9,9,11,0.08)",
                    padding: "8px 12px",
                    color: isDark ? "#f4f4f5" : "#09090b",
                  }}
                  itemStyle={{ fontSize: "12px", fontWeight: "700", color: strokeColor, fontFamily: "JetBrains Mono, monospace" }}
                  labelStyle={{ fontSize: "10px", color: "#71717a", marginBottom: "2px", fontFamily: "JetBrains Mono, monospace" }}
                  cursor={{ stroke: strokeColor, strokeWidth: 1, strokeDasharray: "4 4" }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={strokeColor}
                  strokeWidth={2}
                  fill="url(#admRevenueGrad)"
                  dot={{ fill: strokeColor, strokeWidth: 1.5, r: 3, stroke: isDark ? "#12141a" : "#fff" }}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? "rgba(129,140,248,0.3)" : "rgba(79,70,229,0.2)" }}
                  animationDuration={800}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChartCard;
