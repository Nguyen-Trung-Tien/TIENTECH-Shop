import React from "react";
import { useTranslation } from "react-i18next";
import { ConfirmModal } from "../ui/Modal";

/**
 * Declarative ConfirmDialog built on top of UI ConfirmModal with i18n defaults.
 */
const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  variant = "danger",
  loading = false,
  children,
}) => {
  const { t } = useTranslation("common");

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title || t("confirm.defaultTitle")}
      message={message || ""}
      confirmText={confirmText || t("actions.confirm")}
      cancelText={cancelText || t("actions.cancel")}
      variant={variant}
      loading={loading}
    >
      {children}
    </ConfirmModal>
  );
};

export default ConfirmDialog;
