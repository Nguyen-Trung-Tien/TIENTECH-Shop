import React, { useState, useEffect } from "react";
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
  renderMobileCard,
  mobileView = "card",
  rowClassName = "",
  className = "",
  ariaLabel,
}) => {
  const { t } = useTranslation("common");
  const [isMobileViewport, setIsMobileViewport] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(max-width: 639px)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mql = window.matchMedia("(max-width: 639px)");
    const handleChange = (e) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mql.matches);
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", handleChange);
      return () => mql.removeEventListener("change", handleChange);
    }
    mql.addListener?.(handleChange);
    return () => mql.removeListener?.(handleChange);
  }, []);

  const safeData = Array.isArray(data) ? data : [];
  const safeColumns = Array.isArray(columns) ? columns : [];
  const hasActionsCol = typeof renderActions === "function";
  const colSpan = Math.max(1, safeColumns.length + (hasActionsCol ? 1 : 0));
  const useMobileCards =
    (mobileView === "card" || typeof renderMobileCard === "function") &&
    isMobileViewport;

  const showToolbar =
    typeof onSearchChange === "function" || Boolean(toolbarExtra);

  return (
    <div
      className={clsx(
        "bg-white dark:bg-dark-surface rounded-lg border border-slate-200 dark:border-dark-border overflow-hidden",
        className,
      )}
    >
      {showToolbar && (
        <div className="p-3 sm:p-3.5 border-b border-slate-100 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {typeof onSearchChange === "function" && (
            <div className="relative w-full sm:w-72 md:w-80">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder || t("actions.search")}
                className="tt-input w-full h-10 sm:h-9 pl-9 pr-8 text-xs sm:text-[13px] rounded-md"
              />
              {Boolean(searchValue) && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label={t("actions.clearSearch")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 size-8 sm:size-7 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="size-4" />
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

      {!useMobileCards ? (
        <>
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
        </>
      ) : (
        <div
          className="divide-y divide-slate-100 dark:divide-dark-border"
          data-testid="datatable-mobile-cards"
        >
          {isLoading ? (
            <div className="p-4">
              <SkeletonTableRows rows={4} cols={2} />
            </div>
          ) : isError ? (
            <div className="p-4">
              <ErrorState
                size="sm"
                title={t("status.errorTitle")}
                description={errorMessage || t("status.errorDescription")}
                retryText={onRetry ? t("actions.retry") : undefined}
                onRetry={onRetry}
                className="border-0 bg-transparent dark:bg-transparent shadow-none"
              />
            </div>
          ) : safeData.length === 0 ? (
            <div className="p-4">
              <EmptyState
                size="sm"
                icon={emptyIcon}
                title={emptyTitle || t("status.emptyTitle")}
                description={emptyDescription || t("status.emptyDescription")}
                className="border-0 bg-transparent dark:bg-transparent shadow-none"
              />
            </div>
          ) : (
            safeData.map((row, rowIdx) => {
              const resolvedRowClass =
                typeof rowClassName === "function"
                  ? rowClassName(row, rowIdx)
                  : rowClassName;

              if (typeof renderMobileCard === "function") {
                return (
                  <div
                    key={row.id ?? rowIdx}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={clsx(
                      "p-3.5 transition-colors",
                      onRowClick && "cursor-pointer active:bg-slate-50 dark:active:bg-dark-bg/40",
                      resolvedRowClass,
                    )}
                  >
                    {renderMobileCard(row, rowIdx, {
                      actions: hasActionsCol ? renderActions(row, rowIdx) : null,
                    })}
                  </div>
                );
              }

              const [primaryCol, ...otherCols] = safeColumns;
              return (
                <div
                  key={row.id ?? rowIdx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={clsx(
                    "p-3.5 space-y-2.5 min-w-0",
                    onRowClick && "cursor-pointer active:bg-slate-50 dark:active:bg-dark-bg/40",
                    resolvedRowClass,
                  )}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                      {primaryCol?.render
                        ? primaryCol.render(row, rowIdx)
                        : primaryCol?.cell
                          ? primaryCol.cell(row, rowIdx)
                          : (row[primaryCol?.accessor] ?? "")}
                    </div>
                    {hasActionsCol && (
                      <div
                        className="shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {renderActions(row, rowIdx)}
                      </div>
                    )}
                  </div>
                  {otherCols.length > 0 && (
                    <div className="grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-100/80 dark:border-dark-border/70">
                      {otherCols.map((col, colIdx) => {
                        const value = col.render
                          ? col.render(row, rowIdx)
                          : col.cell
                            ? col.cell(row, rowIdx)
                            : (row[col.accessor] ?? "");
                        return (
                          <div
                            key={col.key || col.accessor || colIdx}
                            className="flex items-center justify-between gap-3 text-xs min-w-0"
                          >
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-dark-text-secondary shrink-0">
                              {col.header}
                            </span>
                            <div className="min-w-0 text-right text-slate-700 dark:text-slate-300 break-words [overflow-wrap:anywhere]">
                              {value}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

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
