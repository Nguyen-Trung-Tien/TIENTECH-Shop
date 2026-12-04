import React from "react";
import { useTranslation } from "react-i18next";
import { Filter, RotateCcw } from "lucide-react";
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
      className="w-full border-r border-slate-200 dark:border-dark-border pr-5 py-1 space-y-5 sticky top-24 self-start"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-dark-border">
        <div className="flex items-center gap-2 min-w-0">
          <Filter className="size-4 text-primary shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {t("products.filterTitle")}
          </h2>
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
