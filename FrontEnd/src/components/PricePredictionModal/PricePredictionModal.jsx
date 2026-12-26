import { X as FiX, TrendingDown as FiTrendingDown, Shield as FiShield, AlertTriangle as FiAlertTriangle, ShoppingBag as FiShoppingBag, Clock as FiClock, CheckCircle2 as FiCheckCircle, Info as FiInfo, Activity as FiActivity } from "lucide-react";
import React, { useEffect, useMemo } from "react";
import { Dialog as RadixDialog } from "radix-ui";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Button, Loader, ErrorState } from "../ui";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { usePricePredictionQuery, extractAiErrorCode } from "../../features/ai/queries";
import { useOptionalTheme } from "../../context/useTheme";

const StatCard = ({
  icon,
  label,
  value,
  subValue,
  advice,
  className = "",
  reliability,
}) => (
  <div
    className={`p-5 rounded-xl border ${advice?.border || "border-[var(--border-subtle)]"} ${advice?.bg || "bg-[var(--surface-1)]"} flex flex-col justify-between transition-colors ${className}`}
  >
    <div>
      <div
        className={`size-10 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center ${advice?.text || "text-slate-400"} shadow-sm mb-4`}
      >
        {icon}
      </div>
      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
        {label}
      </h4>
      <p
        className={`text-2xl font-black ${advice?.text || "text-slate-900 dark:text-white"} uppercase italic mt-1`}
      >
        {value}
      </p>
    </div>
    {subValue && (
      <div className="mt-4 flex items-center gap-2 text-emerald-500 text-[10px] font-black uppercase">
        {subValue}
      </div>
    )}
    {reliability !== undefined && (
      <div className="mt-4 w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
        <Motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: reliability / 100 }}
          style={{ originX: 0 }}
          className="h-full bg-indigo-600 w-full"
        />
      </div>
    )}
    {advice?.suggestion && (
      <p className="text-[11px] font-bold text-slate-500 mt-4 leading-relaxed line-clamp-2">
        {advice.suggestion}
      </p>
    )}
  </div>
);

const TrendChart = ({ data }) => {
  const { t } = useTranslation("common");
  const { isDark } = useOptionalTheme();
  const chartData = useMemo(
    () =>
      data?.aiAnalysis?.chartData || [
        { name: t("pricePrediction.now"), price: data?.currentPrice },
        { name: t("pricePrediction.days30"), price: data?.predicted30 },
        { name: t("pricePrediction.days60"), price: data?.predicted60 },
        { name: t("pricePrediction.days90"), price: data?.predicted90 },
      ],
    [data, t],
  );

  return (
    <div className="p-8 bg-slate-50 dark:bg-slate-800/30 rounded-[2.5rem] border border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h4 className="text-base font-semibold text-slate-900 dark:text-white uppercase tracking-tight flex items-center gap-2">
            <FiTrendingDown className="size-4 text-indigo-600 shrink-0" /> {t("pricePrediction.trendTitle")}
          </h4>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            {t("pricePrediction.trendSubtitle")}
          </p>
        </div>
        <div className="px-4 py-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest mr-2">
            {t("pricePrediction.currentLabel")}
          </span>
          <span className="text-sm font-black text-indigo-600">
            {data?.currentPrice?.toLocaleString()}đ
          </span>
        </div>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={isDark ? "#1e293b" : "#e2e8f0"}
            />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 10,
                fontWeight: 900,
                fill: isDark ? "#94a3b8" : "#64748b",
              }}
              dy={10}
            />
            <YAxis hide domain={["dataMin - 1000000", "dataMax + 1000000"]} />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "rgba(15, 23, 42, 0.95)" : "rgba(255, 255, 255, 0.96)",
                color: isDark ? "#f8fafc" : "#0f172a",
                borderRadius: "16px",
                border: isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(226,232,240,0.9)",
                boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.15)",
                fontSize: "12px",
                fontWeight: "bold",
              }}
              formatter={(value) => [
                Number(value).toLocaleString() + "đ",
                t("pricePrediction.predictedPrice"),
              ]}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#4f46e5"
              strokeWidth={4}
              fillOpacity={1}
              fill="url(#colorPrice)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const AnalysisDetail = ({ icon: Icon, title, content, colorClass }) => (
  <div className="space-y-4">
    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
      {Icon &&
        (React.isValidElement(Icon) ? (
          Icon
        ) : (
          <Icon className={colorClass} />
        ))}{" "}
      {title}
    </h4>
    <div className="p-5 bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-xl text-sm text-[var(--text-secondary)] font-medium leading-relaxed">
      {content}
    </div>
  </div>
);

const PricePredictionModal = ({ productId, isOpen, onClose }) => {
  const { t } = useTranslation(["errors", "common"]);
  const {
    data = null,
    isLoading: loading,
    isError,
    error,
    refetch,
  } = usePricePredictionQuery(productId, isOpen);

  const adviceStyle = useMemo(() => {
    const code = data?.aiAnalysis?.adviceCode;
    switch (code) {
      case "BUY_NOW":
        return {
          bg: "bg-emerald-50 dark:bg-emerald-900/10",
          text: "text-emerald-600",
          border: "border-emerald-100 dark:border-emerald-900/30",
          label: t("common:pricePrediction.buyNow"),
          icon: <FiCheckCircle className="size-5" />,
          suggestion: data?.aiAnalysis?.suggestion,
        };
      case "WAIT":
        return {
          bg: "bg-amber-50 dark:bg-amber-900/10",
          text: "text-amber-600",
          border: "border-amber-100 dark:border-amber-900/30",
          label: t("common:pricePrediction.wait"),
          icon: <FiClock className="size-5" />,
          suggestion: data?.aiAnalysis?.suggestion,
        };
      case "SKIP":
        return {
          bg: "bg-rose-50 dark:bg-rose-900/10",
          text: "text-rose-600",
          border: "border-rose-100 dark:border-rose-900/30",
          label: t("common:pricePrediction.skip"),
          icon: <FiAlertTriangle className="size-5" />,
          suggestion: data?.aiAnalysis?.suggestion,
        };
      default:
        return {
          bg: "bg-slate-50 dark:bg-dark-bg",
          text: "text-slate-600 dark:text-dark-text-secondary",
          border: "border-slate-100 dark:border-dark-border",
          label: t("common:pricePrediction.unknown"),
          icon: <FiInfo className="size-5" />,
        };
    }
  }, [data, t]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const fairPrice = Number(data?.aiAnalysis?.fairPrice || 0);
  const currentPrice = Number(data?.currentPrice || 0);
  const fairPriceComparisonText = useMemo(() => {
    if (currentPrice > 0 && fairPrice > 0 && fairPrice < currentPrice) {
      const pct = Math.round(((currentPrice - fairPrice) / currentPrice) * 100);
      return t("common:pricePrediction.lowerPct", { pct });
    }
    if (currentPrice > 0 && fairPrice > currentPrice) {
      const pct = Math.round(((fairPrice - currentPrice) / currentPrice) * 100);
      return t("common:pricePrediction.currentLowerPct", { pct });
    }
    if (currentPrice > 0 && fairPrice === currentPrice) {
      return t("common:pricePrediction.atFairPrice");
    }
    return t("common:pricePrediction.updatingCompare");
  }, [fairPrice, currentPrice, t]);

  return (
    <RadixDialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <AnimatePresence>
        {isOpen && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <Motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="fixed inset-0 z-[1099] bg-slate-950/60"
              />
            </RadixDialog.Overlay>
            <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 pointer-events-none">
              <RadixDialog.Content
                aria-modal="true"
                aria-labelledby="price-prediction-modal-title"
                className="pointer-events-auto w-full max-w-4xl max-h-[90dvh] flex flex-col focus:outline-none"
              >
                <Motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 16 }}
                  className="relative w-full bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-[var(--radius-lg)] shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
                >
          {/* Header */}
          <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
            <div className="flex items-center gap-4 min-w-0">
              <div className="size-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200 dark:shadow-none shrink-0">
                <FiActivity size={24} />
              </div>
              <div className="min-w-0">
                <h3
                  id="price-prediction-modal-title"
                  className="text-xl font-semibold text-slate-900 dark:text-white uppercase tracking-tight truncate"
                >
                  AI Price Analytics
                </h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1 truncate">
                  {t("common:pricePrediction.subtitle")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common:pricePrediction.closeAria")}
              className="size-10 rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-all text-slate-400 shrink-0 cursor-pointer"
            >
              <FiX size={24} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <Loader size="lg" className="text-indigo-600" />
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">
                  {t("common:pricePrediction.analyzing")}
                </p>
              </div>
            ) : isError ? (
              <ErrorState
                title={t("errors:DEFAULT")}
                description={t(`errors:${extractAiErrorCode(error)}`)}
                onRetry={refetch}
              />
            ) : (
              <div className="space-y-8">
                {/* Main Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <StatCard
                    icon={adviceStyle.icon}
                    label={t("common:pricePrediction.aiAdvice")}
                    value={adviceStyle.label}
                    advice={adviceStyle}
                  />

                  <StatCard
                    icon={<FiShoppingBag className="size-5" />}
                    label={t("common:pricePrediction.fairPriceLabel")}
                    value={`${fairPrice > 0 ? fairPrice.toLocaleString() : "---"}đ`}
                    subValue={
                      <>
                        <FiTrendingDown className="size-3.5 shrink-0" /> {fairPriceComparisonText}
                      </>
                    }
                  />

                  <StatCard
                    icon={<FiShield className="size-5" />}
                    label={t("common:pricePrediction.reliabilityLabel")}
                    value={`${data?.aiAnalysis?.reliability || data?.reliability}%`}
                    reliability={
                      data?.aiAnalysis?.reliability || data?.reliability || 0
                    }
                  />
                </div>

                <TrendChart data={data} />

                {/* Analysis Detail */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <AnalysisDetail
                    icon={FiActivity}
                    title={t("common:pricePrediction.marketAnalysis")}
                    content={data?.aiAnalysis?.trend}
                    colorClass="text-indigo-600"
                  />
                  <AnalysisDetail
                    icon={FiAlertTriangle}
                    title={t("common:pricePrediction.volatilityRisk")}
                    content={data?.aiAnalysis?.risk}
                    colorClass="text-rose-500"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="px-8 py-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-400 min-w-0 flex-1">
              <FiInfo size={14} className="shrink-0" />
              <span className="text-[9px] font-black uppercase tracking-widest break-words [overflow-wrap:anywhere]">
                {data?.aiAnalysis?.isFallback
                  ? t("common:pricePrediction.fallbackNote")
                  : t("common:pricePrediction.aiNote")}
              </span>
            </div>
            <Button
              onClick={onClose}
              variant="primary"
              className="px-8 !rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-xl shadow-slate-900/10"
            >
              {t("common:actions.understood")}
            </Button>
          </div>
                </Motion.div>
              </RadixDialog.Content>
            </div>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
};

export default PricePredictionModal;
