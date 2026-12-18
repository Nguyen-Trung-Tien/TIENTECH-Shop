import { Truck as FiTruck, Clock as FiClock, Box as FiBox, RefreshCcw as FiRefreshCcw, CheckCircle2 as FiCheckCircle, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import EditorialPolicyLayout from "./EditorialPolicyLayout";

const ShippingPage = () => {
  const { t } = useTranslation("common");
  const toc = [
    { id: "bang-phi", label: t("support.shipping.tocRates") },
    { id: "doi-tra", label: t("support.shipping.tocReturn") },
    { id: "dong-kiem", label: t("support.shipping.tocInspection") },
  ];

  const rawRates = t("support.shipping.rates", { returnObjects: true });
  const shippingRates = Array.isArray(rawRates) ? rawRates : [];
  const rawReturnRules = t("support.shipping.returnRules", { returnObjects: true });
  const returnRules = Array.isArray(rawReturnRules) ? rawReturnRules : [];

  return (
    <EditorialPolicyLayout
      badge={t("support.shipping.badge")}
      title={t("support.shipping.title")}
      subtitle={t("support.shipping.subtitle")}
      toc={toc}
    >
      {/* Shipping Rates Table */}
      <section id="bang-phi" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)]">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <FiTruck className="size-4 text-amber-600" aria-hidden="true" /> {t("support.shipping.ratesTitle")}
        </h2>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 px-3">{t("support.shipping.colArea")}</th>
                <th className="py-2.5 px-3">{t("support.shipping.colTime")}</th>
                <th className="py-2.5 px-3">{t("support.shipping.colFee")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-xs sm:text-sm font-medium">
              {shippingRates.map((r, i) => (
                <tr key={i} className="hover:bg-[var(--surface-2)]/50">
                  <td className="py-3 px-3 font-semibold text-[var(--text-primary)]">
                    <span className="inline-flex items-center gap-2">
                      <FiBox className="size-4 text-amber-500 shrink-0" aria-hidden="true" /> {r.area}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[var(--text-secondary)] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <FiClock className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" /> {r.time}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {r.fee}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 7-Day Return Policy Section */}
      <section id="doi-tra" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiRefreshCcw className="size-4 text-amber-600" aria-hidden="true" /> {t("support.shipping.returnTitle")}
        </h2>

        <div className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {returnRules.map((rule, idx) => (
            <div key={idx} className="flex items-start gap-2.5 p-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)]">
              <FiCheckCircle className="size-4 text-emerald-600 mt-0.5 shrink-0" aria-hidden="true" />
              <p>{rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Inspection Rule */}
      <section id="dong-kiem" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <FiAlertCircle className="size-4 text-rose-600" aria-hidden="true" /> {t("support.shipping.inspectionTitle")}
        </h2>

        <div className="space-y-3 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          <p>
            {t("support.shipping.inspectionBody")}
          </p>
          <p className="p-3.5 rounded-md bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/40 font-medium text-rose-900 dark:text-rose-300">
            {t("support.shipping.inspectionNote")}
          </p>
        </div>
      </section>
    </EditorialPolicyLayout>
  );
};

export default ShippingPage;
