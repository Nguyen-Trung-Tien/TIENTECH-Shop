import { useTranslation } from "react-i18next";
import React from "react";
import { SlidersHorizontal, Database, Zap, Activity } from "lucide-react";
import AdminMetricStrip from "../../../components/AdminMetricStrip";

const SystemSettingsStats = ({ settingsCount, healthData, isMaintenanceMode }) => {
  const { t } = useTranslation("admin");

  const items = [
    {
      id: "configs",
      label: t("settings.totalConfigs"),
      value: t("settings.paramsCount", { count: settingsCount }),
      icon: <SlidersHorizontal className="size-3.5" />,
      tone: "accent",
    },
    {
      id: "db",
      label: t("settings.dbLatency"),
      value: `${healthData?.database?.latencyMs ?? 0} ms`,
      icon: <Database className="size-3.5" />,
      tone: "emerald",
    },
    {
      id: "redis",
      label: "Redis Cache",
      value: healthData?.redis?.connected ? "Connected" : "Direct DB",
      icon: <Zap className="size-3.5" />,
      tone: healthData?.redis?.connected ? "emerald" : "amber",
    },
    {
      id: "status",
      label: t("settings.storeStatus"),
      value: isMaintenanceMode ? t("settings.maintenanceOn") : t("settings.maintenanceOff"),
      icon: <Activity className="size-3.5" />,
      tone: isMaintenanceMode ? "rose" : "emerald",
    },
  ];

  return <AdminMetricStrip items={items} />;
};

export default SystemSettingsStats;
