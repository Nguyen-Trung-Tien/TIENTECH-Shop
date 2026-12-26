import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Share2, Link2, Check, X } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { SNAPPY_TRANSITION } from "../../styles/motion";

export const SharePopover = ({
  url,
  title = "",
  label,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const resolvedLabel = label || t("app.shareLabel");
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = url || (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`;

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={resolvedLabel}
        className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
      >
        <Share2 className="size-3.5" aria-hidden="true" />
        <span>{resolvedLabel}</span>
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={SNAPPY_TRANSITION}
            className="absolute right-0 mt-2 w-60 z-50 rounded-xl bg-[var(--surface-1)] dark:bg-slate-900 border border-[var(--border-subtle)] shadow-xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">{t("app.shareTitle")}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("actions.close")}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="w-full flex items-center justify-center gap-2 h-8 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="size-3.5" aria-hidden="true" />
                  <span>{t("app.shareCopied")}</span>
                </>
              ) : (
                <>
                  <Link2 className="size-3.5" aria-hidden="true" />
                  <span>{t("app.shareCopy")}</span>
                </>
              )}
            </button>
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border-subtle)]">
              <a
                href={facebookHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 flex items-center justify-center rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
              >
                Facebook
              </a>
              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 flex items-center justify-center rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-2)] transition-colors"
              >
                Telegram
              </a>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SharePopover;
