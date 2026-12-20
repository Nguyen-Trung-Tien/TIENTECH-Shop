import { AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { cn } from "../../utils/cn";

/**
 * Unified Textarea component matching Input styling, focus ring, and error state.
 */
const Textarea = React.forwardRef(
  (
    {
      className,
      containerClassName,
      error,
      label,
      required,
      rows = 4,
      suggestions,
      onSelectSuggestion,
      suggestionsLabel,
      showCount = false,
      maxLength,
      value,
      ...props
    },
    ref
  ) => {
    const validSuggestions = Array.isArray(suggestions)
      ? suggestions.filter((s) => typeof s === "string" && s.trim().length > 0)
      : [];
    const currentValue = typeof value === "string" ? value : "";
    const hasFooter = Boolean(error) || (showCount && typeof maxLength === "number" && maxLength > 0);

    const textareaEl = (
      <textarea
        ref={ref}
        rows={rows}
        value={value}
        maxLength={maxLength}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          "flex min-h-[112px] w-full rounded-xl border border-[var(--adm-border,var(--border-color))] bg-[var(--adm-surface-2,transparent)] dark:bg-dark-surface/20 px-4 py-3 text-sm leading-relaxed text-[var(--adm-text-1,var(--text-main))] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-primary/50 focus:ring-4 focus:ring-primary/10 outline-none transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 resize-y",
          error && "border-danger/70 focus:border-danger focus:ring-danger/15",
          className
        )}
        {...props}
      />
    );

    return (
      <div
        className={cn(
          "w-full min-w-0",
          (label || hasFooter || validSuggestions.length > 0) && "space-y-2",
          containerClassName
        )}
      >
        {label && (
          <label className="block text-xs font-bold text-[var(--adm-text-2,var(--text-secondary))] dark:text-dark-text-secondary">
            {label}
            {required && <span className="text-danger ml-0.5">*</span>}
          </label>
        )}
        {validSuggestions.length > 0 && typeof onSelectSuggestion === "function" && (
          <div className="space-y-1.5">
            {suggestionsLabel && (
              <p className="text-[11px] font-medium text-[var(--adm-text-3,var(--text-muted))]">
                {suggestionsLabel}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              {validSuggestions.map((item) => {
                const isActive = currentValue.trim() === item.trim();
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onSelectSuggestion(item)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer text-left leading-snug",
                      isActive
                        ? "bg-primary/10 border-primary/40 text-primary dark:bg-brand/15 dark:border-brand/40 dark:text-brand"
                        : "bg-[var(--adm-surface-2,transparent)] dark:bg-dark-bg border-[var(--adm-border,var(--border-color))] text-[var(--adm-text-2,var(--text-secondary))] hover:border-primary/40 hover:text-primary dark:hover:border-brand/40 dark:hover:text-brand"
                    )}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {textareaEl}
        {hasFooter && (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <AnimatePresence>
                {error && (
                  <Motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    role="alert"
                    className="flex items-center gap-1.5 text-xs font-medium text-danger dark:text-danger-light"
                  >
                    <FiAlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </Motion.p>
                )}
              </AnimatePresence>
            </div>
            {showCount && typeof maxLength === "number" && maxLength > 0 && (
              <span
                className={cn(
                  "shrink-0 font-mono tabular-nums text-[10px]",
                  currentValue.length >= maxLength * 0.9
                    ? "text-rose-500 font-semibold"
                    : "text-[var(--adm-text-3,var(--text-muted))]"
                )}
              >
                {currentValue.length}/{maxLength}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export { Textarea };
export default Textarea;
