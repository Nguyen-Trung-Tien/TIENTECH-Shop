import React from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const PageHeader = ({
  title,
  subtitle,
  backTo,
  backLabel,
  actions,
  badge,
  className = "",
}) => {
  const { t } = useTranslation("common");

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0 ${className}`}
    >
      <div className="min-w-0 flex-1 space-y-1">
        {backTo && (
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-primary dark:text-slate-400 dark:hover:text-white transition-colors mb-1"
          >
            <ArrowLeft className="size-3.5 shrink-0" />
            <span>{backLabel || t("actions.back")}</span>
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white break-words [overflow-wrap:anywhere]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 break-words [overflow-wrap:anywhere]">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};

export default PageHeader;
