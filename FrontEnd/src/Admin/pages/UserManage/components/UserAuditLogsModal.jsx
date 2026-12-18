import React, { useState, useCallback } from "react";
import { Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, ErrorState, Skeleton } from "../../../../components/ui";
import Modal from "../../../../components/ui/Modal";
import { useUserAuditLogsQuery } from "../../../../features/shared/queries/userAdminQueries";

const AUDIT_PAGE_LIMIT = 6;

const UserAuditLogsModal = ({ isOpen, onClose, selectedUserForAudit }) => {
  const { t, i18n } = useTranslation("admin");
  const [auditPage, setAuditPage] = useState(1);

  const {
    data: auditRes,
    isLoading: auditLoading,
    isError,
    refetch,
  } = useUserAuditLogsQuery(
    selectedUserForAudit?.id,
    auditPage,
    AUDIT_PAGE_LIMIT,
    isOpen,
  );

  const auditLogs = auditRes?.data || [];
  const auditTotalPages = auditRes?.pagination?.totalPages || 1;
  const auditTotalItems = auditRes?.pagination?.totalItems || 0;

  const onPageChange = useCallback(
    (newPage) => {
      if (newPage < 1 || newPage > auditTotalPages || newPage === auditPage) return;
      setAuditPage(newPage);
    },
    [auditTotalPages, auditPage],
  );

  const handleClose = useCallback(() => {
    setAuditPage(1);
    onClose?.();
  }, [onClose]);

  const dateLocale = i18n.language?.startsWith("en") ? "en-US" : "vi-VN";

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="2xl"
      title={
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Clock className="size-4.5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
            {selectedUserForAudit
              ? t("auditLogs.titleUser", { username: selectedUserForAudit.username })
              : t("auditLogs.titleSystem")}
          </span>
        </span>
      }
      subtitle={t("auditLogs.subtitle")}
      footer={
        <div className="flex items-center justify-between gap-3 flex-wrap w-full">
          <div className="flex items-center gap-2">
            {auditTotalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={auditPage <= 1 || auditLoading}
                  onClick={() => onPageChange(auditPage - 1)}
                  className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-dark-surface disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center justify-center"
                  title={t("auditLogs.prevPage")}
                  aria-label={t("auditLogs.prevPage")}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                </button>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {t("auditLogs.pageLabel")}{" "}
                  <strong className="text-slate-900 dark:text-white">{auditPage}</strong> /{" "}
                  {auditTotalPages}
                </span>
                <button
                  type="button"
                  disabled={auditPage >= auditTotalPages || auditLoading}
                  onClick={() => onPageChange(auditPage + 1)}
                  className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-dark-surface disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors flex items-center justify-center"
                  title={t("auditLogs.nextPage")}
                  aria-label={t("auditLogs.nextPage")}
                >
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            {auditTotalItems > 0 && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                {t("auditLogs.totalRecords", { count: auditTotalItems })}
              </span>
            )}
          </div>
          <Button type="button" variant="secondary" onClick={handleClose}>
            {t("auditLogs.close")}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {auditLoading ? (
          <div className="space-y-3 py-2">
            <Skeleton className="h-20 w-full" rounded="rounded-xl" />
            <Skeleton className="h-20 w-full" rounded="rounded-xl" />
            <Skeleton className="h-20 w-full" rounded="rounded-xl" />
          </div>
        ) : isError ? (
          <ErrorState
            title={t("auditLogs.errorTitle")}
            retryText={t("aiInsights.retry")}
            onRetry={() => refetch()}
          />
        ) : auditLogs.length === 0 ? (
          <EmptyState
            size="sm"
            icon={Clock}
            title={t("auditLogs.emptyTitle")}
            description={t("auditLogs.emptyDescription")}
          />
        ) : (
          auditLogs.map((log) => (
            <div
              key={log.id}
              className="p-3.5 bg-slate-50/80 dark:bg-dark-bg/60 rounded-xl border border-slate-200/70 dark:border-dark-border/60 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      log.action === "ACCOUNT_ACTIVATED"
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
                    }`}
                  >
                    {log.action === "ACCOUNT_ACTIVATED"
                      ? t("auditLogs.activated")
                      : t("auditLogs.deactivated")}
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 min-w-0 break-words [overflow-wrap:anywhere]">
                    {t("auditLogs.targetLabel", {
                      name: log.targetUser?.username || `ID ${log.targetUserId}`,
                    })}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString(dateLocale)}
                </span>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 break-words [overflow-wrap:anywhere]">
                <strong>{t("auditLogs.reasonLabel")}</strong>{" "}
                {log.reason || t("auditLogs.noNote")}
              </p>

              <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-500 dark:text-slate-400 font-mono pt-1 border-t border-slate-200/40 dark:border-dark-border/40">
                <span className="min-w-0 break-words">
                  {t("auditLogs.actorLabel")}{" "}
                  <strong>{log.admin?.username || `Admin #${log.adminId}`}</strong>
                </span>
                {log.ipAddress && <span className="shrink-0">IP: {log.ipAddress}</span>}
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};

export default UserAuditLogsModal;
