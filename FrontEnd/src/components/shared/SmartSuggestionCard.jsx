import React from "react";
import { Link } from "react-router-dom";
import { Sparkles, ArrowRight } from "lucide-react";

const SmartSuggestionCard = ({
  icon: Icon = Sparkles,
  title,
  description,
  ctaLabel,
  ctaTo,
  onClick,
  tone = "primary",
  className = "",
}) => {
  const toneClasses = {
    primary: "bg-primary/5 border-primary/20 text-primary dark:text-blue-400",
    emerald: "bg-emerald-500/5 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
    amber: "bg-amber-500/5 border-amber-500/20 text-amber-600 dark:text-amber-400",
  };
  const cls = toneClasses[tone] || toneClasses.primary;

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cls} ${className}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className="size-8 rounded-xl bg-white/70 dark:bg-dark-surface/70 flex items-center justify-center shrink-0">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          {title && (
            <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
              {title}
            </p>
          )}
          {description && (
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {ctaLabel && ctaTo && (
        <Link
          to={ctaTo}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-900 dark:text-white hover:border-primary/50 shrink-0 transition-colors"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      )}
      {ctaLabel && !ctaTo && onClick && (
        <button
          type="button"
          onClick={onClick}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border text-xs font-semibold text-slate-900 dark:text-white hover:border-primary/50 shrink-0 transition-colors cursor-pointer"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default SmartSuggestionCard;
