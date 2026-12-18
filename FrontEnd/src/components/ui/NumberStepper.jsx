import React from "react";
import { useTranslation } from "react-i18next";
import { Minus, Plus } from "lucide-react";
import { cn } from "../../utils/cn";

/**
 * Precision quantity stepper locked to [min, max] stock bounds with tabular-nums.
 */
export const NumberStepper = ({
  value = 1,
  min = 1,
  max = 99,
  onChange,
  disabled = false,
  size = "md",
  className = "",
  "aria-label": ariaLabel,
}) => {
  const { t } = useTranslation("common");
  const resolvedAriaLabel = ariaLabel ?? t("ui.numberStepper.quantityAria");
  const num = Number(value) || min;
  const canDec = !disabled && num > min;
  const canInc = !disabled && num < max;

  const btnSize = size === "sm" ? "size-7" : "size-8";
  const textSize = size === "sm" ? "w-8 text-xs" : "w-10 text-sm";

  return (
    <div
      role="group"
      aria-label={resolvedAriaLabel}
      className={cn(
        "inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-1)] overflow-hidden",
        disabled && "opacity-50",
        className
      )}
    >
      <button
        type="button"
        disabled={!canDec}
        onClick={() => canDec && onChange?.(num - 1)}
        aria-label={t("ui.numberStepper.decreaseAria")}
        className={cn(
          btnSize,
          "flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        )}
      >
        <Minus className="size-3.5" aria-hidden="true" />
      </button>
      <span
        className={cn(
          textSize,
          "text-center font-mono font-bold tabular-nums text-[var(--text-primary)] select-none"
        )}
      >
        {num}
      </span>
      <button
        type="button"
        disabled={!canInc}
        onClick={() => canInc && onChange?.(num + 1)}
        aria-label={t("ui.numberStepper.increaseAria")}
        className={cn(
          btnSize,
          "flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
        )}
      >
        <Plus className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

export default NumberStepper;
