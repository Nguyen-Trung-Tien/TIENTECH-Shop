import React from "react";
import { useTranslation } from "react-i18next";
import { statusMap as defaultStatusMap } from "../../utils/StatusMap";

const VARIANT_STYLES = {
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  info: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
  primary: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
  secondary: "bg-slate-50 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400",
};

const DOT_STYLES = {
  success: "bg-emerald-500",
  danger: "bg-rose-500",
  warning: "bg-amber-500",
  info: "bg-indigo-500",
  primary: "bg-indigo-500",
  secondary: "bg-slate-400",
};

/**
 * Common Status Badge component for Order and Payment statuses.
 */
export const StatusBadge = ({ map = defaultStatusMap, status, className = "", loading = false }) => {
  const { t } = useTranslation("common");
  const safeMap = map || defaultStatusMap || {};
  const current =
    status && safeMap[status]
      ? safeMap[status]
      : { label: status || "N/A", variant: "secondary" };

  const variantStyle = VARIANT_STYLES[current.variant] || VARIANT_STYLES.secondary;
  const dotStyle = DOT_STYLES[current.variant] || DOT_STYLES.secondary;

  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all duration-300 border border-current/15 ${variantStyle} ${className} ${loading ? "opacity-70" : ""}`}
    >
      {loading ? (
        <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        <span
          className={`w-1.5 h-1.5 rounded-full ${dotStyle} animate-pulse shadow-[0_0_8px_rgba(0,0,0,0.1)]`}
        />
      )}
      {loading ? t("ui.statusBadge.updating") : current.labelKey ? t(current.labelKey) : current.label}
    </span>
  );
};

export default StatusBadge;
