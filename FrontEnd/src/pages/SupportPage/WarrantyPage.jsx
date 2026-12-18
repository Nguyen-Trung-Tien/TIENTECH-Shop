import { Shield as FiShield, CheckCircle2 as FiCheckCircle, Award as FiAward, Wrench as FiTool, RotateCcw as FiRotateCcw, HelpCircle as FiHelpCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import EditorialPolicyLayout from "./EditorialPolicyLayout";

const WarrantyPage = () => {
  const { t } = useTranslation("common");
  const toc = [
    { id: "cam-ket", label: t("support.warranty.tocCommitment") },
    { id: "dieu-khoan", label: t("support.warranty.tocTerms") },
    { id: "quy-trinh", label: t("support.warranty.tocProcess") },
    { id: "lien-he", label: t("support.warranty.tocContact") },
  ];

  const policies = [
    {
      icon: <FiAward className="size-5 text-amber-500" aria-hidden="true" />,
      title: t("support.warranty.policies.0.title"),
      desc: t("support.warranty.policies.0.desc"),
    },
    {
      icon: <FiTool className="size-5 text-blue-500" aria-hidden="true" />,
      title: t("support.warranty.policies.1.title"),
      desc: t("support.warranty.policies.1.desc"),
    },
    {
      icon: <FiRotateCcw className="size-5 text-emerald-500" aria-hidden="true" />,
      title: t("support.warranty.policies.2.title"),
      desc: t("support.warranty.policies.2.desc"),
    },
    {
      icon: <FiShield className="size-5 text-primary" aria-hidden="true" />,
      title: t("support.warranty.policies.3.title"),
      desc: t("support.warranty.policies.3.desc"),
    },
  ];

  const steps = [
    {
      step: "01",
      title: t("support.warranty.steps.0.title"),
      desc: t("support.warranty.steps.0.desc"),
    },
    {
      step: "02",
      title: t("support.warranty.steps.1.title"),
      desc: t("support.warranty.steps.1.desc"),
    },
    {
      step: "03",
      title: t("support.warranty.steps.2.title"),
      desc: t("support.warranty.steps.2.desc"),
    },
    {
      step: "04",
      title: t("support.warranty.steps.3.title"),
      desc: t("support.warranty.steps.3.desc"),
    },
  ];

  const rawStandardScope = t("support.warranty.standardScopeItems", { returnObjects: true });
  const standardScopeItems = Array.isArray(rawStandardScope) ? rawStandardScope : [];
  const rawPaidSupport = t("support.warranty.paidSupportItems", { returnObjects: true });
  const paidSupportItems = Array.isArray(rawPaidSupport) ? rawPaidSupport : [];

  return (
    <EditorialPolicyLayout
      badge={t("support.warranty.badge")}
      title={t("support.warranty.title")}
      subtitle={t("support.warranty.subtitle")}
      toc={toc}
    >
      {/* Core Policy Grid */}
      <section id="cam-ket" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {policies.map((p, idx) => (
          <div
            key={idx}
            className="p-4 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-2"
          >
            <div className="size-9 rounded-md bg-[var(--surface-2)] flex items-center justify-center">
              {p.icon}
            </div>
            <h3 className="font-bold text-[var(--text-primary)] text-sm sm:text-base">
              {p.title}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {p.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Detailed Terms Section */}
      <section id="dieu-khoan" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiShield className="size-4 text-emerald-600" aria-hidden="true" /> {t("support.warranty.termsTitle")}
        </h2>

        <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
          <div className="p-3.5 rounded-md bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/40">
            <h4 className="font-bold text-emerald-900 dark:text-emerald-300 mb-1.5 flex items-center gap-1.5 text-sm">
              <FiCheckCircle className="size-4 text-emerald-600" aria-hidden="true" /> {t("support.warranty.standardScopeTitle")}
            </h4>
            <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              {standardScopeItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="p-3.5 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)]">
            <h4 className="font-bold text-[var(--text-primary)] mb-1.5 text-sm">
              {t("support.warranty.paidSupportTitle")}
            </h4>
            <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[var(--text-secondary)]">
              {paidSupportItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Warranty Process Timeline */}
      <section id="quy-trinh" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiTool className="size-4 text-primary" aria-hidden="true" /> {t("support.warranty.processTitle")}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {steps.map((st, idx) => (
            <div key={idx} className="flex items-start gap-3 p-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)]">
              <span className="size-8 rounded-md bg-primary/10 text-primary dark:text-blue-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 tabular-nums">
                {st.step}
              </span>
              <div className="min-w-0">
                <h4 className="font-bold text-[var(--text-primary)] text-sm">
                  {st.title}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  {st.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Contact */}
      <section id="lien-he" className="scroll-mt-24 text-center p-5 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-3">
        <FiHelpCircle className="size-6 text-primary mx-auto" aria-hidden="true" />
        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">{t("support.warranty.ctaTitle")}</h3>
        <p className="text-[var(--text-secondary)] text-sm max-w-md mx-auto">
          {t("support.warranty.ctaDesc")}
        </p>
        <div className="flex flex-wrap justify-center gap-2.5">
          <Link
            to="/warranty-lookup"
            className="inline-flex items-center justify-center h-9 px-4 bg-primary hover:bg-primary-hover text-white font-semibold text-xs rounded-md transition-colors"
          >
            {t("support.warranty.lookupBtn")}
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center h-9 px-4 bg-[var(--surface-0)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-2)] font-semibold text-xs rounded-md transition-colors"
          >
            {t("support.warranty.requestBtn")}
          </Link>
        </div>
      </section>
    </EditorialPolicyLayout>
  );
};

export default WarrantyPage;
