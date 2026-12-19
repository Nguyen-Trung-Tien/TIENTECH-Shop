import { useTranslation } from "react-i18next";
import React from "react";
import { TrendingUp, Clock, CornerDownLeft, PieChart } from "lucide-react";
import AdminMetricStrip from "../../../components/AdminMetricStrip";

const PaymentSummaryCards = ({ summary }) => {
  const { t } = useTranslation("admin");
  if (!summary) return null;

  const items = [
    {
      id: "revenue",
      label: t("payments.sumRevenue"),
      value: `${Number(summary.totalRevenue || 0).toLocaleString("vi-VN")} ₫`,
      icon: <TrendingUp className="size-3.5" />,
      tone: "emerald",
    },
    {
      id: "pending",
      label: t("payments.sumPending"),
      value: `${Number(summary.pendingAmount || 0).toLocaleString("vi-VN")} ₫`,
      icon: <Clock className="size-3.5" />,
      tone: "amber",
    },
    {
      id: "refunded",
      label: t("payments.sumRefunded"),
      value: `${Number(summary.refundedAmount || 0).toLocaleString("vi-VN")} ₫`,
      icon: <CornerDownLeft className="size-3.5" />,
      tone: "rose",
    },
    {
      id: "online-cod",
      label: t("payments.sumOnlineCod"),
      value: `${summary.onlineCount || 0} / ${summary.codCount || 0}`,
      icon: <PieChart className="size-3.5" />,
      tone: "accent",
    },
  ];

  return <AdminMetricStrip items={items} className="print:hidden" />;
};

export default PaymentSummaryCards;
