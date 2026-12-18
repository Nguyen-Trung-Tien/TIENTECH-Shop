import React from "react";
import { Calendar, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TABS } from "../orderConstants";

const OrderFiltersBar = ({
  activeTab,
  onTabChange,
  startDate = "",
  endDate = "",
  onDateChange,
  onClearDateRange,
}) => {
  const { t } = useTranslation("admin");
  const hasDateFilter = Boolean(startDate || endDate);

  return (
    <div className="space-y-3">
      <div className="bg-white dark:bg-dark-surface p-2 rounded-2xl border border-slate-100 dark:border-dark-border shadow-2xs overflow-x-auto custom-scrollbar">
        <div className="flex items-center gap-1 min-w-max">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? "bg-primary text-white shadow-md shadow-primary/20"
                    : "text-slate-500 dark:text-dark-text-secondary hover:bg-slate-100 dark:hover:bg-dark-bg"
                }`}
              >
                {tab.labelKey ? t(tab.labelKey) : tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {typeof onDateChange === "function" && (
        <div className="bg-white dark:bg-dark-surface p-3 rounded-2xl border border-slate-100 dark:border-dark-border shadow-2xs flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary shrink-0">
            <Calendar className="size-4 text-primary" />
            <span>{t("orders.startDate")} / {t("orders.endDate")}:</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0">
            <input
              type="date"
              aria-label={t("orders.startDate")}
              value={startDate}
              onChange={(e) => onDateChange("startDate", e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-bg text-xs font-semibold text-slate-700 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <input
              type="date"
              aria-label={t("orders.endDate")}
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => onDateChange("endDate", e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-bg text-xs font-semibold text-slate-700 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {hasDateFilter && typeof onClearDateRange === "function" && (
              <button
                type="button"
                onClick={onClearDateRange}
                className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-dark-border text-xs font-bold text-slate-500 hover:text-rose-500 hover:border-rose-200 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <X className="size-3.5" />
                <span>{t("orders.clearDateRange")}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderFiltersBar;
