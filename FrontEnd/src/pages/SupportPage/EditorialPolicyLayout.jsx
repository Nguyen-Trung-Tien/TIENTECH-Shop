import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, BookOpen } from "lucide-react";

/**
 * Editorial Reading Layout for Policy & Support pages:
 * max-w-3xl readable prose + sticky right-side Table of Contents on Desktop.
 */
const EditorialPolicyLayout = ({
  title,
  subtitle,
  badge,
  toc = [],
  children,
}) => {
  const { t } = useTranslation("common");
  return (
    <div className="flex-1 bg-[var(--surface-0)] text-[var(--text-primary)] py-6 sm:py-8 transition-colors duration-200">
      <div className="w-full max-w-[1140px] mx-auto px-3 sm:px-6 min-w-0">
        {/* Compact Editorial Header */}
        <div className="mb-6 pb-5 border-b border-[var(--border-subtle)]">
          <Link
            to="/support"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-primary transition-colors mb-3"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{t("supportNav.hubBack")}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            {badge && (
              <span className="px-2.5 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary dark:text-blue-400 text-[11px] font-semibold uppercase tracking-wider">
                {badge}
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Content + Sticky Right TOC */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start min-w-0">
          <article className="flex-1 max-w-3xl w-full min-w-0 space-y-6">
            {children}
          </article>

          {toc.length > 0 && (
            <aside className="hidden lg:block w-[220px] shrink-0 sticky top-20">
              <div className="rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
                  <BookOpen className="size-3.5" aria-hidden="true" />
                  <span>{t("supportNav.tocTitle")}</span>
                </p>
                <nav className="space-y-1">
                  {toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="block px-2 py-1.5 rounded-md text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] transition-colors truncate"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditorialPolicyLayout;
