import React from "react";

/**
 * Unified shell for all Admin management pages, enforcing consistent
 * header typography, responsive action slots, optional KPI/filter bars,
 * and zero-overflow flex layout.
 */
const AdminPageShell = ({
  title,
  subtitle,
  actions,
  stats,
  filters,
  children,
  className = "",
}) => {
  return (
    <div className={`space-y-6 min-w-0 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="min-w-0 flex-1">
            {title && (
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white break-words [overflow-wrap:anywhere]">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-dark-text-secondary mt-1 break-words [overflow-wrap:anywhere]">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto sm:shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      {stats && <div className="min-w-0">{stats}</div>}
      {filters && <div className="min-w-0">{filters}</div>}
      <div className="min-w-0 space-y-6">{children}</div>
    </div>
  );
};

export default AdminPageShell;
