import React from "react";

/**
 * Modern Elevated Page Shell for all Admin management views.
 * Spacious typography, clean hierarchy, zero-overflow responsive flex layout.
 */
const AdminPageShell = ({
  title,
  subtitle,
  badge,
  actions,
  stats,
  filters,
  children,
  className = "",
}) => {
  return (
    <div className={`space-y-5 min-w-0 overflow-x-clip ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--adm-border)] min-w-0">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-3 flex-wrap min-w-0">
              {title && (
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--adm-text-1)] break-words [overflow-wrap:anywhere]">
                  {title}
                </h1>
              )}
              {badge && <div className="shrink-0">{badge}</div>}
            </div>
            {subtitle && (
              <p className="text-sm text-[var(--adm-text-3)] break-words [overflow-wrap:anywhere]">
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
