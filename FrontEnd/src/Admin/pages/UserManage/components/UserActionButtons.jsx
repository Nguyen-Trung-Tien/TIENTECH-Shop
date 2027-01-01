import React from "react";
import { useSelector } from "react-redux";
import { CheckCircle2, Ban, Clock, Edit2, Trash2, Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import RoleGate from "../../../../components/shared/RoleGate";

const UserActionButtons = ({
  item,
  currentUserId,
  onOpenStatusModal,
  onOpenAuditModal,
  onEdit,
  onDelete,
}) => {
  const { t } = useTranslation("admin");
  const currentUserRole = useSelector((state) => state.user?.user?.role);
  const isSelf = currentUserId === item.id;
  const isTargetRoot = item.role === "root";
  const isPeerAdminBlocked = item.role === "admin" && currentUserRole !== "root";
  const isProtected = isSelf || isTargetRoot || isPeerAdminBlocked;
  const isCurrentlyActive = item.isActive;

  return (
    <div className="flex items-center justify-end gap-1.5 flex-wrap">
      <RoleGate allowedRoles={["ADMIN", "ROOT"]}>
        {!isCurrentlyActive ? (
          <button
            type="button"
            title={t("users.actions.activate")}
            disabled={isTargetRoot || isPeerAdminBlocked}
            onClick={() => onOpenStatusModal(item, "active")}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800/40 rounded-md transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
          >
            <CheckCircle2 className="size-3.5" />
            <span className="hidden sm:inline">{t("users.actions.activate")}</span>
          </button>
        ) : (
          <button
            type="button"
            title={isSelf ? t("users.actions.cannotLockSelf") : t("users.actions.lock")}
            disabled={isProtected}
            onClick={() => onOpenStatusModal(item, "suspended")}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-800/40 rounded-md transition-all active:scale-95 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
          >
            <Ban className="size-3.5" />
            <span className="hidden sm:inline">{t("users.actions.lock")}</span>
          </button>
        )}
      </RoleGate>

      <RoleGate allowedRoles={["ADMIN", "ROOT"]}>
        <button
          type="button"
          title={t("users.actions.notify")}
          aria-label={`${t("users.actions.notify")} ${item.username}`}
          onClick={() => {
            window.dispatchEvent(
              new CustomEvent("tientech:open_send_notification", {
                detail: { targetUser: item },
              }),
            );
          }}
          className="size-10 sm:size-8 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-lg sm:rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-all cursor-pointer flex items-center justify-center active:scale-95 shadow-xs"
        >
          <Bell className="size-4 sm:size-3.5" />
        </button>
      </RoleGate>

      <button
        type="button"
        title={t("users.actions.auditLog")}
        aria-label={`${t("users.actions.auditLog")} ${item.username}`}
        onClick={() => onOpenAuditModal(item)}
        className="size-10 sm:size-8 text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-primary-light bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg sm:rounded-md hover:border-primary transition-all cursor-pointer flex items-center justify-center active:scale-95 shadow-xs"
      >
        <Clock className="size-4 sm:size-3.5" />
      </button>

      <RoleGate allowedRoles={["ADMIN", "ROOT"]}>
        <button
          type="button"
          title={t("users.actions.edit")}
          aria-label={`${t("users.actions.edit")} ${item.username}`}
          disabled={(isTargetRoot && !isSelf) || isPeerAdminBlocked}
          onClick={() => onEdit(item)}
          className="size-10 sm:size-8 text-primary dark:text-blue-400 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg sm:rounded-md hover:border-primary transition-all cursor-pointer flex items-center justify-center active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
        >
          <Edit2 className="size-4 sm:size-3.5" />
        </button>

        <button
          type="button"
          title={isSelf ? t("users.actions.cannotDeleteSelf") : t("users.actions.delete")}
          aria-label={`${t("users.actions.delete")} ${item.username}`}
          disabled={isProtected}
          onClick={() => onDelete(item)}
          className="size-10 sm:size-8 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg sm:rounded-md hover:border-rose-300 dark:hover:border-rose-800 transition-all cursor-pointer flex items-center justify-center active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
        >
          <Trash2 className="size-4 sm:size-3.5" />
        </button>
      </RoleGate>
    </div>
  );
};

export default UserActionButtons;
