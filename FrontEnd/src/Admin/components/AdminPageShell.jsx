import React from "react";

/**
 * Obsidian Command Page Shell for all Admin management views.
 * Compact header with hairline bottom divider, optional metric strip, filter toolbar,
 * and zero-overflow responsive flex layout.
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
    <div className={`space-y-4 min-w-0 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--adm-border)] min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap min-w-0">
              {title && (
                <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--adm-text-1)] break-words [overflow-wrap:anywhere]">
                  {title}
                </h1>
              )}
              {badge && <div className="shrink-0">{badge}</div>}
            </div>
            {subtitle && (
              <p className="text-xs text-[var(--adm-text-3)] mt-0.5 break-words [overflow-wrap:anywhere]">
                {subtitle}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      {stats && <div className="min-w-0">{stats}</div>}
      {filters && <div className="min-w-0">{filters}</div>}
      <div className="min-w-0 space-y-4">{children}</div>
    </div>
  );
};

export default AdminPageShell;
