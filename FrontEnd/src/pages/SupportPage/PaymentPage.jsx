import { CreditCard as FiCreditCard, Shield as FiShield, Check as FiCheck, Lock as FiLock, Zap as FiZap, DollarSign as FiDollarSign } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import EditorialPolicyLayout from "./EditorialPolicyLayout";

const PaymentPage = () => {
  const { t } = useTranslation("common");
  const toc = [
    { id: "phuong-thuc", label: t("support.payment.tocMethods") },
    { id: "bao-mat", label: t("support.payment.tocSecurity") },
  ];

  const paymentMethods = [
    {
      name: t("support.payment.methods.cod.name"),
      desc: t("support.payment.methods.cod.desc"),
      badge: t("support.payment.methods.cod.badge"),
      icon: <FiDollarSign className="size-5 text-emerald-500" aria-hidden="true" />,
    },
    {
      name: t("support.payment.methods.qr.name"),
      desc: t("support.payment.methods.qr.desc"),
      badge: t("support.payment.methods.qr.badge"),
      icon: <FiZap className="size-5 text-amber-500" aria-hidden="true" />,
    },
    {
      name: t("support.payment.methods.vnpay.name"),
      desc: t("support.payment.methods.vnpay.desc"),
      badge: t("support.payment.methods.vnpay.badge"),
      icon: <FiCreditCard className="size-5 text-blue-500" aria-hidden="true" />,
    },
    {
      name: t("support.payment.methods.paypal.name"),
      desc: t("support.payment.methods.paypal.desc"),
      badge: t("support.payment.methods.paypal.badge"),
      icon: <FiLock className="size-5 text-primary" aria-hidden="true" />,
    },
  ];

  const rawSecurityItems = t("support.payment.securityItems", { returnObjects: true });
  const securityItems = Array.isArray(rawSecurityItems) ? rawSecurityItems : [];

  return (
    <EditorialPolicyLayout
      badge={t("support.payment.badge")}
      title={t("support.payment.title")}
      subtitle={t("support.payment.subtitle")}
      toc={toc}
    >
      {/* Payment Methods Grid */}
      <section id="phuong-thuc" className="scroll-mt-24 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        {paymentMethods.map((method, idx) => (
          <div
            key={idx}
            className="p-4 rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="size-9 rounded-md bg-[var(--surface-2)] flex items-center justify-center shrink-0">
                {method.icon}
              </div>
              <span className="px-2.5 py-0.5 bg-primary/10 text-primary dark:text-blue-400 font-semibold text-[11px] uppercase tracking-wider rounded-md border border-primary/20">
                {method.badge}
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              {method.name}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {method.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Security Commitment Box */}
      <section id="bao-mat" className="scroll-mt-24 bg-[var(--surface-1)] p-4 sm:p-5 rounded-lg border border-[var(--border-subtle)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiShield className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {t("support.payment.securityTitle")}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {t("support.payment.securitySubtitle")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {securityItems.map((item, idx) => (
            <div key={idx} className="p-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)]">
              <h4 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm mb-1 flex items-center gap-1.5">
                <FiCheck className="size-3.5 text-emerald-500 shrink-0" aria-hidden="true" /> {item.title}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </EditorialPolicyLayout>
  );
};

export default PaymentPage;
