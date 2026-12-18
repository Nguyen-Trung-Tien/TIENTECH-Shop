import { useTranslation } from "react-i18next";
import React from "react";
import { TrendingUp, Clock, CornerDownLeft, PieChart } from "lucide-react";
import { StatCard } from "../../../../components/ui";

const PaymentSummaryCards = ({ summary }) => {
  const { t } = useTranslation("admin");
  if (!summary) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 print:hidden">
      <StatCard
        label={t("payments.sumRevenue")}
        value={`${Number(summary.totalRevenue || 0).toLocaleString("vi-VN")} ₫`}
        icon={TrendingUp}
        tone="success"
      />
      <StatCard
        label={t("payments.sumPending")}
        value={`${Number(summary.pendingAmount || 0).toLocaleString("vi-VN")} ₫`}
        icon={Clock}
        tone="warning"
      />
      <StatCard
        label={t("payments.sumRefunded")}
        value={`${Number(summary.refundedAmount || 0).toLocaleString("vi-VN")} ₫`}
        icon={CornerDownLeft}
        tone="danger"
      />
      <StatCard
        label={t("payments.sumOnlineCod")}
        value={`${summary.onlineCount || 0} / ${summary.codCount || 0}`}
        icon={PieChart}
        tone="primary"
      />
    </div>
  );
};

export default PaymentSummaryCards;
