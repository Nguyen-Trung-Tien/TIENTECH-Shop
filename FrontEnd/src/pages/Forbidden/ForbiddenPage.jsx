import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, Home, ArrowLeft, ShoppingBag } from "lucide-react";
import { m as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const ForbiddenPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation("common");

  return (
    <div className="min-h-dvh flex-1 flex items-center justify-center bg-surface-50 dark:bg-dark-bg p-6 py-12 relative overflow-hidden transition-colors duration-300">
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-[420px] h-[420px] bg-rose-500/10 dark:bg-rose-600/15 rounded-full blur-[140px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[380px] h-[380px] bg-amber-500/10 dark:bg-amber-600/15 rounded-full blur-[130px]" />
      </div>

      <div className="text-center relative z-10 max-w-xl w-full">
        <Motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="inline-flex flex-col items-center gap-4"
        >
          <div className="size-20 rounded-3xl bg-rose-500/10 dark:bg-rose-500/15 border border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-sm">
            <ShieldAlert className="size-10" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <span className="px-3.5 py-1 rounded-full bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/25 text-rose-700 dark:text-rose-300 font-bold text-xs uppercase tracking-widest tabular-nums">
            403 · {t("forbidden.badge")}
          </span>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.35 }}
          className="mt-5 space-y-2.5"
        >
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {t("forbidden.title")}
          </h1>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            {t("forbidden.description")}
          </p>
        </Motion.div>

        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl shadow-md shadow-primary/20 transition-all active:scale-[0.98] text-xs uppercase tracking-wider"
          >
            <Home className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("forbidden.goHome")}</span>
          </Link>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-800 dark:text-slate-100 font-bold rounded-xl transition-all hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] text-xs uppercase tracking-wider"
          >
            <ShoppingBag className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("forbidden.browseProducts")}</span>
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-bold uppercase tracking-wider text-xs cursor-pointer transition-colors rounded-xl"
          >
            <ArrowLeft className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("actions.back")}</span>
          </button>
        </Motion.div>
      </div>
    </div>
  );
};

export default ForbiddenPage;
