import {
  ArrowLeft as FiArrowLeft,
  Shield as FiShield,
  Lock,
  Activity,
  Sun,
  Moon,
} from "lucide-react";
import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion, AnimatePresence } from "framer-motion";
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
   * VARIANT: STOREFRONT — Minimalist Editorial Split-Screen (Linear / Vercel)
   * ========================================================================= */
  if (isStorefrontSplit) {
    const isRegisterTab = activeAuthTab === "register";
    const slideDir = isRegisterTab ? 1 : -1;

    return (
      <div className="min-h-dvh lg:h-dvh lg:overflow-hidden w-full bg-white dark:bg-[#070b14] text-slate-900 dark:text-slate-100 grid grid-cols-1 lg:grid-cols-12 overflow-x-clip">
        {/* Left Editorial Visual Panel (Desktop) */}
        <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden flex-col justify-between p-8 xl:p-11 border-r border-slate-200/80 dark:border-slate-800/80 bg-[#f7f9fc] dark:bg-[#050811]">
          {/* Swiss Technical Coordinate Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.045)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(148,163,184,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.055)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_90%_80%_at_35%_40%,#000_45%,transparent_100%)]"
          />

          {/* Indigo–Electric Blue Ambient Mesh (Smooth drift on tab switch) */}
          <Motion.div
            aria-hidden="true"
            animate={{
              x: isRegisterTab ? 48 : 0,
              y: isRegisterTab ? 24 : 0,
              scale: isRegisterTab ? 1.08 : 1,
            }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute -top-32 -left-28 size-[520px] rounded-full bg-indigo-500/12 dark:bg-indigo-500/18 blur-3xl"
          />
          <Motion.div
            aria-hidden="true"
            animate={{
              x: isRegisterTab ? -40 : 0,
              y: isRegisterTab ? -28 : 0,
              scale: isRegisterTab ? 1.06 : 1,
            }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-[-120px] right-[-60px] size-[480px] rounded-full bg-blue-500/12 dark:bg-blue-500/16 blur-3xl"
          />

          {/* Lightweight Abstract Tech SVG (Parallax reacts to Login / Register switch) */}
          <Motion.svg
            aria-hidden="true"
            viewBox="0 0 800 800"
            fill="none"
            animate={{
              x: isRegisterTab ? -22 : 0,
              y: isRegisterTab ? 14 : 0,
              rotate: isRegisterTab ? 6 : 0,
            }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 h-full w-full opacity-75 dark:opacity-55 will-change-transform"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="authArcGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#2563eb" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="authBeamGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0" />
                <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Concentric precision rings */}
            <circle cx="560" cy="260" r="140" stroke="url(#authArcGrad)" strokeWidth="1" />
            <circle cx="560" cy="260" r="240" stroke="url(#authArcGrad)" strokeWidth="1" strokeDasharray="4 8" />
            <circle cx="560" cy="260" r="350" stroke="url(#authArcGrad)" strokeWidth="1" />

            {/* Diagonal signal vectors */}
            <path d="M-40 520 L280 200 L560 200 L840 40" stroke="url(#authBeamGrad)" strokeWidth="1.25" />
            <path d="M40 660 L340 360 L660 360 L860 160" stroke="url(#authBeamGrad)" strokeWidth="1" opacity="0.65" />

            {/* Coordinate nodes */}
            <g className="motion-safe:animate-pulse">
              <circle cx="560" cy="260" r="4" fill="#4f46e5" fillOpacity="0.85" />
              <circle cx="560" cy="260" r="12" stroke="#4f46e5" strokeOpacity="0.3" strokeWidth="1" />
              <circle cx="280" cy="200" r="3" fill="#2563eb" fillOpacity="0.7" />
              <circle cx="340" cy="360" r="3" fill="#6366f1" fillOpacity="0.7" />
            </g>

            {/* Fine tick crosshair */}
            <line x1="560" y1="220" x2="560" y2="300" stroke="#4f46e5" strokeOpacity="0.2" strokeWidth="1" />
            <line x1="520" y1="260" x2="600" y2="260" stroke="#4f46e5" strokeOpacity="0.2" strokeWidth="1" />
          </Motion.svg>

          {/* Top Bar: Brand + Minimal Live Indicator */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <Logo size="lg" />
            <span className="inline-flex items-center gap-2 text-[11px] font-mono font-medium tracking-wider uppercase text-slate-500 dark:text-slate-400">
              <span className="size-1.5 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
              <span>{t("auth:showcase.storefrontMetric1Value")} · 2FA</span>
            </span>
          </div>

          {/* Center-Bottom Editorial Typography + Hairline Metric Strip */}
          <div className="relative z-10 max-w-xl space-y-6 my-auto py-4">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-blue-400">
                <span className="h-px w-6 bg-indigo-600/60 dark:bg-blue-400/60" aria-hidden="true" />
                <span>{t("auth:showcase.storefrontEyebrow")}</span>
              </p>

              <h2 className="text-3xl xl:text-[42px] font-bold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.08]">
                {t("auth:showcase.storefrontTitle")}
              </h2>

              <p className="text-sm xl:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-md">
                {t("auth:showcase.storefrontDesc")}
              </p>
            </div>

            {/* Minimal Hairline Metric Strip (No Boxy Cards) */}
            <div className="grid grid-cols-3 gap-6 pt-5 border-t border-slate-200/90 dark:border-slate-800/90">
              <div className="min-w-0 space-y-1">
                <p className="text-lg xl:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {t("auth:showcase.storefrontMetric1Value")}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("auth:showcase.storefrontMetric1Label")}
                </p>
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-lg xl:text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {t("auth:showcase.storefrontMetric2Value")}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("auth:showcase.storefrontMetric2Label")}
                </p>
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-lg xl:text-xl font-bold font-mono tabular-nums text-indigo-600 dark:text-blue-400">
                  AI
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  {t("auth:showcase.storefrontF1Title")}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Hairline Metadata */}
          <div className="relative z-10 flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400 dark:text-slate-500 pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
            <span>TIENTECH-SHOP</span>
            <span>TLS 1.3 · 2FA READY</span>
          </div>
        </aside>

        {/* Right Flat Authentication Surface */}
        <main className="lg:col-span-6 xl:col-span-5 lg:h-dvh lg:overflow-y-auto flex flex-col justify-between px-5 py-4 sm:px-8 sm:py-5 xl:px-10 bg-white dark:bg-[#070b14] min-w-0">
          {/* Top Utility Bar */}
          <div className="w-full max-w-[420px] mx-auto flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate(backTo)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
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
                className="size-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                {theme === "light" ? (
                  <Moon className="size-4" aria-hidden="true" />
                ) : (
                  <Sun className="size-4 text-amber-400" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Flat Form Container (No Heavy Card Box) */}
          <div className="w-full max-w-[420px] mx-auto my-auto py-3 sm:py-4 min-w-0">
            <div className="lg:hidden mb-4">
              <Logo size="md" />
            </div>

            {/* Underline Sliding Tab Switcher */}
            {activeAuthTab && (
              <div
                role="tablist"
                aria-label="Auth mode"
                className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-800 mb-4 sm:mb-5"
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
                      className={`relative pb-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? "text-slate-900 dark:text-white"
                          : "text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {isActive && (
                        <Motion.span
                          layoutId="storefrontAuthUnderline"
                          transition={{ type: "spring", stiffness: 500, damping: 38, mass: 0.8 }}
                          className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-indigo-600 dark:bg-blue-400 shadow-[0_1px_10px_rgba(79,70,229,0.5)] dark:shadow-[0_1px_10px_rgba(96,165,250,0.55)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Animated Header & Form Body (Directional slide + fade + blur) */}
            <div className="overflow-x-clip">
              <AnimatePresence mode="wait" initial={false}>
                <Motion.div
                  key={activeAuthTab || "auth-body"}
                  initial={{ opacity: 0, x: slideDir * 22, filter: "blur(4px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: slideDir * -18, filter: "blur(3px)" }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="min-w-0 will-change-transform"
                >
                  {/* Header Copy */}
                  <div className="space-y-1 mb-4">
                    {badge && (
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] font-mono text-indigo-600 dark:text-blue-400">
                        <FiShield className="size-3" aria-hidden="true" />
                        <span>{badge}</span>
                      </span>
                    )}
                    <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-slate-900 dark:text-white">
                      {title}
                    </h1>
                    {subtitle && (
                      <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 leading-snug">
                        {subtitle}
                      </p>
                    )}
                  </div>

                  {children}
                </Motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Minimal Footer (Mobile only so desktop takes 0 extra height) */}
          <div className="w-full max-w-[420px] mx-auto pt-3 flex items-center justify-between text-[11px] font-mono text-slate-400 dark:text-slate-500 lg:hidden">
            <span>TIENTECH-SHOP</span>
            <span>TLS 1.3 · 2FA</span>
          </div>
          <div className="hidden lg:block h-1 shrink-0" aria-hidden="true" />
        </main>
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
