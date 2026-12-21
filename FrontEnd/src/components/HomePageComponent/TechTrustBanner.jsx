import React from "react";
import { useTranslation } from "react-i18next";
import { Shield, Truck, RefreshCw, Headphones } from "lucide-react";

const TechTrustBanner = () => {
  const { t } = useTranslation("catalog");

  const trustPillars = [
    {
      icon: Shield,
      badge: t("trustBanner.p1Badge"),
      title: t("trustBanner.p1Title"),
      desc: t("trustBanner.p1Desc"),
    },
    {
      icon: RefreshCw,
      badge: t("trustBanner.p2Badge"),
      title: t("trustBanner.p2Title"),
      desc: t("trustBanner.p2Desc"),
    },
    {
      icon: Truck,
      badge: t("trustBanner.p3Badge"),
      title: t("trustBanner.p3Title"),
      desc: t("trustBanner.p3Desc"),
    },
    {
      icon: Headphones,
      badge: t("trustBanner.p4Badge"),
      title: t("trustBanner.p4Title"),
      desc: t("trustBanner.p4Desc"),
    },
  ];

  return (
    <section className="py-6 sm:py-8 bg-[var(--surface-0)] transition-colors duration-200">
      <div className="container-custom">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] tracking-tight">
            {t("trustBanner.titlePrefix")}{" "}
            <span className="text-[var(--accent-primary)]">TIENTECH</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {t("trustBanner.subtitle")}
          </p>
        </div>

        {/* Crisp 4-Pillar Swiss Grid Strip */}
        <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[var(--border-subtle)] overflow-hidden">
          {trustPillars.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="size-8 rounded-lg bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {item.badge}
                  </span>
                </div>

                <div className="min-w-0 space-y-1">
                  <h3 className="text-sm font-bold text-[var(--text-primary)] tracking-tight break-words">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TechTrustBanner;
