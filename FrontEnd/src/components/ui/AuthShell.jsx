import { ArrowLeft as FiArrowLeft, Shield as FiShield } from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import Logo from "./Logo";

/**
 * Minimal centered AuthShell with 1px border, supporting Light & Dark mode.
 */
const AuthShell = ({
  badge,
  title,
  subtitle,
  maxWidth = "max-w-[440px]",
  backTo = "/",
  backLabel,
  children,
}) => {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const resolvedBackLabel = backLabel ?? t("ui.authShell.backHome");

  return (
    <div className="min-h-dvh [.flex-1>&]:min-h-0 flex-1 w-full bg-surface-50 dark:bg-dark-bg flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <Motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className={`w-full ${maxWidth} bg-white dark:bg-dark-surface rounded-2xl border border-surface-200 dark:border-dark-border p-6 sm:p-8`}
      >
        <div className="flex flex-col items-center text-center mb-6">
          <Logo size="lg" className="mb-4" />
          {badge && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary dark:text-primary-light rounded-lg text-[11px] font-bold uppercase tracking-wider mb-3">
              <FiShield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{badge}</span>
            </div>
          )}
          <h1 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-white tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-surface-500 dark:text-dark-text-secondary text-xs sm:text-sm">
              {subtitle}
            </p>
          )}
        </div>

        {children}

        <div className="mt-6 pt-5 border-t border-surface-200 dark:border-dark-border text-center">
          <button
            type="button"
            onClick={() => navigate(backTo)}
            className="inline-flex items-center gap-2 text-xs text-surface-500 dark:text-dark-text-secondary hover:text-primary dark:hover:text-primary-light font-semibold transition-colors cursor-pointer"
          >
            <FiArrowLeft className="size-3.5" aria-hidden="true" />
            <span>{resolvedBackLabel}</span>
          </button>
        </div>
      </Motion.div>
    </div>
  );
};

export default AuthShell;
