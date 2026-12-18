import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Avatar as RadixAvatar, Progress as RadixProgress } from "radix-ui";
import { Check, Copy, Star, X } from "lucide-react";
import { cn } from "../../utils/cn";

const formatVnd = (val) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(val || 0));

export const PriceDisplay = ({
  price,
  originalPrice,
  discountPercent,
  size = "md",
  className = "",
}) => {
  const numPrice = Number(price || 0);
  const numOriginal = Number(originalPrice || 0);
  const hasDiscount = numOriginal > numPrice;
  const pct =
    discountPercent ??
    (hasDiscount && numOriginal > 0 ? Math.round(((numOriginal - numPrice) / numOriginal) * 100) : 0);

  const sizeClass =
    size === "lg" ? "text-xl sm:text-2xl" : size === "sm" ? "text-sm" : "text-base sm:text-lg";

  return (
    <div className={cn("flex flex-wrap items-baseline gap-2 font-mono tabular-nums", className)}>
      <span className={cn("font-bold text-[var(--accent-primary)]", sizeClass)}>
        {formatVnd(numPrice)}
      </span>
      {hasDiscount && (
        <span className="text-xs text-[var(--text-muted)] line-through">
          {formatVnd(numOriginal)}
        </span>
      )}
      {pct > 0 && (
        <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-rose-500/10 text-[var(--semantic-danger)] text-[11px] font-bold">
          -{pct}%
        </span>
      )}
    </div>
  );
};

export const CopyableText = ({ text, label, className = "" }) => {
  const { t } = useTranslation("common");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(String(text));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? t("ui.dataDisplay.copied") : t("ui.dataDisplay.copy")}
      aria-label={label || t("ui.dataDisplay.copyAria", { text })}
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] font-mono text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer",
        className
      )}
    >
      <span className="truncate max-w-[180px]">{text}</span>
      {copied ? (
        <Check className="size-3.5 text-[var(--semantic-success)] shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
      )}
    </button>
  );
};

export const SpecTable = ({ rows = [], className = "" }) => {
  if (!rows.length) return null;
  return (
    <div className={cn("w-full border border-[var(--border-subtle)] rounded-[var(--radius-md)] overflow-hidden divide-y divide-[var(--border-subtle)] bg-[var(--surface-1)]", className)}>
      {rows.map((row, idx) => (
        <div key={row.label || idx} className="grid grid-cols-12 text-xs sm:text-sm">
          <div className="col-span-5 sm:col-span-4 px-3.5 py-2.5 bg-[var(--surface-2)]/70 font-semibold text-[var(--text-secondary)] break-words">
            {row.label}
          </div>
          <div className="col-span-7 sm:col-span-8 px-3.5 py-2.5 font-mono text-[var(--text-primary)] break-words [overflow-wrap:anywhere]">
            {row.value}
          </div>
        </div>
      ))}
    </div>
  );
};

export const RatingStars = ({ rating = 0, count, size = "sm", className = "" }) => {
  const { t } = useTranslation("common");
  const rounded = Math.round(Number(rating || 0));
  const starSize = size === "md" ? "size-4" : "size-3.5";

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <div className="inline-flex items-center gap-0.5" aria-label={t("ui.dataDisplay.ratingAria", { rating })}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={cn(
              starSize,
              i <= rounded ? "fill-amber-400 text-amber-400" : "text-[var(--border-strong)]"
            )}
            aria-hidden="true"
          />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">({count})</span>
      )}
    </div>
  );
};

export const Avatar = ({ src, alt = "", fallback = "U", size = "md", className = "" }) => {
  const sizeClass = size === "sm" ? "size-8 text-xs" : size === "lg" ? "size-12 text-base" : "size-10 text-sm";
  return (
    <RadixAvatar.Root
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--surface-2)]",
        sizeClass,
        className
      )}
    >
      {src && <RadixAvatar.Image src={src} alt={alt} className="aspect-square h-full w-full object-cover" />}
      <RadixAvatar.Fallback className="flex h-full w-full items-center justify-center font-bold text-[var(--text-secondary)]">
        {fallback}
      </RadixAvatar.Fallback>
    </RadixAvatar.Root>
  );
};

export const ProgressBar = ({ value = 0, max = 100, className = "", barClassName = "" }) => {
  const pct = Math.max(0, Math.min(100, (Number(value) / Math.max(1, Number(max))) * 100));
  return (
    <RadixProgress.Root
      value={pct}
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-[var(--surface-3)]", className)}
    >
      <RadixProgress.Indicator
        className={cn("h-full w-full flex-1 bg-[var(--accent-primary)] transition-transform duration-300", barClassName)}
        style={{ transform: `translateX(-${100 - pct}%)` }}
      />
    </RadixProgress.Root>
  );
};

export const FilterChip = ({ label, onRemove, className = "" }) => {
  const { t } = useTranslation("common");
  return (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text-primary)]",
      className
    )}
  >
    <span className="truncate max-w-[180px]">{label}</span>
    {onRemove && (
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("ui.dataDisplay.removeFilterAria", { label })}
        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    )}
  </span>
  );
};
