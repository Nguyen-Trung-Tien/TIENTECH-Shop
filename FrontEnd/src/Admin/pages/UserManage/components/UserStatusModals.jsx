import { useTranslation } from "react-i18next";
import React, { useState, useEffect } from "react";
import { CheckCircle2, Ban } from "lucide-react";
import { Button } from "../../../../components/ui";
import Modal from "../../../../components/ui/Modal";

const UserStatusModals = ({
  showStatusModal,
  onCloseStatusModal,
  targetUserForStatus,
  targetNextStatus,
  statusProcessing,
  onConfirmStatusChange,
  showBulkModal,
  onCloseBulkModal,
  bulkAction,
  selectedCount,
  bulkProcessing,
  onConfirmBulkAction,
}) => {
  const { t } = useTranslation("admin");
  const [statusReason, setStatusReason] = useState("");
  const [bulkReason, setBulkReason] = useState("");

  useEffect(() => {
    if (showStatusModal) setStatusReason("");
  }, [showStatusModal, targetUserForStatus?.id, targetNextStatus]);

  useEffect(() => {
    if (showBulkModal) setBulkReason("");
  }, [showBulkModal, bulkAction]);
  return (
    <>
      <Modal
        isOpen={Boolean(showStatusModal && targetUserForStatus)}
        onClose={() => !statusProcessing && onCloseStatusModal()}
        size="md"
        loading={statusProcessing}
        loadingMessage={t("usersUi.updatingStatus")}
        title={
          <span className="flex items-center gap-3 min-w-0">
            <span
              className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                targetNextStatus === "active"
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                  : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
              }`}
            >
              {targetNextStatus === "active" ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <Ban className="size-5" />
              )}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {targetNextStatus === "active"
                ? t("usersUi.confirmActivateTitle")
                : t("usersUi.confirmDeactivateTitle")}
            </span>
          </span>
        }
        subtitle={
          targetUserForStatus
            ? `${targetUserForStatus.username} (${targetUserForStatus.email})`
            : ""
        }
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={statusProcessing}
              onClick={onCloseStatusModal}
            >
              {t("usersUi.cancel")}
            </Button>
            <Button
              type="button"
              variant={targetNextStatus === "active" ? "success" : "danger"}
              loading={statusProcessing}
              loadingText={t("usersUi.processing")}
              onClick={() => onConfirmStatusChange(statusReason)}
              className="uppercase tracking-wider"
            >
              {targetNextStatus === "active" ? t("usersUi.activateNow") : t("usersUi.suspendNow")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-[var(--adm-text-2)] leading-relaxed">
            {targetNextStatus === "active"
              ? t("usersUi.activateDesc")
              : t("usersUi.suspendDesc")}
          </p>

          <div>
            <label
              htmlFor="status-reason-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1.5"
            >
              {t("usersUi.reasonLabel")}
            </label>
            <textarea
              id="status-reason-input"
              aria-label={t("usersUi.reasonAria")}
              rows={2}
              value={statusReason}
              onChange={(e) => setStatusReason(e.target.value)}
              placeholder={t("usersUi.reasonPlaceholder")}
              className="tt-input w-full text-xs sm:text-sm font-medium resize-none"
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showBulkModal}
        onClose={() => !bulkProcessing && onCloseBulkModal()}
        size="md"
        loading={bulkProcessing}
        loadingMessage={t("usersUi.bulkProcessing")}
        title={
          <span className="flex items-center gap-3 min-w-0">
            <span
              className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                bulkAction === "active"
                  ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                  : "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
              }`}
            >
              {bulkAction === "active" ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <Ban className="size-5" />
              )}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {t("usersUi.bulkModalTitle", { count: selectedCount })}
            </span>
          </span>
        }
        subtitle={t("usersUi.bulkActionLabel", { action: bulkAction === "active" ? t("usersUi.actionActivate") : t("usersUi.actionSuspend") })}
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={bulkProcessing}
              onClick={onCloseBulkModal}
            >
              {t("usersUi.cancel")}
            </Button>
            <Button
              type="button"
              variant={bulkAction === "active" ? "success" : "danger"}
              loading={bulkProcessing}
              loadingText={t("usersUi.processing")}
              onClick={() => onConfirmBulkAction(bulkReason)}
              className="uppercase tracking-wider"
            >
              {t("usersUi.confirmProcess")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-xs sm:text-sm text-[var(--adm-text-2)] leading-relaxed">
            {t("usersUi.bulkDesc")}
          </p>

          <div>
            <label
              htmlFor="bulk-reason-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1.5"
            >
              {t("usersUi.bulkReasonLabel")}
            </label>
            <textarea
              id="bulk-reason-input"
              aria-label={t("usersUi.bulkReasonAria")}
              rows={2}
              value={bulkReason}
              onChange={(e) => setBulkReason(e.target.value)}
              placeholder={t("usersUi.bulkReasonPlaceholder")}
              className="tt-input w-full text-xs sm:text-sm font-medium resize-none"
            />
          </div>
        </div>
      </Modal>
    </>
  );
};

export default UserStatusModals;
