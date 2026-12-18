import { ArrowLeft as FiArrowLeft } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

/**
 * Unified page shell providing consistent background tokens, container width,
 * optional back navigation, header, and error banner slot across all user pages.
 */
const PageShell = ({
  title,
  subtitle,
  backTo,
  backLabel,
  actions,
  children,
  maxWidthClass = "container-custom",
  className = "",
}) => {
  const { t } = useTranslation("common");
  const resolvedBackLabel = backLabel || t("actions.back");
  return (
    <div
      className={`flex-1 min-w-0 overflow-x-clip bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors duration-200 pb-6 sm:pb-8 ${className}`}
    >
      {(title || backTo || actions) && (
        <header className="bg-[var(--surface-1)] border-b border-[var(--border-subtle)] py-3.5 sm:py-4 mb-4 sm:mb-5">
          <div className={maxWidthClass}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                {backTo && (
                  <Link
                    to={backTo}
                    aria-label={resolvedBackLabel}
                    className="size-9 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-primary transition-colors shrink-0"
                  >
                    <FiArrowLeft className="size-4" aria-hidden="true" />
                  </Link>
                )}
                <div className="min-w-0 flex-1">
                  {title && (
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] break-words [overflow-wrap:anywhere]">
                      {title}
                    </h1>
                  )}
                  {subtitle && (
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5 break-words [overflow-wrap:anywhere]">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              {actions && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {actions}
                </div>
              )}
            </div>
          </div>
        </header>
      )}
      <div className={`${maxWidthClass} space-y-4`}>{children}</div>
    </div>
  );
};

export default PageShell;
