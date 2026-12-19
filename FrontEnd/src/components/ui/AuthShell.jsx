import {
  ArrowLeft as FiArrowLeft,
  Shield as FiShield,
  Cpu,
  ShieldCheck,
  Zap,
  Lock,
  Activity,
  Sun,
  Moon,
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
 * - variant="storefront": Full-bleed edge-to-edge architectural split-screen (Adaptive Light/Dark, inspired by AdminLogin)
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
  const isStorefrontSplit = variant === "storefront";
  const isAdmin = variant === "admin";

  /* =========================================================================
   * VARIANT: STOREFRONT — Full-Bleed Architectural Split-Screen (Light/Dark)
   * ========================================================================= */
  if (isStorefrontSplit) {
    return (
      <div className="min-h-dvh w-full bg-slate-50 dark:bg-[#060913] text-slate-900 dark:text-slate-100 grid grid-cols-1 lg:grid-cols-12 overflow-x-clip">
        {/* Left Brand Showcase Rail (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden flex-col justify-between p-10 xl:p-14 border-r border-slate-200/80 dark:border-slate-800/80 bg-gradient-to-br from-white via-slate-50 to-blue-50/60 dark:from-[#060913] dark:via-[#080d1a] dark:to-[#0b1326]">
          {/* Adaptive Architectural Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(148,163,184,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.055)_1px,transparent_1px)] bg-[size:36px_36px] [mask-image:radial-gradient(ellipse_85%_85%_at_35%_40%,#000_55%,transparent_100%)]"
          />

          {/* Soft Ambient Glow Orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 size-[460px] rounded-full bg-blue-500/12 dark:bg-blue-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 size-[380px] rounded-full bg-indigo-500/10 dark:bg-indigo-500/12 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/3 size-[260px] rounded-full bg-emerald-500/5 dark:bg-emerald-500/8 blur-3xl"
          />

          {/* Top Brand Identity */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <Logo size="lg" />
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700/70 text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 backdrop-blur-sm">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>{t("auth:showcase.storefrontMetric1Value")} · 2FA</span>
            </span>
          </div>

          {/* Center Editorial Content + 3 Horizontal Feature Cards */}
          <div className="relative z-10 max-w-xl space-y-6 my-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-200/70 dark:border-blue-500/25 text-[11px] font-semibold tracking-wide text-blue-700 dark:text-blue-300">
              <span className="size-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
              <span>{t("auth:showcase.storefrontEyebrow")}</span>
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl xl:text-[40px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
                {t("auth:showcase.storefrontTitle")}
              </h2>
              <p className="text-sm xl:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                {t("auth:showcase.storefrontDesc")}
              </p>
            </div>

            {/* 3 Crisp Horizontal Perk Cards */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl p-4 bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-slate-800/90 backdrop-blur-sm shadow-xs hover:border-blue-300/70 dark:hover:border-blue-500/40 transition-colors space-y-2">
                <div className="size-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {t("auth:showcase.storefrontF2Title")}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {t("auth:showcase.storefrontMetric1Value")} Secure
                </p>
              </div>

              <div className="rounded-xl p-4 bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-slate-800/90 backdrop-blur-sm shadow-xs hover:border-emerald-300/70 dark:hover:border-emerald-500/40 transition-colors space-y-2">
                <div className="size-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Zap className="size-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {t("auth:showcase.storefrontF3Title")}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  {t("auth:showcase.storefrontMetric2Value")} Express
                </p>
              </div>

              <div className="rounded-xl p-4 bg-white/85 dark:bg-slate-900/65 border border-slate-200/80 dark:border-slate-800/90 backdrop-blur-sm shadow-xs hover:border-indigo-300/70 dark:hover:border-indigo-500/40 transition-colors space-y-2">
                <div className="size-8 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Cpu className="size-4" aria-hidden="true" />
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {t("auth:showcase.storefrontF1Title")}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  AI Powered
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Minimal Metadata Bar */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-200/60 dark:border-slate-800/70">
            <span>TIENTECH-SHOP</span>
            <span>TLS 1.3 · 2FA READY</span>
          </div>
        </div>

        {/* Right Authentication Surface */}
        <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-5 sm:p-8 xl:p-10 bg-white/60 dark:bg-[#0b1120] relative">
          {/* Top Utility Strip */}
          <div className="w-full max-w-[420px] mx-auto flex items-center justify-between gap-3 mb-6 lg:mb-0">
            <button
              type="button"
              onClick={() => navigate(backTo)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <FiArrowLeft className="size-3.5" aria-hidden="true" />
              <span>{resolvedBackLabel}</span>
            </button>

            <div className="flex items-center gap-2">
              <LanguageSwitcher compact />
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={t("common:theme.toggle")}
                title={theme === "light" ? t("common:theme.dark") : t("common:theme.light")}
                className="size-9 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {theme === "light" ? (
                  <Moon className="size-4" aria-hidden="true" />
                ) : (
                  <Sun className="size-4 text-amber-400" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Centered Sleek Form Card */}
          <div className="w-full max-w-[420px] mx-auto my-auto py-4">
            <div className="lg:hidden flex justify-center mb-5">
              <Logo size="lg" />
            </div>

            <div className="rounded-2xl bg-white/95 dark:bg-[#0f172a]/90 border border-slate-200/80 dark:border-slate-800/90 shadow-[0_12px_40px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.45)] p-6 sm:p-7 space-y-5 backdrop-blur-sm">
              {/* Animated Segmented Login / Register Switcher */}
              {activeAuthTab && (
                <div
                  role="tablist"
                  aria-label="Auth mode"
                  className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60"
                >
                  {[
                    { id: "login", label: t("auth:showcase.tabLogin"), path: "/login" },
                    { id: "register", label: t("auth:showcase.tabRegister"), path: "/register" },
                  ].map((tab) => {
                    const isActive = activeAuthTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => !isActive && navigate(tab.path)}
                        className={`relative h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? "text-white"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {isActive && (
                          <Motion.span
                            layoutId="storefrontAuthTabPill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-blue-600 shadow-xs shadow-blue-600/25"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Card Header */}
              <div className="space-y-1">
                {badge && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] font-mono text-blue-600 dark:text-blue-400">
                    <FiShield className="size-3" aria-hidden="true" />
                    <span>{badge}</span>
                  </span>
                )}
                <h1 className="text-xl sm:text-[22px] font-bold tracking-tight text-slate-900 dark:text-white">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {subtitle}
                  </p>
                )}
              </div>

              {/* Animated Form Body */}
              <Motion.div
                key={activeAuthTab || "auth-body"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="min-w-0"
              >
                {children}
              </Motion.div>
            </div>
          </div>

          {/* Bottom Spacer / Mobile Metadata */}
          <div className="w-full max-w-[420px] mx-auto pt-4 lg:pt-0 text-center text-[11px] font-mono text-slate-400 dark:text-slate-500 lg:invisible">
            TIENTECH-SHOP · TLS 1.3
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
   * VARIANT: ADMIN & COMPACT (Preserved cleanly)
   * ========================================================================= */
  return (
    <div
      className={`relative min-h-dvh [.flex-1>&]:min-h-0 flex-1 w-full flex flex-col items-center justify-center p-4 sm:p-6 overflow-x-clip ${
        isAdmin
          ? "bg-[#060913] text-slate-100"
          : "bg-[#f5f7fb] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100"
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[680px] max-w-[92vw] h-80 rounded-full blur-3xl ${
          isAdmin ? "bg-emerald-500/15" : "bg-blue-500/10 dark:bg-blue-500/15"
        }`}
      />

      <div className="relative z-20 w-full max-w-5xl flex items-center justify-end gap-2 mb-2 lg:mb-0 lg:fixed lg:top-4 lg:right-5 lg:w-auto">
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

      {isAdmin ? (
        <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 lg:min-h-[600px] rounded-2xl border overflow-hidden shadow-2xl bg-slate-900/95 border-slate-800 shadow-black/60">
          <div className="hidden lg:flex flex-col justify-between p-8 xl:p-10 relative overflow-hidden lg:col-span-6 bg-gradient-to-br from-[#060a14] via-[#0b1220] to-emerald-950/40 border-r border-slate-800 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 size-80 rounded-full blur-3xl bg-emerald-500/15"
            />
            <div className="relative z-10 flex flex-col justify-between h-full gap-5">
              <div className="flex items-center justify-between gap-3">
                <Logo size="lg" variant="light" />
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
                  {t("auth:showcase.adminEyebrow")}
                </p>
                <h2 className="text-2xl xl:text-[26px] font-extrabold tracking-tight leading-snug text-white">
                  {t("auth:showcase.adminTitle")}
                </h2>
                <p className="text-xs xl:text-sm text-slate-300 leading-relaxed">
                  {t("auth:showcase.adminDesc")}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 p-4 rounded-xl bg-white/[0.04] border border-emerald-500/20 backdrop-blur-xs space-y-1.5">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                    <Lock className="size-4 text-emerald-400" aria-hidden="true" />
                    {t("auth:showcase.adminF1Title")}
                  </span>
                  <p className="text-[11px] text-slate-300/90 leading-relaxed">
                    {t("auth:showcase.adminF1Desc")}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-white">
                      {t("auth:showcase.adminGuardLabel")}
                    </p>
                    <FiShield className="size-4 text-emerald-400/80 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {t("auth:showcase.adminF3Desc")}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-white">
                      {t("auth:showcase.adminAuditLabel")}
                    </p>
                    <Activity className="size-4 text-cyan-400/80 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    {t("auth:showcase.adminF2Desc")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-center min-w-0 lg:col-span-6 bg-white dark:bg-dark-surface text-slate-900 dark:text-white">
            <div className="w-full max-w-[420px] mx-auto flex flex-col flex-1 justify-center">
              <div className="flex flex-col items-center lg:items-start text-center lg:text-left mb-4">
                <div className="lg:hidden mb-3">
                  <Logo size="lg" />
                </div>
                {badge && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider mb-2 border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25">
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

              <div className="min-w-0 flex-1 flex flex-col">
                <Motion.div
                  key={activeAuthTab || "auth-body"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.14, ease: "easeOut" }}
                  className="min-w-0"
                >
                  {children}
                </Motion.div>
              </div>

              <div className="mt-auto pt-4 border-t border-[var(--border-subtle)] text-center lg:text-left">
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
        </div>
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
