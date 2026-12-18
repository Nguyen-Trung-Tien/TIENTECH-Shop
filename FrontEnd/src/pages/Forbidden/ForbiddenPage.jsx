import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, Home, ArrowLeft, ShoppingBag } from "lucide-react";
import { m as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const ForbiddenPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation("common");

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
            <ShieldAlert className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <span className="px-2.5 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 font-mono font-bold text-xs uppercase tracking-wider tabular-nums">
            403 · {t("forbidden.badge")}
          </span>
        </Motion.div>

        <div className="mt-4 space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            {t("forbidden.title")}
          </h1>
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
            {t("forbidden.description")}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 h-9 px-4 bg-primary hover:bg-primary-hover text-white font-semibold rounded-md transition-colors text-xs"
          >
            <Home className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("forbidden.goHome")}</span>
          </Link>

          <Link
            to="/products"
            className="inline-flex items-center justify-center gap-2 h-9 px-4 bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold rounded-md transition-colors hover:bg-[var(--surface-2)] text-xs"
          >
            <ShoppingBag className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("forbidden.browseProducts")}</span>
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] font-semibold text-xs cursor-pointer transition-colors rounded-md"
          >
            <ArrowLeft className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{t("actions.back")}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ForbiddenPage;
