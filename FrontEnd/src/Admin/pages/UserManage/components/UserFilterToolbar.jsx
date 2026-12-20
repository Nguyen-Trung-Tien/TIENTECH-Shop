import { useTranslation } from "react-i18next";
import React from "react";
import { Filter, Shield, RotateCcw, Activity } from "lucide-react";
import { ROLE_LABELS } from "../../../../utils/rbac";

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
      <div className="flex items-center gap-1.5 bg-[var(--adm-surface-2)] px-2.5 h-8 rounded-md border border-[var(--adm-border)]">
        <Filter className="text-[var(--adm-text-3)] size-3 shrink-0" />
        <select
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
          className="bg-transparent text-xs font-medium text-[var(--adm-text-1)] focus:outline-none cursor-pointer dark:[color-scheme:dark] [&>option]:bg-[var(--adm-surface-1)] [&>option]:text-[var(--adm-text-1)]"
          aria-label={t("usersUi.filterStatusAria")}
        >
          <option value="all">{t("usersUi.allStatuses")}</option>
          <option value="active">{t("usersUi.statusActive")}</option>
          <option value="pending">{t("usersUi.statusPending")}</option>
          <option value="suspended">{t("usersUi.statusSuspended")}</option>
        </select>
      </div>

      <div className="flex items-center gap-1.5 bg-[var(--adm-surface-2)] px-2.5 h-8 rounded-md border border-[var(--adm-border)]">
        <Shield className="text-[var(--adm-text-3)] size-3 shrink-0" />
        <select
          value={roleFilter}
          onChange={(e) => onRoleChange(e.target.value)}
          className="bg-transparent text-xs font-medium text-[var(--adm-text-1)] focus:outline-none cursor-pointer dark:[color-scheme:dark] [&>option]:bg-[var(--adm-surface-1)] [&>option]:text-[var(--adm-text-1)]"
          aria-label={t("usersUi.filterRoleAria")}
        >
          <option value="all">{t("usersUi.allRoles")}</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {(statusFilter !== "all" || roleFilter !== "all") && (
        <button
          type="button"
          onClick={onResetFilters}
          className="flex items-center gap-1 px-2.5 h-8 text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-rose)] transition-colors cursor-pointer"
          title={t("usersUi.resetFiltersTitle")}
        >
          <RotateCcw className="size-3" />
          <span>{t("usersUi.reset")}</span>
        </button>
      )}

      <button
        type="button"
        onClick={onOpenGlobalAudit}
        className="flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] bg-[var(--adm-surface-2)] border border-[var(--adm-border)] hover:border-[var(--adm-accent-border)] rounded-md transition-colors cursor-pointer"
        title={t("usersUi.auditLogsTitle")}
      >
        <Activity className="size-3.5 text-[var(--adm-accent)]" />
        <span className="hidden md:inline">{t("usersUi.auditLogsBtn")}</span>
      </button>
    </div>
  );
};

export default UserFilterToolbar;
