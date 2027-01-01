import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Cpu,
  ArrowLeftRight,
  SlidersHorizontal,
  ShieldCheck,
  Award,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import Tilt3DCard from "../ui/Tilt3DCard";

const EcosystemBentoSection = () => {
  const { t } = useTranslation("catalog");

  const secondaryTools = [
    {
      to: "/compare",
      icon: SlidersHorizontal,
      code: "BENCHMARK 5-AXIS",
      title: t("home.ecosystem.compareTitle"),
      desc: t("home.ecosystem.compareDesc"),
      cta: t("home.gateway.compareSpecs"),
      tone: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
    },
    {
      to: "/warranty-lookup",
      icon: ShieldCheck,
      code: "IMEI / SERIAL",
      title: t("home.ecosystem.warrantyTitle"),
      desc: t("home.ecosystem.warrantyDesc"),
      cta: t("home.bento.warrantyCta"),
      tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      to: "/loyalty",
      icon: Award,
      code: "MEMBER REWARDS",
      title: t("home.ecosystem.loyaltyTitle"),
      desc: t("home.ecosystem.loyaltyDesc"),
      cta: t("home.ecosystem.loyaltyCta"),
      tone: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
  ];

  return (
    <section
      aria-label={t("home.ecosystem.title")}
      className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200"
    >
      <div className="container-custom">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div className="min-w-0">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              {t("home.ecosystem.eyebrow")}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {t("home.ecosystem.title")}
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline shrink-0"
          >
            <span>{t("home.gateway.viewCatalog")}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Asymmetric 12-Col Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
          {/* Primary Tile 1: PC Builder Studio */}
          <div className="lg:col-span-6 min-w-0">
            <Tilt3DCard maxTilt={4} glareOpacity={0.11} className="rounded-xl">
              <Link
                to="/pc-builder"
                className="h-full group rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors duration-200 min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60 text-[var(--accent-primary)] text-[11px] font-mono font-bold uppercase">
                    <Cpu className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>PC BUILDER STUDIO 3D</span>
                  </div>
                  <ArrowUpRight
                    className="size-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight group-hover:text-[var(--accent-primary)] transition-colors break-words">
                    {t("home.ecosystem.pcBuilderTitle")}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t("home.ecosystem.pcBuilderDesc")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    CPU / GPU / PSU / RAM
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                    <span>{t("home.ecosystem.pcBuilderCta")}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Tilt3DCard>
          </div>

          {/* Primary Tile 2: AI Trade-In */}
          <div className="lg:col-span-6 min-w-0">
            <Tilt3DCard maxTilt={4} glareOpacity={0.11} className="rounded-xl">
              <Link
                to="/trade-in"
                className="h-full group rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-emerald-500/60 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors duration-200 min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-mono font-bold uppercase">
                    <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>AI TRADE-IN</span>
                  </div>
                  <ArrowUpRight
                    className="size-4 text-[var(--text-muted)] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1.5 min-w-0">
                  <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors break-words">
                    {t("home.ecosystem.tradeInTitle")}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t("home.ecosystem.tradeInDesc")}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    INSTANT VALUATION / 60S
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <span>{t("home.ecosystem.tradeInCta")}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Tilt3DCard>
          </div>

          {/* Secondary Row: 3 Precision Tool Tiles */}
          {secondaryTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div key={tool.to} className="lg:col-span-4 min-w-0">
                <Tilt3DCard maxTilt={4} glareOpacity={0.1} className="rounded-xl">
                  <Link
                    to={tool.to}
                    className="h-full group rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors duration-200 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`size-9 rounded-lg border flex items-center justify-center shrink-0 ${tool.tone}`}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="text-[10px] font-mono font-semibold text-[var(--text-muted)]">
                        {tool.code}
                      </span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors break-words">
                        {tool.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                        {tool.desc}
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)]">
                      <span>{tool.cta}</span>
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </Link>
                </Tilt3DCard>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default EcosystemBentoSection;
