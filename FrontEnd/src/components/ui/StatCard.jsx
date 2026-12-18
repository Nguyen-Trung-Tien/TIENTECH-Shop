import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

const TONE_MAP = {
  primary:
    "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light",
  success:
    "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
  warning:
    "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
  danger:
    "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400",
  neutral:
    "bg-surface-100 text-surface-600 dark:bg-dark-surface dark:text-dark-text-secondary",
};

/**
 * Unified KPI / Metric card for Admin & User summary grids.
 * Supports optional trend badge (`change` + `isIncrease`) and both `label` or `title`.
 */
const StatCard = ({
  label,
  title,
  value,
  subtext,
  icon: Icon,
  tone = "primary",
  change,
  isIncrease = true,
  onClick,
  className = "",
}) => {
  const displayLabel = label ?? title;
  const toneClasses = TONE_MAP[tone] || TONE_MAP.primary;
  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`w-full h-full text-left bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-[var(--radius-md)] p-4 sm:p-5 transition-colors duration-150 flex items-center gap-4 min-w-0 ${
        onClick
          ? "hover:border-[var(--accent-primary)] cursor-pointer"
          : ""
      } ${className}`}
    >
      {Icon && (
        <div
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 ${toneClasses}`}
        >
          {React.isValidElement(Icon) ? (
            Icon
          ) : typeof Icon === "function" || Icon?.$$typeof ? (
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
          ) : null}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <p className="text-xs font-semibold text-surface-500 dark:text-dark-text-secondary truncate">
            {displayLabel}
          </p>
          {change !== undefined && change !== null && (
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 ${
                isIncrease
                  ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}
            >
              {isIncrease ? (
                <TrendingUp className="size-3" aria-hidden="true" />
              ) : (
                <TrendingDown className="size-3" aria-hidden="true" />
              )}
              <span>{change}</span>
            </span>
          )}
        </div>
        <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[var(--text-primary)] mt-0.5 break-words [overflow-wrap:anywhere]">
          {value}
        </p>
        {subtext && (
          <p className="text-[11px] font-medium text-surface-400 dark:text-dark-text-secondary mt-0.5 truncate">
            {subtext}
          </p>
        )}
      </div>
    </Wrapper>
  );
};

export const StatCell = StatCard;
export default StatCard;
