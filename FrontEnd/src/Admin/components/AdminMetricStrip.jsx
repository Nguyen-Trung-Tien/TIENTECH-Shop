import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

/**
 * Crisp hairline-divided horizontal KPI strip replacing bulky boxed cards.
 * Supports 2, 3, 4, or 5 columns, optional click/link, monospace tabular numerals,
 * delta signals, and skeleton state.
 */
const AdminMetricStrip = ({ items = [], loading = false, className = "" }) => {
  const colClass =
    items.length <= 2
      ? "grid-cols-1 sm:grid-cols-2"
      : items.length === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : items.length === 4
          ? "grid-cols-2 lg:grid-cols-4"
          : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5";

  if (loading) {
    const count = items.length || 4;
    return (
      <div
        className={`adm-panel grid ${colClass} divide-y sm:divide-y-0 sm:divide-x divide-[var(--adm-border)] overflow-hidden ${className}`}
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="p-4 space-y-2.5 animate-pulse">
            <div className="h-3 w-20 rounded bg-[var(--adm-surface-3)]" />
            <div className="h-6 w-28 rounded bg-[var(--adm-surface-3)]" />
            <div className="h-3 w-16 rounded bg-[var(--adm-surface-2)]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`adm-panel grid ${colClass} divide-y sm:divide-y-0 sm:divide-x divide-[var(--adm-border)] overflow-hidden ${className}`}
    >
      {items.map((item, idx) => {
        const toneColor =
          item.tone === "emerald"
            ? "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]"
            : item.tone === "amber"
              ? "text-[var(--adm-amber)] bg-[var(--adm-amber-soft)]"
              : item.tone === "rose"
                ? "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]"
                : item.tone === "accent"
                  ? "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]"
                  : "text-[var(--adm-text-2)] bg-[var(--adm-surface-2)]";

        const content = (
          <div className="flex flex-col justify-between gap-2 p-3.5 sm:p-4 min-w-0 h-full">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="text-[11px] font-medium text-[var(--adm-text-2)] truncate">
                {item.label}
              </span>
              {item.icon && (
                <span
                  className={`size-6 rounded-md flex items-center justify-center shrink-0 ${toneColor}`}
                >
                  {item.icon}
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2 min-w-0">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-[var(--adm-text-1)] adm-mono truncate">
                {item.value}
              </span>
              {item.delta != null && (
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold adm-mono shrink-0 ${
                    item.isPositive === false
                      ? "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]"
                      : "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]"
                  }`}
                >
                  {item.isPositive === false ? (
                    <ArrowDownRight className="size-3" />
                  ) : (
                    <ArrowUpRight className="size-3" />
                  )}
                  {item.delta}
                </span>
              )}
            </div>

            {item.hint && (
              <span className="text-[11px] text-[var(--adm-text-3)] truncate">
                {item.hint}
              </span>
            )}
          </div>
        );

        const baseCls =
          "block min-w-0 transition-colors hover:bg-[var(--adm-surface-2)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--adm-accent)]";

        if (item.to) {
          return (
            <Link key={item.id || idx} to={item.to} className={baseCls}>
              {content}
            </Link>
          );
        }
        if (item.onClick) {
          return (
            <button
              key={item.id || idx}
              type="button"
              onClick={item.onClick}
              className={`${baseCls} text-left cursor-pointer w-full`}
            >
              {content}
            </button>
          );
        }
        return (
          <div key={item.id || idx} className="min-w-0">
            {content}
          </div>
        );
      })}
    </div>
  );
};

export default AdminMetricStrip;
