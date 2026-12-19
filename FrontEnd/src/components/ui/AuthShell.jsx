import {
  ArrowLeft as FiArrowLeft,
  Shield as FiShield,
  Cpu,
  ShieldCheck,
  Zap,
  Lock,
  Activity,
  Terminal,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import Logo from "./Logo";
import LanguageSwitcher from "../shared/LanguageSwitcher";
import { useOptionalTheme } from "../../context/useTheme";

/**
 * Precision Tech AuthShell:
 * - variant="storefront": Bento Showcase + Glassmorphic Tech Canvas + Login/Register quick-switch tabs
 * - variant="admin": Command-Center Console (RBAC Matrix, Fail-Closed Guard, Audit Telemetry)
 * - variant="compact": Centered single-column card for OTP / Email Verification
 */
const AuthShell = ({
  badge,
  title,
  subtitle,
  maxWidth = "max-w-[440px]",
  backTo = "/",
  backLabel,
  variant = "compact",
  activeAuthTab,
  children,
}) => {
  const { t } = useTranslation(["common", "auth"]);
  const navigate = useNavigate();
  const { theme, toggleTheme } = useOptionalTheme();
  const resolvedBackLabel = backLabel ?? t("common:ui.authShell.backHome");
  const isSplit = variant === "storefront" || variant === "admin";
  const isAdmin = variant === "admin";

  return (
    <div
      className={`relative min-h-dvh [.flex-1>&]:min-h-0 flex-1 w-full flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 overflow-y-auto overflow-x-clip ${
        isAdmin
          ? "bg-[#060913] text-slate-100"
          : "bg-[var(--surface-0)] text-[var(--text-primary)]"
      }`}
    >
      {/* Swiss Technical Grid + Ambient Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25"
        style={{
          backgroundImage: isAdmin
            ? "linear-gradient(to right, rgba(16,185,129,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.08) 1px, transparent 1px)"
            : "linear-gradient(to right, rgba(100,116,139,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.07) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[620px] max-w-[92vw] h-72 rounded-full blur-3xl ${
          isAdmin
            ? "bg-emerald-500/15"
            : "bg-blue-500/12 dark:bg-blue-500/15"
        }`}
      />

      {/* Top-Right Utility Toolbar (Language + Theme) */}
      <div className="relative z-20 w-full max-w-5xl flex items-center justify-end gap-2 mb-3 sm:mb-4">
        <LanguageSwitcher compact />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={t("common:theme.toggle")}
          title={theme === "light" ? t("common:theme.dark") : t("common:theme.light")}
          className={`size-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
            isAdmin
              ? "bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
              : "bg-[var(--surface-1)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {theme === "light" ? (
            <Moon className="size-4" aria-hidden="true" />
          ) : (
            <Sun className="size-4 text-amber-400" aria-hidden="true" />
          )}
        </button>
      </div>

      {isSplit ? (
        <Motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl border overflow-hidden shadow-2xl ${
            isAdmin
              ? "bg-slate-900/95 border-slate-800 shadow-black/60"
              : "bg-[var(--surface-1)] border-[var(--border-subtle)] shadow-slate-900/10 dark:shadow-black/50"
          }`}
        >
          {/* Left Bento Showcase / Command-Center Panel (Desktop) */}
          <div
            className={`hidden lg:flex lg:col-span-6 flex-col justify-between p-7 xl:p-9 border-r relative overflow-hidden ${
              isAdmin
                ? "bg-gradient-to-br from-[#060a14] via-[#0b1220] to-emerald-950/40 border-slate-800 text-white"
                : "bg-gradient-to-br from-slate-950 via-[#0f172a] to-blue-950 border-[var(--border-subtle)] text-white"
            }`}
          >
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -bottom-20 -right-20 size-72 rounded-full blur-3xl ${
                isAdmin ? "bg-emerald-500/15" : "bg-blue-500/20"
              }`}
            />

            {isAdmin ? (
              /* Admin Command-Center Bento */
              <div className="relative z-10 flex flex-col justify-between h-full gap-5">
                <div className="flex items-center justify-between gap-3">
                  <Logo size="lg" variant="light" />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-widest bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {t("auth:showcase.adminStatusPill")}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-emerald-400">
                    {t("auth:showcase.adminEyebrow")}
                  </p>
                  <h2 className="text-2xl xl:text-[26px] font-extrabold tracking-tight leading-snug text-white">
                    {t("auth:showcase.adminTitle")}
                  </h2>
                  <p className="text-xs xl:text-sm text-slate-300 leading-relaxed">
                    {t("auth:showcase.adminDesc")}
                  </p>
                </div>

                {/* Admin Bento Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 p-4 rounded-xl bg-white/[0.04] border border-emerald-500/20 backdrop-blur-xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                        <Lock className="size-4 text-emerald-400" aria-hidden="true" />
                        {t("auth:showcase.adminF1Title")}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                        {t("auth:showcase.adminMatrixBadge")}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300/90 leading-relaxed">
                      {t("auth:showcase.adminF1Desc")}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-mono font-extrabold tabular-nums text-emerald-400">
                        {t("auth:showcase.adminGuardValue")}
                      </span>
                      <FiShield className="size-4 text-emerald-400/80" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      {t("auth:showcase.adminGuardLabel")}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {t("auth:showcase.adminF3Desc")}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-mono font-extrabold tabular-nums text-cyan-400">
                        {t("auth:showcase.adminAuditValue")}
                      </span>
                      <Terminal className="size-4 text-cyan-400/80" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      {t("auth:showcase.adminAuditLabel")}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {t("auth:showcase.adminF2Desc")}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* Storefront Bento Showcase */
              <div className="relative z-10 flex flex-col justify-between h-full gap-5">
                <div className="flex items-center justify-between gap-3">
                  <Logo size="lg" variant="light" />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-widest bg-blue-500/15 text-sky-300 border border-blue-400/30">
                    <Sparkles className="size-3" aria-hidden="true" />
                    AI • TECH
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-sky-400">
                    {t("auth:showcase.storefrontEyebrow")}
                  </p>
                  <h2 className="text-2xl xl:text-[26px] font-extrabold tracking-tight leading-snug text-white">
                    {t("auth:showcase.storefrontTitle")}
                  </h2>
                  <p className="text-xs xl:text-sm text-slate-300 leading-relaxed">
                    {t("auth:showcase.storefrontDesc")}
                  </p>
                </div>

                {/* Storefront Bento Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-white/[0.05] border border-white/10 backdrop-blur-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-mono font-extrabold tabular-nums text-sky-400">
                        {t("auth:showcase.storefrontMetric1Value")}
                      </span>
                      <ShieldCheck className="size-4 text-sky-400" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      {t("auth:showcase.storefrontMetric1Label")}
                    </p>
                    <p className="text-[11px] text-slate-300/85 leading-snug">
                      {t("auth:showcase.storefrontF2Desc")}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white/[0.05] border border-white/10 backdrop-blur-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-mono font-extrabold tabular-nums text-lime-400">
                        {t("auth:showcase.storefrontMetric2Value")}
                      </span>
                      <Zap className="size-4 text-lime-400" aria-hidden="true" />
                    </div>
                    <p className="text-xs font-bold text-white">
                      {t("auth:showcase.storefrontMetric2Label")}
                    </p>
                    <p className="text-[11px] text-slate-300/85 leading-snug">
                      {t("auth:showcase.storefrontF3Desc")}
                    </p>
                  </div>

                  <div className="col-span-2 p-4 rounded-xl bg-gradient-to-r from-blue-500/15 to-indigo-500/10 border border-blue-400/25 flex items-start gap-3">
                    <div className="size-9 rounded-lg bg-blue-500/20 text-sky-300 border border-blue-400/30 flex items-center justify-center shrink-0">
                      <Cpu className="size-4.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                        {t("auth:showcase.storefrontF1Title")}
                        <Activity className="size-3.5 text-sky-400" aria-hidden="true" />
                      </h3>
                      <p className="text-[11px] text-slate-300/90 mt-0.5 leading-relaxed">
                        {t("auth:showcase.storefrontF1Desc")}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Form Panel */}
          <div
            className={`lg:col-span-6 p-5 sm:p-8 xl:p-9 flex flex-col justify-center min-w-0 ${
              isAdmin
                ? "bg-white dark:bg-dark-surface text-slate-900 dark:text-white"
                : "bg-[var(--surface-1)]"
            }`}
          >
            <div className="w-full max-w-[420px] mx-auto">
              {/* Quick-Switch Login / Register Tabs (Storefront) */}
              {!isAdmin && activeAuthTab && (
                <div
                  role="tablist"
                  aria-label="Auth mode"
                  className="grid grid-cols-2 gap-1 p-1 mb-5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeAuthTab === "login"}
                    onClick={() => activeAuthTab !== "login" && navigate("/login")}
                    className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      activeAuthTab === "login"
                        ? "bg-[var(--surface-1)] text-primary dark:text-primary-light shadow-xs border border-[var(--border-subtle)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {t("auth:showcase.tabLogin")}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeAuthTab === "register"}
                    onClick={() => activeAuthTab !== "register" && navigate("/register")}
                    className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      activeAuthTab === "register"
                        ? "bg-[var(--surface-1)] text-primary dark:text-primary-light shadow-xs border border-[var(--border-subtle)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {t("auth:showcase.tabRegister")}
                  </button>
                </div>
              )}

              <div className="flex flex-col items-center lg:items-start text-center lg:text-left mb-5">
                <div className="lg:hidden mb-4">
                  <Logo size="lg" />
                </div>
                {badge && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider mb-3 border ${
                      isAdmin
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25"
                        : "bg-primary/10 text-primary dark:text-primary-light border-primary/20"
                    }`}
                  >
                    <FiShield className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{badge}</span>
                  </div>
                )}
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-1 text-[var(--text-secondary)] text-xs sm:text-sm leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>

              {children}

              <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] text-center lg:text-left">
                <button
                  type="button"
                  onClick={() => navigate(backTo)}
                  className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-primary dark:hover:text-primary-light font-semibold transition-colors cursor-pointer"
                >
                  <FiArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>{resolvedBackLabel}</span>
                </button>
              </div>
            </div>
          </div>
        </Motion.div>
      ) : (
        <Motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className={`relative z-10 w-full ${maxWidth} bg-[var(--surface-1)] rounded-2xl border border-[var(--border-subtle)] shadow-lg p-6 sm:p-8`}
        >
          <div className="flex flex-col items-center text-center mb-6">
            <Logo size="lg" className="mb-4" />
            {badge && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 text-primary dark:text-primary-light rounded-lg text-[11px] font-bold uppercase tracking-wider mb-3">
                <FiShield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{badge}</span>
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-[var(--text-secondary)] text-xs sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>

          {children}

          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] text-center">
            <button
              type="button"
              onClick={() => navigate(backTo)}
              className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-primary dark:hover:text-primary-light font-semibold transition-colors cursor-pointer"
            >
              <FiArrowLeft className="size-3.5" aria-hidden="true" />
              <span>{resolvedBackLabel}</span>
            </button>
          </div>
        </Motion.div>
      )}
    </div>
  );
};

export default AuthShell;
