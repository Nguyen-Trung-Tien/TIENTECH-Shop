import {
  Cpu as FiCpu,
  TrendingUp as FiTrendingUp,
  AlertCircle as FiAlertCircle,
  ShoppingBag as FiShoppingBag,
  ChevronUp as FiChevronUp,
} from "lucide-react";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useAIInsightsQuery } from "../../../features/shared/queries/adminQueries";
import { showSuccessToast } from "../../../utils/toastHelper";
import { EmptyState, ErrorState, Skeleton, SkeletonText } from "../../../components/ui";

const AIInsightsWidget = () => {
  const { t } = useTranslation("admin");
  const [isExpanded, setIsExpanded] = useState(() => {
    const saved = localStorage.getItem("ai_consultant_expanded");
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem("ai_consultant_expanded", JSON.stringify(isExpanded));
  }, [isExpanded]);

  const {
    data: insights,
    isLoading: loading,
    isError,
    refetch,
  } = useAIInsightsQuery(isExpanded);

  return (
    <div className="glass-card overflow-hidden">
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
                ? "bg-primary text-white shadow-md shadow-primary/20"
                : "bg-slate-200/80 dark:bg-dark-card border border-transparent dark:border-dark-border text-slate-600 dark:text-dark-text-secondary"
            }`}
          >
            <FiCpu className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight truncate">
              {t("aiInsights.title")}
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-dark-text-secondary truncate">
              {t("aiInsights.subtitle")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {!isExpanded && (
            <span className="hidden md:inline text-[11px] font-semibold text-slate-600 dark:text-dark-text-secondary bg-white/80 dark:bg-dark-bg/80 px-3 py-1 rounded-full border border-slate-200/80 dark:border-dark-border">
              {t("aiInsights.clickToExpand")}
            </span>
          )}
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
              <div className="p-5 sm:p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-3">
                  <Skeleton className="h-4 w-36" rounded="rounded-md" />
                  <div className="rounded-2xl p-4 border border-slate-200/60 dark:border-dark-border">
                    <SkeletonText lines={3} />
                  </div>
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-4 w-36" rounded="rounded-md" />
                  <div className="rounded-2xl p-4 border border-slate-200/60 dark:border-dark-border">
                    <SkeletonText lines={3} />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <Skeleton className="h-20 w-full" rounded="rounded-2xl" />
                </div>
              </div>
            ) : isError ? (
              <div className="p-5 sm:p-6">
                <ErrorState
                  title={t("aiInsights.errorTitle")}
                  description={t("aiInsights.errorDescription")}
                  retryText={t("aiInsights.retry")}
                  onRetry={() => refetch()}
                />
              </div>
            ) : insights ? (
              <div className="p-4 sm:p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
                <div className="space-y-3 min-w-0">
                  <h4 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                    <FiTrendingUp className="size-4 text-rose-500 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t("aiInsights.promotionTitle")}</span>
                  </h4>
                  <div className="bg-slate-50/80 dark:bg-dark-bg/50 rounded-2xl p-4 sm:p-5 border border-slate-200/60 dark:border-dark-border">
                    <ul className="space-y-3">
                      {insights.promotionSuggestions?.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed min-w-0"
                        >
                          <span className="size-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                          <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3 min-w-0">
                  <h4 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                    <FiShoppingBag className="size-4 text-sky-500 shrink-0" aria-hidden="true" />
                    <span className="truncate">{t("aiInsights.restockTitle")}</span>
                  </h4>
                  <div className="bg-slate-50/80 dark:bg-dark-bg/50 rounded-2xl p-4 sm:p-5 border border-slate-200/60 dark:border-dark-border">
                    <ul className="space-y-3">
                      {insights.restockSuggestions?.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed min-w-0"
                        >
                          <span className="size-1.5 rounded-full bg-sky-500 mt-1.5 shrink-0" />
                          <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="md:col-span-2 border-t border-slate-200/70 dark:border-dark-border pt-4 sm:pt-6">
                  <div className="bg-primary/5 dark:bg-primary/10 border border-primary/15 dark:border-primary/20 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                      <div className="size-10 rounded-xl bg-primary/15 text-primary dark:text-primary-light flex items-center justify-center shrink-0">
                        <FiAlertCircle className="size-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-primary dark:text-primary-light uppercase tracking-wider mb-1">
                          {t("aiInsights.strategicAdvice")}
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-200 font-medium leading-relaxed break-words [overflow-wrap:anywhere]">
                          {insights.strategicAdvice}
                        </p>
                      </div>
                    </div>

                    <Link
                      to="/admin/vouchers"
                      onClick={() => showSuccessToast(t("aiInsights.flashSaleToast"))}
                      className="w-full md:w-auto min-h-[44px] text-center justify-center px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-primary hover:bg-primary-hover rounded-xl shadow-sm shrink-0 flex items-center gap-2 transition cursor-pointer"
                    >
                      <FiCpu className="size-4" aria-hidden="true" />
                      <span>{t("aiInsights.oneClickFlashSale")}</span>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 sm:p-6">
                <EmptyState
                  size="sm"
                  icon={FiCpu}
                  title={t("aiInsights.emptyTitle")}
                  description={t("aiInsights.emptyDescription")}
                />
              </div>
            )}
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIInsightsWidget;
