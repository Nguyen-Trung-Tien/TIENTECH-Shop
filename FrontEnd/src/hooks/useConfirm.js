import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useDialog } from "../context/useDialog";

/**
 * Standardized confirmation hook wrapping DialogContext with i18n defaults.
 * Use for all destructive actions (delete item, cancel order, etc.).
 */
export const useConfirm = () => {
  const dialog = useDialog();
  const { t } = useTranslation("common");

  const confirm = useCallback(
    (options = {}) => {
      const normalized =
        typeof options === "string" ? { message: options } : options;

      return dialog.confirm({
        title: normalized.title ?? t("confirm.defaultTitle"),
        message: normalized.message ?? "",
        confirmText: normalized.confirmText ?? t("actions.confirm"),
        cancelText: normalized.cancelText ?? t("actions.cancel"),
        variant: normalized.variant ?? "danger",
        icon: normalized.icon,
        onConfirm: normalized.onConfirm,
        requireInput: Boolean(normalized.requireInput),
        inputLabel: normalized.inputLabel ?? t("confirm.defaultInputLabel"),
        inputPlaceholder:
          normalized.inputPlaceholder ?? t("confirm.defaultInputPlaceholder"),
        inputRequiredMessage:
          normalized.inputRequiredMessage ?? t("confirm.defaultInputRequired"),
        initialValue: normalized.initialValue ?? "",
      });
    },
    [dialog, t],
  );

  return {
    confirm,
    alert: dialog.alert,
  };
};

export default useConfirm;
