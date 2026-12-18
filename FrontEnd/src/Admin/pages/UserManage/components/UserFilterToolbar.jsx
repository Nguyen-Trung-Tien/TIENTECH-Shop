import { useTranslation } from "react-i18next";
import React from "react";
import { Filter, Shield, RotateCcw, Activity } from "lucide-react";

const UserFilterToolbar = ({
  statusFilter,
  roleFilter,
  onStatusChange,
  onRoleChange,
  onResetFilters,
  onOpenGlobalAudit,
}) => {
  const { t } = useTranslation("admin");
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-dark-card px-3 py-1.5 rounded-lg border border-slate-200 dark:border-dark-border">
        <Filter className="text-slate-400 size-3 shrink-0" />
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer dark:[color-scheme:dark] [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-dark-surface dark:[&>option]:text-slate-100"
          aria-label={t("usersUi.filterStatusAria")}
        >
          <option value="all">{t("usersUi.allStatuses")}</option>
          <option value="active">{t("usersUi.statusActive")}</option>
          <option value="pending">{t("usersUi.statusPending")}</option>
          <option value="suspended">{t("usersUi.statusSuspended")}</option>
        </select>
      </div>

      <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-dark-card px-3 py-1.5 rounded-lg border border-slate-200 dark:border-dark-border">
        <Shield className="text-slate-400 size-3 shrink-0" />
        <select
          value={roleFilter}
          onChange={(e) => onRoleChange(e.target.value)}
          className="bg-transparent text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer dark:[color-scheme:dark] [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-dark-surface dark:[&>option]:text-slate-100"
          aria-label={t("usersUi.filterRoleAria")}
        >
          <option value="all">{t("usersUi.allRoles")}</option>
          <option value="customer">{t("usersUi.roleCustomer")}</option>
          <option value="admin">{t("usersUi.roleAdmin")}</option>
        </select>
      </div>

      {(statusFilter !== "all" || roleFilter !== "all") && (
        <button
          type="button"
          onClick={onResetFilters}
          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          title={t("usersUi.resetFiltersTitle")}
        >
          <RotateCcw className="size-3" />
          <span>{t("usersUi.reset")}</span>
        </button>
      )}

      <button
        type="button"
        onClick={onOpenGlobalAudit}
        className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border hover:border-primary rounded-lg transition-all cursor-pointer shadow-xs"
        title={t("usersUi.auditLogsTitle")}
      >
        <Activity className="size-3.5 text-primary" />
        <span className="hidden md:inline">{t("usersUi.auditLogsBtn")}</span>
      </button>
    </div>
  );
};

export default UserFilterToolbar;
