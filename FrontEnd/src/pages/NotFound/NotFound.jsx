import React from "react";
import { Home, ArrowLeft, Search, Compass, ShoppingBag } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { m as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const NotFound = () => {
  const navigate = useNavigate();
  const { t } = useTranslation("common");

  return (
    <div className="min-h-dvh flex-1 flex items-center justify-center bg-surface-50 dark:bg-dark-bg p-6 py-12 relative overflow-hidden transition-colors duration-300">
      {/* Background Decorative Blur Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-[460px] h-[460px] bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-[140px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[420px] h-[420px] bg-indigo-500/10 dark:bg-indigo-600/15 rounded-full blur-[130px]" />
      </div>

      <div className="text-center relative z-10 max-w-2xl w-full">
        {/* BIG 404 TEXT WITH GRADIENT */}
        <Motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="relative inline-block select-none"
        >
          <div className="mx-auto mb-3 size-16 rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-center text-primary dark:text-primary-light">
            <Compass className="size-8" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="text-[7rem] sm:text-[10rem] md:text-[12rem] font-black leading-none text-transparent bg-clip-text bg-gradient-to-b from-blue-600 via-indigo-600 to-slate-300 dark:to-slate-800 tracking-tighter tabular-nums">
            404
          </h1>
          <div className="mt-2 inline-flex items-center gap-2 px-4 py-1.5 bg-blue-600/10 dark:bg-blue-500/20 border border-blue-500/30 backdrop-blur-md rounded-full text-blue-700 dark:text-blue-300 font-bold text-xs uppercase tracking-widest">
            <Search className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>{t("notFound.badge")}</span>
          </div>
        </Motion.div>

        {/* MESSAGES */}
        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.35 }}
          className="mt-4 space-y-2.5"
        >
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {t("notFound.title")}
          </h2>
          <p className="text-slate-600 dark:text-slate-300 font-medium text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            {t("notFound.description")}
          </p>
        </Motion.div>

        {/* ACTION BUTTONS */}
        <Motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.35 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl shadow-md shadow-primary/20 transition-all active:scale-[0.98] uppercase tracking-wider text-xs"
          >
            <Home className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("notFound.goHome")}</span>
          </Link>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-800 dark:text-slate-100 font-bold rounded-xl transition-all hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] uppercase tracking-wider text-xs"
          >
            <ShoppingBag className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("notFound.browseProducts")}</span>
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

export default NotFound;
