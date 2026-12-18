import { Shield as FiShield, Truck as FiTruck, RefreshCw as FiRefreshCw, Headphones as FiHeadphones, Lock as FiLock, CheckCircle2 as FiCheckCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";

const TechTrustBanner = () => {
  const { t } = useTranslation("catalog");

  const trustPillars = [
    {
      icon: <FiShield className="size-4 text-cyan-500" aria-hidden="true" />,
      badge: t("trustBanner.p1Badge"),
      title: t("trustBanner.p1Title"),
      desc: t("trustBanner.p1Desc"),
      borderHover: "hover:border-cyan-500/50",
    },
    {
      icon: <FiRefreshCw className="size-4 text-indigo-500" aria-hidden="true" />,
      badge: t("trustBanner.p2Badge"),
      title: t("trustBanner.p2Title"),
      desc: t("trustBanner.p2Desc"),
      borderHover: "hover:border-indigo-500/50",
    },
    {
      icon: <FiTruck className="size-4 text-emerald-500" aria-hidden="true" />,
      badge: t("trustBanner.p3Badge"),
      title: t("trustBanner.p3Title"),
      desc: t("trustBanner.p3Desc"),
      borderHover: "hover:border-emerald-500/50",
    },
    {
      icon: <FiHeadphones className="size-4 text-violet-500" aria-hidden="true" />,
      badge: t("trustBanner.p4Badge"),
      title: t("trustBanner.p4Title"),
      desc: t("trustBanner.p4Desc"),
      borderHover: "hover:border-violet-500/50",
    },
  ];

  return (
    <section className="py-6 sm:py-8 relative overflow-hidden bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200">
      <div className="container-custom relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-5">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
            {t("trustBanner.titlePrefix")}{" "}
            <span className="text-primary dark:text-blue-400">
              TIENTECH
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
            {t("trustBanner.subtitle")}
          </p>
        </div>

        {/* 4 Trust Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {trustPillars.map((item, idx) => (
            <Motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.04 }}
              className="min-w-0"
            >
              <div
                className={`relative p-4 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] transition-colors duration-200 flex flex-col justify-between h-full group ${item.borderHover}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="size-9 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight mb-2 flex items-center gap-1.5">
                    <FiCheckCircle className="size-4 text-emerald-500 shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
                    {item.desc}
                  </p>
                </div>
              </div>
            </Motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TechTrustBanner;
