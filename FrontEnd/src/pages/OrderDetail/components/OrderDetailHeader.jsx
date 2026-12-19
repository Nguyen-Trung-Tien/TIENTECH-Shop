import { ArrowLeft as FiArrowLeft, Copy, Check } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge } from "../../../components/ui";
import { orderStatusMap, paymentStatusMap } from "../../../utils/constants";
import { formatDate } from "../../../utils/format";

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
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="space-y-4 mb-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-[#111c33] border border-slate-200/80 dark:border-slate-700/70 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer print:hidden"
      >
        <FiArrowLeft className="size-4" />
        <span>{t("orderDetail.backTo", { target: backText })}</span>
      </button>

      <div className="bg-white dark:bg-[#111c33] rounded-2xl border border-slate-200/80 dark:border-slate-700/70 shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t("orderDetail.orderDetailTitle")}
            </h1>
            <button
              type="button"
              onClick={handleCopyCode}
              title={copied ? "Đã sao chép" : "Sao chép mã đơn"}
              aria-label={`Copy ${orderCode}`}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/80 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 text-sm font-bold font-mono tabular-nums hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-colors cursor-pointer break-all"
            >
              <span>#{orderCode}</span>
              {copied ? (
                <Check className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Copy className="size-3.5 opacity-70 shrink-0" />
              )}
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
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
