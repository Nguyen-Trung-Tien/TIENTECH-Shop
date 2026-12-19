import React from "react";

/**
 * Unified responsive Tabs component (pill or underline variant)
 * with horizontal scroll support on mobile and zero-overflow labels.
 */
const Tabs = ({
  items = [],
  activeKey,
  onChange,
  variant = "pill",
  className = "",
}) => {
  if (!items.length) return null;

  return (
    <div
      role="tablist"
      className={`flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar min-w-0 ${
        variant === "underline"
          ? "border-b border-surface-200 dark:border-dark-border gap-4 pb-0"
          : "p-1 bg-surface-100/80 dark:bg-dark-card rounded-2xl border border-surface-200/80 dark:border-dark-border"
      } ${className}`}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        const Icon = item.icon;

        const baseClasses =
          "relative inline-flex items-center gap-2 whitespace-nowrap text-xs sm:text-sm font-semibold transition-colors duration-200 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50";

        const variantClasses =
          variant === "underline"
            ? `px-1 py-3 -mb-px ${
                isActive
                  ? "text-primary dark:text-primary-light"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`
            : `px-3.5 py-2 rounded-xl ${
                isActive
                  ? "text-primary dark:text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-dark-surface/50"
              }`;

        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            onClick={() => onChange && onChange(item.key)}
            className={`${baseClasses} ${variantClasses} ${
              isActive && variant === "pill"
                ? "bg-white dark:bg-dark-surface shadow-sm border border-surface-200/70 dark:border-dark-border"
                : ""
            } ${
              isActive && variant === "underline"
                ? "border-b-2 border-primary dark:border-primary-light"
                : variant === "underline"
                  ? "border-b-2 border-transparent"
                  : ""
            } ${item.disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <span className="relative z-10 inline-flex items-center gap-2">
              {Icon && (
                <Icon
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span>{item.label}</span>
              {item.count !== undefined && item.count !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                    isActive
                      ? "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light"
                      : "bg-surface-200/80 dark:bg-dark-border text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
