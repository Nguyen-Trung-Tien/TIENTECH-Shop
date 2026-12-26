import { ArrowLeft as FiArrowLeft, Copy, Check } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "../../../components/ui";
import { orderStatusMap, paymentStatusMap } from "../../../utils/constants";
import { formatDate } from "../../../utils/format";
import { showSuccessToast } from "../../../utils/toastHelper";

const OrderDetailHeader = ({
  orderCode,
  createdAt,
  status,
  paymentStatus,
  submitting,
  onBack,
  backText,
}) => {
  const { t } = useTranslation("orders");
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    if (!orderCode || !navigator?.clipboard?.writeText) return;
    navigator.clipboard.writeText(String(orderCode)).then(() => {
      setCopied(true);
      showSuccessToast(t("orderDetail.copiedCodeToast", { code: orderCode }));
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="space-y-4 mb-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold text-[var(--text-secondary)] bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer print:hidden"
      >
        <FiArrowLeft className="size-4" aria-hidden="true" />
        <span>{t("orderDetail.backTo", { target: backText })}</span>
      </button>

      <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
              {t("orderDetail.orderDetailTitle")}
            </h1>
            <button
              type="button"
              onClick={handleCopyCode}
              title={copied ? t("orderDetail.copiedLabel") : t("orderDetail.copyCodeLabel")}
              aria-label={`Copy ${orderCode}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent-primary-subtle)] border border-blue-500/25 text-[var(--accent-primary)] text-sm font-bold font-mono tabular-nums hover:opacity-85 transition-opacity cursor-pointer break-all"
            >
              <span>#{orderCode}</span>
              {copied ? (
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5 opacity-75 shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="text-xs sm:text-sm font-mono text-[var(--text-muted)] tabular-nums">
            {t("orderDetail.orderDateLabel", { date: formatDate(createdAt) })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <StatusBadge
            map={orderStatusMap}
            status={status}
            loading={submitting}
          />
          <StatusBadge map={paymentStatusMap} status={paymentStatus} />
        </div>
      </div>
    </div>
  );
};

export default OrderDetailHeader;
