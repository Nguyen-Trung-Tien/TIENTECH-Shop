import { Search as FiSearch, X as FiX } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import Input from "./Input";
import { Button } from "./Button";

/**
 * Unified search & filter toolbar for User & Admin list pages.
 */
const FilterBar = ({
  searchValue = "",
  onSearchChange,
  searchPlaceholder,
  children,
  onReset,
  showReset = false,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const resolvedPlaceholder = searchPlaceholder ?? t("ui.filterBar.searchPlaceholder");
  return (
    <div
      className={`bg-white dark:bg-dark-card border border-surface-200 dark:border-dark-border rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center gap-3 min-w-0 ${className}`}
    >
      {onSearchChange && (
        <div className="relative flex-1 min-w-0">
          <Input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={resolvedPlaceholder}
            icon={<FiSearch className="w-4 h-4" />}
            className={`w-full ${searchValue ? "pr-10" : ""}`}
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label={t("ui.filterBar.clearSearchAria")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700 dark:hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {children && (
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {children}
        </div>
      )}

      {showReset && onReset && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="shrink-0 self-start lg:self-center"
        >
          {t("ui.filterBar.reset")}
        </Button>
      )}
    </div>
  );
};

export default FilterBar;
