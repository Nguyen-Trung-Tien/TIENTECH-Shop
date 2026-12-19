import { useTranslation } from "react-i18next";
import React from "react";
import { Users, UserCheck, AlertCircle, UserX, Shield } from "lucide-react";
import AdminMetricStrip from "../../../components/AdminMetricStrip";

const UserMetricsCards = ({ metrics, loadingMetrics, totalItems }) => {
  const { t } = useTranslation("admin");
  const items = [
    {
      id: "total",
      label: t("usersUi.metricTotal"),
      value: loadingMetrics ? "..." : metrics?.totalUsers ?? totalItems,
      icon: <Users className="size-3.5" />,
      tone: "accent",
    },
    {
      id: "active",
      label: t("usersUi.metricActive"),
      value: loadingMetrics ? "..." : metrics?.activeUsers ?? 0,
      icon: <UserCheck className="size-3.5" />,
      tone: "emerald",
    },
    {
      id: "pending",
      label: t("usersUi.metricPending"),
      value: loadingMetrics ? "..." : metrics?.pendingUsers ?? 0,
      icon: <AlertCircle className="size-3.5" />,
      tone: "amber",
    },
    {
      id: "suspended",
      label: t("usersUi.metricSuspended"),
      value: loadingMetrics ? "..." : metrics?.suspendedUsers ?? 0,
      icon: <UserX className="size-3.5" />,
      tone: "rose",
    },
    {
      id: "admin",
      label: t("usersUi.metricAdmin"),
      value: loadingMetrics ? "..." : metrics?.adminUsers ?? 0,
      icon: <Shield className="size-3.5" />,
      tone: "accent",
    },
  ];

  return <AdminMetricStrip items={items} loading={loadingMetrics} />;
};

export default UserMetricsCards;
