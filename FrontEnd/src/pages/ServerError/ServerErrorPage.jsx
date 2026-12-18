import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ServerCrash, RefreshCw, Home, ArrowLeft } from "lucide-react";
import { m as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const ServerErrorPage = ({ onRetry, onGoHome }) => {
  const navigate = useNavigate();
  const { t } = useTranslation("common");

  const handleRetry = () => {
    if (typeof onRetry === "function") {
      onRetry();
      return;
    }
    window.location.reload();
  };

  const handleGoHome = () => {
    if (typeof onGoHome === "function") {
      onGoHome();
      return;
    }
    navigate("/");
  };

  return (
    <div className="min-h-dvh flex-1 flex items-center justify-center bg-[var(--surface-0)] p-4 sm:p-6 transition-colors duration-200">
      <div className="text-center max-w-md w-full rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6">
        <Motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex flex-col items-center gap-3"
        >
          <div className="size-12 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <ServerCrash className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <span className="px-2.5 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 font-mono font-bold text-xs uppercase tracking-wider tabular-nums">
            500 · {t("serverError.badge")}
          </span>
        </Motion.div>

        <div className="mt-4 space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t("serverError.title")}
          </h1>
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
            {t("serverError.description")}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center gap-2 h-9 px-4 bg-primary hover:bg-primary-hover text-white font-semibold rounded-md transition-colors text-xs cursor-pointer"
          >
            <RefreshCw className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("serverError.retry")}</span>
          </button>

          {typeof onGoHome === "function" ? (
            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex items-center justify-center gap-2 h-9 px-4 bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-2)] font-semibold rounded-md transition-colors text-xs cursor-pointer"
            >
              <Home className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("serverError.goHome")}</span>
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 h-9 px-4 bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-2)] font-semibold rounded-md transition-colors text-xs"
            >
              <Home className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("serverError.goHome")}</span>
            </Link>
          )}

          {typeof onGoHome !== "function" && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] font-semibold rounded-md transition-colors text-xs cursor-pointer"
            >
              <ArrowLeft className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("actions.back")}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ServerErrorPage;
