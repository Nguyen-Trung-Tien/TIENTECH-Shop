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
    <div className="min-h-dvh flex-1 flex items-center justify-center bg-surface-50 dark:bg-dark-bg p-6 py-12 relative overflow-hidden transition-colors duration-300">
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-[420px] h-[420px] bg-rose-500/10 dark:bg-rose-600/15 rounded-full blur-[140px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[380px] h-[380px] bg-indigo-500/10 dark:bg-indigo-600/15 rounded-full blur-[130px]" />
      </div>

      <div className="text-center relative z-10 max-w-xl w-full rounded-3xl bg-white/80 dark:bg-dark-surface/80 backdrop-blur-md border border-slate-200/80 dark:border-dark-border p-8 sm:p-10 shadow-xl">
        <Motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="inline-flex flex-col items-center gap-4"
        >
          <div className="size-20 rounded-3xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-sm">
            <ServerCrash className="size-10" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <span className="px-3.5 py-1 rounded-full bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/25 text-rose-700 dark:text-rose-300 font-bold text-xs uppercase tracking-widest tabular-nums">
            500 · {t("serverError.badge")}
          </span>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.35 }}
          className="mt-5 space-y-2.5"
        >
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {t("serverError.title")}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            {t("serverError.description")}
          </p>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl shadow-md shadow-primary/20 transition-all active:scale-[0.98] text-xs uppercase tracking-wider cursor-pointer"
          >
            <RefreshCw className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("serverError.retry")}</span>
          </button>

          {typeof onGoHome === "function" ? (
            <button
              type="button"
              onClick={handleGoHome}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 bg-white/80 dark:bg-dark-surface/80 backdrop-blur-md border border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-bold rounded-xl transition-all text-xs uppercase tracking-wider cursor-pointer"
            >
              <Home className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("serverError.goHome")}</span>
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 bg-white/80 dark:bg-dark-surface/80 backdrop-blur-md border border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-bold rounded-xl transition-all text-xs uppercase tracking-wider"
            >
              <Home className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("serverError.goHome")}</span>
            </Link>
          )}

          {typeof onGoHome !== "function" && (
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold rounded-xl transition-colors text-xs uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>{t("actions.back")}</span>
            </button>
          )}
        </Motion.div>
      </div>
    </div>
  );
};

export default ServerErrorPage;
