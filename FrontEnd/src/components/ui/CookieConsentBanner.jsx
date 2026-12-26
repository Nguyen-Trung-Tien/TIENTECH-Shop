import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShieldCheck, X } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { SNAPPY_TRANSITION } from "../../styles/motion";

const STORAGE_KEY = "tientech_cookie_consent_v1";

const readStoredConsent = () => {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : "accepted";
  } catch {
    return "accepted";
  }
};

export const CookieConsentBanner = () => {
  const { t } = useTranslation("common");
  const [choice, setChoice] = useState(readStoredConsent);

  const handleChoice = (value) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    setChoice(value);
  };

  return (
    <AnimatePresence>
      {!choice && (
        <m.div
          role="dialog"
          aria-live="polite"
          aria-label={t("app.cookieAria")}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={SNAPPY_TRANSITION}
          className="fixed z-40 left-4 right-4 sm:right-auto sm:max-w-sm bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] shadow-lg p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="size-4 text-primary shrink-0" aria-hidden="true" />
              <span>{t("app.cookieTitle")}</span>
            </div>
            <button
              type="button"
              onClick={() => handleChoice("essential")}
              aria-label={t("app.cookieDismiss")}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {t("app.cookieDesc")}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleChoice("accepted")}
              className="flex-1 h-8 px-3 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {t("app.cookieAcceptAll")}
            </button>
            <button
              type="button"
              onClick={() => handleChoice("essential")}
              className="h-8 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] hover:bg-[var(--surface-2)] text-[var(--text-primary)] text-xs font-medium transition-colors cursor-pointer"
            >
              {t("app.cookieEssentialOnly")}
            </button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default CookieConsentBanner;
