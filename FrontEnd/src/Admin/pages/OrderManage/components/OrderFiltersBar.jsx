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
    <div className="adm-panel overflow-hidden divide-y divide-[var(--adm-border)]">
      {/* Status Tabs Strip */}
      <div className="px-2.5 py-2 overflow-x-auto adm-scrollbar">
        <div className="flex items-center gap-1 min-w-max">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-3 h-7 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)]"
                }`}
              >
                {tab.labelKey ? t(tab.labelKey) : tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Date Range Row */}
      {typeof onDateChange === "function" && (
        <div className="px-3 py-2 bg-[var(--adm-surface-2)]/40 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--adm-text-3)] shrink-0">
            <Calendar className="size-3.5 text-[var(--adm-accent)]" />
            <span>
              {t("orders.startDate")} / {t("orders.endDate")}:
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0">
            <input
              type="date"
              aria-label={t("orders.startDate")}
              value={startDate}
              onChange={(e) => onDateChange("startDate", e.target.value)}
              className="h-8 px-2.5 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-xs adm-mono text-[var(--adm-text-1)] focus:outline-none focus:border-[var(--adm-accent)] dark:[color-scheme:dark]"
            />
            <input
              type="date"
              aria-label={t("orders.endDate")}
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => onDateChange("endDate", e.target.value)}
              className="h-8 px-2.5 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-xs adm-mono text-[var(--adm-text-1)] focus:outline-none focus:border-[var(--adm-accent)] dark:[color-scheme:dark]"
            />
            {hasDateFilter && typeof onClearDateRange === "function" && (
              <button
                type="button"
                onClick={onClearDateRange}
                className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-rose)] hover:border-[var(--adm-rose)]/30 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <X className="size-3" />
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
