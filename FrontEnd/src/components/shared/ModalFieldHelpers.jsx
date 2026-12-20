import React from "react";
import { Info } from "lucide-react";

/**
 * Compact 1-2 line guide/rule banner displayed at the top of Create/Edit/Update modals.
 */
export const ModalGuideBanner = ({ children, tone = "info", className = "" }) => {
  if (!children) return null;
  const tones = {
    info: "bg-blue-500/8 border-blue-500/20 text-blue-700 dark:text-blue-300",
    warning: "bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-300",
  };
  return (
    <div
      className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border text-[11px] sm:text-xs leading-relaxed ${
        tones[tone] || tones.info
      } ${className}`}
    >
      <Info className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
};

/**
 * Subtle row below an input/textarea showing helperText and optional X / Y character counter.
 */
export const FieldMeta = ({ helperText, value, maxLength, minLength, className = "" }) => {
  const showCounter = typeof maxLength === "number" && maxLength > 0;
  if (!helperText && !showCounter) return null;

  const length = typeof value === "string" ? value.length : String(value ?? "").length;
  const isNearLimit = showCounter && length >= maxLength * 0.9;
  const isUnderMin = typeof minLength === "number" && length > 0 && length < minLength;

  return (
    <div className={`flex items-start justify-between gap-2 mt-1 text-[11px] ${className}`}>
      <span
        className={`min-w-0 flex-1 leading-snug ${
          isUnderMin
            ? "text-amber-600 dark:text-amber-400"
            : "text-[var(--adm-text-3,var(--text-muted))]"
        }`}
      >
        {helperText || (isUnderMin ? `Tối thiểu ${minLength} ký tự` : "")}
      </span>
      {showCounter && (
        <span
          className={`shrink-0 font-mono tabular-nums text-[10px] ${
            isNearLimit
              ? "text-rose-500 font-semibold"
              : "text-[var(--adm-text-3,var(--text-muted))]"
          }`}
        >
          {length}/{maxLength}
        </span>
      )}
    </div>
  );
};
