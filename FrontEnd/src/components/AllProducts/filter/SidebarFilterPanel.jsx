import React from "react";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal, RotateCcw } from "lucide-react";
import FilterSections from "./FilterSections";

const SidebarFilterPanel = ({
  filters,
  categories,
  brands,
  attributes,
  activeCount,
  onUpdateFilters,
  onClearFilters,
  onToggleMultiValue,
  isValueSelected,
}) => {
  const { t } = useTranslation("catalog");

  return (
    <aside
      aria-label={t("products.filterTitle")}
      className="w-full rounded-2xl bg-white dark:bg-[#111c33] border border-slate-200/80 dark:border-slate-700/70 shadow-xs p-5 sticky top-24 self-start"
    >
      <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="size-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="size-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {t("products.filterTitle")}
          </h2>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums shrink-0">
              {activeCount}
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline shrink-0 cursor-pointer"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>{t("products.resetFilters")}</span>
          </button>
        )}
      </div>

      <FilterSections
        filters={filters}
        categories={categories}
        brands={brands}
        attributes={attributes}
        onUpdateFilters={onUpdateFilters}
        onToggleMultiValue={onToggleMultiValue}
        isValueSelected={isValueSelected}
      />
    </aside>
  );
};

export default SidebarFilterPanel;
