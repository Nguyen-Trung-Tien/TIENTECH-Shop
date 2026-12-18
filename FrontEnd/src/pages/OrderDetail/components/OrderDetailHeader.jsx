import { ArrowLeft as FiArrowLeft } from "lucide-react";
import React from "react";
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
  return (
    <>
      {/* Navigation */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-surface-400 dark:text-dark-text-secondary hover:text-primary transition-colors mb-8 font-bold text-[13px] uppercase tracking-widest print:hidden"
      >
        <FiArrowLeft size={18} /> {t("orderDetail.backTo", { target: backText })}
      </button>

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-10 min-w-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-surface-900 dark:text-white uppercase tracking-tight">
              {t("orderDetail.orderDetailTitle")}
            </h1>
            <span className="px-4 py-1.5 bg-primary text-white text-sm font-black rounded-xl shadow-lg shadow-primary/20 break-all">
              #{orderCode}
            </span>
          </div>
          <p className="text-surface-500 dark:text-dark-text-secondary font-medium">
            {t("orderDetail.orderDateLabel", { date: formatDate(createdAt) })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge
            map={orderStatusMap}
            status={status}
            loading={submitting}
          />
          <StatusBadge map={paymentStatusMap} status={paymentStatus} />
        </div>
      </div>
    </>
  );
};

export default OrderDetailHeader;
