import React from "react";
import { useTranslation } from "react-i18next";
import {
  Checkbox as RadixCheckbox,
  RadioGroup as RadixRadioGroup,
  Switch as RadixSwitch,
  Slider as RadixSlider,
} from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "../../utils/cn";

export const Checkbox = ({ className = "", label, id, ...props }) => (
  <div className="inline-flex items-center gap-2">
    <RadixCheckbox.Root
      id={id}
      className={cn(
        "peer size-4 shrink-0 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] data-[state=checked]:bg-[var(--accent-primary)] data-[state=checked]:border-[var(--accent-primary)] data-[state=checked]:text-white disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center cursor-pointer transition-colors",
        className
      )}
      {...props}
    >
      <RadixCheckbox.Indicator>
        <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
    {label && (
      <label htmlFor={id} className="text-xs sm:text-sm font-medium text-[var(--text-primary)] cursor-pointer select-none">
        {label}
      </label>
    )}
  </div>
);

export const RadioGroup = ({ className = "", ...props }) => (
  <RadixRadioGroup.Root className={cn("grid gap-2", className)} {...props} />
);

export const RadioGroupItem = ({ className = "", label, id, ...props }) => (
  <div className="inline-flex items-center gap-2">
    <RadixRadioGroup.Item
      id={id}
      className={cn(
        "size-4 rounded-full border border-[var(--border-strong)] bg-[var(--surface-1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] data-[state=checked]:border-[var(--accent-primary)] flex items-center justify-center cursor-pointer",
        className
      )}
      {...props}
    >
      <RadixRadioGroup.Indicator className="size-2 rounded-full bg-[var(--accent-primary)]" />
    </RadixRadioGroup.Item>
    {label && (
      <label htmlFor={id} className="text-xs sm:text-sm font-medium text-[var(--text-primary)] cursor-pointer select-none">
        {label}
      </label>
    )}
  </div>
);

export const Switch = ({ className = "", label, id, ...props }) => (
  <div className="inline-flex items-center gap-2.5">
    <RadixSwitch.Root
      id={id}
      className={cn(
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-[var(--surface-3)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] data-[state=checked]:bg-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="pointer-events-none block size-4 rounded-full bg-white shadow-xs transition-transform translate-x-0.5 data-[state=checked]:translate-x-4" />
    </RadixSwitch.Root>
    {label && (
      <label htmlFor={id} className="text-xs sm:text-sm font-medium text-[var(--text-primary)] cursor-pointer select-none">
        {label}
      </label>
    )}
  </div>
);

export const DualRangeSlider = ({
  min = 0,
  max = 100,
  step = 1,
  value = [min, max],
  onValueChange,
  onValueCommit,
  className = "",
  "aria-label": ariaLabel,
}) => {
  const { t } = useTranslation("common");
  const resolvedAriaLabel = ariaLabel ?? t("ui.formControls.priceRangeAria");
  return (
  <RadixSlider.Root
    min={min}
    max={max}
    step={step}
    value={value}
    onValueChange={onValueChange}
    onValueCommit={onValueCommit}
    aria-label={resolvedAriaLabel}
    className={cn("relative flex w-full touch-none select-none items-center py-2", className)}
  >
    <RadixSlider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-[var(--surface-3)]">
      <RadixSlider.Range className="absolute h-full bg-[var(--accent-primary)]" />
    </RadixSlider.Track>
    <RadixSlider.Thumb
      aria-label={t("ui.formControls.minPriceAria")}
      className="block size-4 rounded-full border-2 border-[var(--accent-primary)] bg-[var(--surface-1)] shadow-xs transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
    />
    <RadixSlider.Thumb
      aria-label={t("ui.formControls.maxPriceAria")}
      className="block size-4 rounded-full border-2 border-[var(--accent-primary)] bg-[var(--surface-1)] shadow-xs transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
    />
  </RadixSlider.Root>
  );
};

export const DateRangePicker = ({
  startDate = "",
  endDate = "",
  onChange,
  className = "",
}) => {
  const { t } = useTranslation("common");
  return (
  <div className={cn("flex flex-wrap items-center gap-2", className)}>
    <input
      type="date"
      value={startDate}
      aria-label={t("ui.formControls.fromDateAria")}
      onChange={(e) => onChange?.({ startDate: e.target.value, endDate })}
      className="h-9 px-2.5 text-xs font-mono rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
    />
    <span className="text-xs text-[var(--text-muted)]">—</span>
    <input
      type="date"
      value={endDate}
      min={startDate || undefined}
      aria-label={t("ui.formControls.toDateAria")}
      onChange={(e) => onChange?.({ startDate, endDate: e.target.value })}
      className="h-9 px-2.5 text-xs font-mono rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
    />
  </div>
  );
};

export const ColorSwatch = ({
  color,
  label,
  selected = false,
  disabled = false,
  onClick,
  className = "",
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    title={label}
    aria-label={label}
    aria-pressed={selected}
    className={cn(
      "relative size-7 rounded-full border transition-transform cursor-pointer flex items-center justify-center",
      selected
        ? "ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--surface-1)] scale-105 border-transparent"
        : "border-[var(--border-strong)] hover:scale-105",
      disabled && "opacity-35 cursor-not-allowed",
      className
    )}
    style={{ backgroundColor: color }}
  >
    {disabled && (
      <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span className="w-full h-0.5 bg-slate-500 rotate-45" />
      </span>
    )}
  </button>
);

export const SizePill = ({
  label,
  selected = false,
  disabled = false,
  onClick,
  className = "",
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    aria-pressed={selected}
    className={cn(
      "relative px-3 py-1.5 min-h-[34px] rounded-[var(--radius-sm)] border text-xs font-semibold transition-colors cursor-pointer",
      selected
        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]"
        : "border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-primary)] hover:border-[var(--border-strong)]",
      disabled && "opacity-45 cursor-not-allowed line-through text-[var(--text-muted)]",
      className
    )}
  >
    {label}
  </button>
);
