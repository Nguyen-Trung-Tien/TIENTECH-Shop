import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import {
  ArrowUpRight,
  Code2,
  Gamepad2,
  Clapperboard,
  Headphones,
} from "lucide-react";
import Tilt3DCard from "../ui/Tilt3DCard";
import { SNAPPY_TRANSITION } from "../../styles/motion";

const NEEDS = [
  {
    id: "dev",
    index: "01",
    to: "/products?q=laptop",
    icon: Code2,
    tagKey: "home.shopByNeed.devTag",
    titleKey: "home.shopByNeed.devTitle",
    descKey: "home.shopByNeed.devDesc",
    accentClass: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
  },
  {
    id: "gaming",
    index: "02",
    to: "/products?q=gaming",
    icon: Gamepad2,
    tagKey: "home.shopByNeed.gamingTag",
    titleKey: "home.shopByNeed.gamingTitle",
    descKey: "home.shopByNeed.gamingDesc",
    accentClass: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
  },
  {
    id: "creator",
    index: "03",
    to: "/products?q=macbook",
    icon: Clapperboard,
    tagKey: "home.shopByNeed.creatorTag",
    titleKey: "home.shopByNeed.creatorTitle",
    descKey: "home.shopByNeed.creatorDesc",
    accentClass: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
  {
    id: "audio",
    index: "04",
    to: "/products?q=tai+nghe",
    icon: Headphones,
    tagKey: "home.shopByNeed.audioTag",
    titleKey: "home.shopByNeed.audioTitle",
    descKey: "home.shopByNeed.audioDesc",
    accentClass: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
];

const ShopByNeedSection = () => {
  const { t } = useTranslation("catalog");

  return (
    <section
      aria-label={t("home.shopByNeed.title")}
      className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200"
    >
      <div className="container-custom">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div className="min-w-0">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              {t("home.shopByNeed.eyebrow")}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {t("home.shopByNeed.title")}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md">
            {t("home.shopByNeed.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {NEEDS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ ...SNAPPY_TRANSITION, delay: idx * 0.04 }}
                className="min-w-0"
              >
                <Tilt3DCard maxTilt={4.5} glareOpacity={0.11} className="rounded-xl">
                  <Link
                    to={item.to}
                    className="group h-full rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors duration-200"
                  >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`size-9 rounded-lg border flex items-center justify-center shrink-0 ${item.accentClass}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[var(--text-muted)]">
                      {item.index}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <span className="inline-block text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      {t(item.tagKey)}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors break-words">
                      {t(item.titleKey)}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {t(item.descKey)}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    <span>{t("home.shopByNeed.exploreCta")}</span>
                    <ArrowUpRight
                      className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
                </Tilt3DCard>
              </Motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ShopByNeedSection;
