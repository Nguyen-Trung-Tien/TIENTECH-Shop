import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Clock, Flame, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog as RadixDialog, VisuallyHidden } from "radix-ui";
import { ProgressBar, PriceDisplay } from "../ui/DataDisplay";
import { Button } from "../ui/Button";
import { cn } from "../../utils/cn";

/**
 * Tabular-nums Flash Sale countdown + optional sold progress bar.
 */
export const FlashSaleCountdown = ({
  endTime,
  soldCount,
  totalStock,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const [remaining, setRemaining] = useState(() => {
    if (!endTime) return { h: 0, m: 0, s: 0 };
    const diff = Math.max(0, new Date(endTime).getTime() - Date.now());
    return {
      h: Math.floor(diff / 3600000),
      m: Math.floor((diff % 3600000) / 60000),
      s: Math.floor((diff % 60000) / 1000),
    };
  });

  useEffect(() => {
    if (!endTime) return undefined;
    const id = setInterval(() => {
      const diff = Math.max(0, new Date(endTime).getTime() - Date.now());
      setRemaining({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    }, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  const pad = (n) => String(n).padStart(2, "0");

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="inline-flex items-center gap-2 font-mono text-xs font-bold tabular-nums">
        <Clock className="size-3.5 text-[var(--semantic-danger)] shrink-0" aria-hidden="true" />
        <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
          {pad(remaining.h)}
        </span>
        <span className="text-[var(--text-muted)]">:</span>
        <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
          {pad(remaining.m)}
        </span>
        <span className="text-[var(--text-muted)]">:</span>
        <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
          {pad(remaining.s)}
        </span>
      </div>
      {totalStock > 0 && (
        <div className="space-y-1">
          <ProgressBar
            value={soldCount || 0}
            max={totalStock}
            className="h-1.5"
            barClassName="bg-[var(--semantic-danger)]"
          />
          <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
            <Flame className="size-3 text-[var(--semantic-danger)]" aria-hidden="true" />
            <span>{t("widgets.soldCount", { sold: soldCount || 0, total: totalStock })}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Safe-area sticky mobile checkout / buy bar.
 */
export const StickyMobileCheckoutBar = ({
  price,
  originalPrice,
  ctaLabel,
  onCtaClick,
  disabled = false,
  loading = false,
  className = "",
}) => {
  const { t } = useTranslation("common");
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 lg:hidden border-t border-[var(--border-subtle)] bg-[var(--surface-1)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3",
        className
      )}
    >
      <div className="min-w-0">
        <PriceDisplay price={price} originalPrice={originalPrice} size="sm" />
      </div>
      <Button
        variant="primary"
        size="md"
        onClick={onCtaClick}
        disabled={disabled}
        loading={loading}
        className="shrink-0"
      >
        {ctaLabel || t("widgets.checkout")}
      </Button>
    </div>
  );
};

/**
 * Radix Dialog-backed ImageLightbox for product & review galleries.
 */
export const ImageLightbox = ({
  images = [],
  activeIndex = 0,
  open = false,
  onOpenChange,
  onIndexChange,
}) => {
  const { t } = useTranslation("common");
  if (!images.length) return null;
  const current = images[activeIndex] || images[0];

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/90" />
        <RadixDialog.Content className="fixed inset-0 z-[1101] flex items-center justify-center p-4 outline-none">
          <VisuallyHidden.Root>
            <RadixDialog.Title>{t("widgets.lightboxTitle")}</RadixDialog.Title>
          </VisuallyHidden.Root>
          <RadixDialog.Close asChild>
            <button
              type="button"
              aria-label={t("widgets.lightboxClose")}
              className="absolute top-4 right-4 size-10 rounded-[var(--radius-md)] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </RadixDialog.Close>

          {images.length > 1 && (
            <button
              type="button"
              aria-label={t("widgets.lightboxPrev")}
              onClick={() => onIndexChange?.((activeIndex - 1 + images.length) % images.length)}
              className="absolute left-3 sm:left-6 size-10 rounded-[var(--radius-md)] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
          )}

          <img
            src={current}
            alt={`Preview ${activeIndex + 1}`}
            className="max-h-[85dvh] max-w-[90vw] object-contain rounded-[var(--radius-md)]"
          />

          {images.length > 1 && (
            <button
              type="button"
              aria-label={t("widgets.lightboxNext")}
              onClick={() => onIndexChange?.((activeIndex + 1) % images.length)}
              className="absolute right-3 sm:right-6 size-10 rounded-[var(--radius-md)] bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          )}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
};
