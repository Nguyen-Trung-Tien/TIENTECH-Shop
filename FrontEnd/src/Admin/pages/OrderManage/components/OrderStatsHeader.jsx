import { useTranslation } from "react-i18next";
import React from "react";
import { ShoppingBag, Clock, Truck, CheckCircle2 } from "lucide-react";
import AdminMetricStrip from "../../../components/AdminMetricStrip";

const OrderStatsHeader = ({ summaryStats }) => {
  const { t } = useTranslation("admin");
  const unit = t("ordersUi.orderUnit");

  const items = [
    {
      id: "total",
      label: t("ordersUi.statTotalPages"),
      value: `${summaryStats.total} ${unit}`,
      icon: <ShoppingBag className="size-3.5" aria-hidden="true" />,
      tone: "accent",
    },
    {
      id: "pending",
      label: t("ordersUi.statPending"),
      value: `${summaryStats.pending} ${unit}`,
      icon: <Clock className="size-3.5" aria-hidden="true" />,
      tone: "amber",
    },
    {
      id: "shipping",
      label: t("ordersUi.statProcessing"),
      value: `${summaryStats.shipping} ${unit}`,
      icon: <Truck className="size-3.5" aria-hidden="true" />,
      tone: "accent",
    },
    {
      id: "completed",
      label: t("ordersUi.statDelivered"),
      value: `${summaryStats.completed} ${unit}`,
      icon: <CheckCircle2 className="size-3.5" aria-hidden="true" />,
      tone: "emerald",
    },
  ];

  return <AdminMetricStrip items={items} />;
};

export default OrderStatsHeader;
