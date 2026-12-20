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
    <div className="adm-panel overflow-hidden">
      <button
        type="button"
        aria-expanded={isExpanded}
        className="w-full p-4 cursor-pointer flex items-center justify-between gap-3 bg-[var(--adm-surface-2)]/40 hover:bg-[var(--adm-surface-2)] transition-colors text-left"
        onClick={() => setIsExpanded((prev) => !prev)}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`size-8 rounded-md flex items-center justify-center shrink-0 transition-colors ${
              isExpanded
                ? "bg-[var(--adm-accent-solid)] text-white"
                : "bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-accent)]"
            }`}
          >
            <FiCpu className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[var(--adm-text-1)] tracking-tight truncate">
              {t("aiInsights.title")}
            </h3>
            <p className="text-[11px] text-[var(--adm-text-3)] truncate">
              {t("aiInsights.subtitle")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!isExpanded && (
            <span className="hidden md:inline text-[10px] font-medium adm-mono text-[var(--adm-text-2)] bg-[var(--adm-surface-1)] px-2 py-0.5 rounded border border-[var(--adm-border)]">
              {t("aiInsights.clickToExpand")}
            </span>
          )}
          <div
            className={`size-7 rounded-md flex items-center justify-center bg-[var(--adm-surface-1)] border border-[var(--adm-border)] text-[var(--adm-text-2)] transition-transform ${
              isExpanded ? "rotate-0" : "rotate-180"
            }`}
          >
            <FiChevronUp className="size-3.5" aria-hidden="true" />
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
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                      <FiTrendingUp className="size-4 text-rose-500 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("aiInsights.promotionTitle")}</span>
                    </h4>
                    <Link
                      to="/admin/vouchers"
                      className="text-[11px] font-semibold text-[var(--adm-accent)] hover:underline shrink-0"
                    >
                      + {t("admin:sidebar.items.vouchers")}
                    </Link>
                  </div>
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
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary uppercase tracking-wider">
                      <FiShoppingBag className="size-4 text-sky-500 shrink-0" aria-hidden="true" />
                      <span className="truncate">{t("aiInsights.restockTitle")}</span>
                    </h4>
                    <Link
                      to="/admin/inventory?action=restock"
                      className="text-[11px] font-semibold text-[var(--adm-accent)] hover:underline shrink-0"
                    >
                      + {t("admin:sidebar.items.inventory")}
                    </Link>
                  </div>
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
                      className="w-full md:w-auto h-9 text-center justify-center px-4 text-xs font-semibold text-white bg-primary hover:bg-primary-hover rounded-md shrink-0 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <FiCpu className="size-3.5" aria-hidden="true" />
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
