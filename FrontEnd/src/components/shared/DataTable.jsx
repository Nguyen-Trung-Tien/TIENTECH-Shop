import React from "react";
import clsx from "clsx";
import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import AppPagination from "../Pagination/Pagination";
import { EmptyState, ErrorState } from "../ui/EmptyState";
import { SkeletonTableRows } from "../ui/Skeleton";

/**
 * Shared server-side DataTable with built-in search, skeleton loading,
 * horizontal scroll container, empty/error states, and pagination.
 */
const DataTable = ({
  columns = [],
  data = [],
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
  page = 1,
  totalPages = 1,
  onPageChange,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  toolbarExtra,
  renderActions,
  actionsHeader,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  onRowClick,
  rowClassName = "",
  className = "",
  ariaLabel,
}) => {
  const { t } = useTranslation("common");
  const safeData = Array.isArray(data) ? data : [];
  const safeColumns = Array.isArray(columns) ? columns : [];
  const hasActionsCol = typeof renderActions === "function";
  const colSpan = Math.max(1, safeColumns.length + (hasActionsCol ? 1 : 0));

  const showToolbar =
    typeof onSearchChange === "function" || Boolean(toolbarExtra);

  return (
    <div
      className={clsx(
        "bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border shadow-xs overflow-hidden",
        className,
      )}
    >
      {showToolbar && (
        <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {typeof onSearchChange === "function" && (
            <div className="relative w-full sm:w-72 md:w-80">
              <Search className="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder || t("actions.search")}
                className="tt-input w-full pl-9 pr-9 text-xs sm:text-sm"
              />
              {Boolean(searchValue) && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label={t("actions.clearSearch")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}
          {toolbarExtra && (
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {toolbarExtra}
            </div>
          )}
        </div>
      )}

      <div className="sm:hidden px-3.5 py-1.5 bg-slate-50 dark:bg-dark-bg/40 border-b border-slate-100 dark:border-dark-border flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
        <span>{t("table.mobileScrollHint")}</span>
        <span className="font-bold uppercase tracking-wider text-[9px] bg-slate-200/60 dark:bg-dark-card px-1.5 py-0.5 rounded">
          {t("table.dataTableBadge")}
        </span>
      </div>

      <div
        role="region"
        tabIndex={0}
        aria-label={ariaLabel || t("table.dataTableBadge")}
        className="w-full overflow-x-auto custom-scrollbar focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <table className="w-full min-w-[580px] md:min-w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-dark-bg/60 border-b border-slate-200/80 dark:border-dark-border">
              {safeColumns.map((col, idx) => (
                <th
                  key={col.key || col.accessor || idx}
                  className={clsx(
                    "px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary",
                    col.headerClassName || col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
              {hasActionsCol && (
                <th className="sticky right-0 bg-slate-50/95 dark:bg-dark-surface/95 backdrop-blur-xs px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary text-right border-l border-slate-200/50 dark:border-dark-border z-10">
                  {actionsHeader || t("table.actions")}
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-dark-border">
            {isLoading ? (
              <tr>
                <td colSpan={colSpan} className="px-4 py-6">
                  <SkeletonTableRows rows={6} cols={Math.min(colSpan, 6)} />
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={colSpan} className="p-4">
                  <ErrorState
                    size="sm"
                    title={t("status.errorTitle")}
                    description={errorMessage || t("status.errorDescription")}
                    retryText={onRetry ? t("actions.retry") : undefined}
                    onRetry={onRetry}
                    className="border-0 bg-transparent dark:bg-transparent shadow-none"
                  />
                </td>
              </tr>
            ) : safeData.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="p-4">
                  <EmptyState
                    size="sm"
                    icon={emptyIcon}
                    title={emptyTitle || t("status.emptyTitle")}
                    description={emptyDescription || t("status.emptyDescription")}
                    className="border-0 bg-transparent dark:bg-transparent shadow-none"
                  />
                </td>
              </tr>
            ) : (
              safeData.map((row, rowIdx) => {
                const resolvedRowClass =
                  typeof rowClassName === "function"
                    ? rowClassName(row, rowIdx)
                    : rowClassName;
                return (
                  <tr
                    key={row.id ?? rowIdx}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={clsx(
                      "hover:bg-slate-50/70 dark:hover:bg-dark-bg/40 transition-colors group",
                      onRowClick && "cursor-pointer",
                      resolvedRowClass,
                    )}
                  >
                    {safeColumns.map((col, colIdx) => (
                      <td
                        key={col.key || col.accessor || colIdx}
                        className={clsx(
                          "px-4 py-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300",
                          col.cellClassName || col.className,
                        )}
                      >
                        {col.render
                          ? col.render(row, rowIdx)
                          : col.cell
                            ? col.cell(row, rowIdx)
                            : (row[col.accessor] ?? "")}
                      </td>
                    ))}
                    {hasActionsCol && (
                      <td className="sticky right-0 bg-white/95 dark:bg-dark-surface/95 backdrop-blur-xs group-hover:bg-slate-50/95 dark:group-hover:bg-dark-surface/95 px-4 py-3 text-right border-l border-slate-100 dark:border-dark-border z-10">
                        {renderActions(row, rowIdx)}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && typeof onPageChange === "function" && (
        <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-dark-border bg-slate-50/50 dark:bg-dark-bg/30 flex justify-center">
          <AppPagination
            page={page}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

export default DataTable;
