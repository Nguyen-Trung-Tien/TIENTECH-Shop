import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

/**
 * Modern Elevated KPI Card Grid (Stripe / Shopify Polaris aesthetic).
 * Spacious rounded-2xl cards with soft shadows, clear icons, large readable values,
 * trend badges, and smooth hover lift.
 */
const AdminMetricStrip = ({ items = [], loading = false, className = "" }) => {
  const colClass =
    items.length <= 2
      ? "grid-cols-1 sm:grid-cols-2"
      : items.length === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : items.length === 4
          ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5";

  if (loading) {
    const count = items.length || 4;
    return (
      <div className={`grid ${colClass} gap-4 sm:gap-5 ${className}`}>
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="adm-panel p-5 space-y-3 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 rounded-md bg-[var(--adm-surface-3)]" />
              <div className="size-10 rounded-xl bg-[var(--adm-surface-2)]" />
            </div>
            <div className="h-7 w-32 rounded-lg bg-[var(--adm-surface-3)]" />
            <div className="h-3.5 w-20 rounded-md bg-[var(--adm-surface-2)]" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`grid ${colClass} gap-4 sm:gap-5 ${className}`}>
      {items.map((item, idx) => {
        const iconStyle =
          item.tone === "emerald"
            ? "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]"
            : item.tone === "amber"
              ? "text-[var(--adm-amber)] bg-[var(--adm-amber-soft)]"
              : item.tone === "rose"
                ? "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]"
                : "text-[var(--adm-accent)] bg-[var(--adm-accent-soft)]";

        const content = (
          <div className="flex flex-col justify-between gap-3 p-5 min-w-0 h-full">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <span className="text-sm font-medium text-[var(--adm-text-2)] leading-snug">
                {item.label}
              </span>
              {item.icon && (
                <span
                  className={`size-9 rounded-lg flex items-center justify-center shrink-0 [&>svg]:size-4.5 ${iconStyle}`}
                >
                  {item.icon}
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2 flex-wrap min-w-0">
              <span className="text-2xl font-bold tracking-tight text-[var(--adm-text-1)] adm-mono truncate">
                {item.value}
              </span>
              {item.delta != null && (
                <span
                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-semibold adm-mono shrink-0 ${
                    item.isPositive === false
                      ? "text-[var(--adm-rose)] bg-[var(--adm-rose-soft)]"
                      : "text-[var(--adm-emerald)] bg-[var(--adm-emerald-soft)]"
                  }`}
                >
                  {item.isPositive === false ? (
                    <ArrowDownRight className="size-3.5" />
                  ) : (
                    <ArrowUpRight className="size-3.5" />
                  )}
                  {item.delta}
                </span>
              )}
            </div>

            {item.hint && (
              <span className="text-xs text-[var(--adm-text-3)] truncate">
                {item.hint}
              </span>
            )}
          </div>
        );

        const baseCls =
          "adm-panel block min-w-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--adm-accent-border)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--adm-accent)]";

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
          <div key={item.id || idx} className="adm-panel min-w-0">
            {content}
          </div>
        );
      })}
    </div>
  );
};

export default AdminMetricStrip;
