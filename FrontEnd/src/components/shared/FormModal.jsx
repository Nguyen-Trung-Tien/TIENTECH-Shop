import React from "react";
import { useTranslation } from "react-i18next";
import Modal from "../ui/Modal";
import { Button } from "../ui/Button";

/**
 * Standardized FormModal:
 * - Enforces max-h-[90dvh] with fixed header/footer & scrollable body (via Modal)
 * - Locks Submit & Cancel buttons when isSubmitting / loading is true
 */
const FormModal = ({
  isOpen,
  show,
  onClose,
  title,
  subtitle,
  formId = "shared-form-modal",
  onSubmit,
  isSubmitting = false,
  submitLabel,
  submittingLabel,
  cancelLabel,
  submitVariant = "primary",
  size = "lg",
  children,
  footerExtra,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const open = Boolean(isOpen ?? show);

  return (
    <Modal
      isOpen={open}
      onClose={() => !isSubmitting && onClose?.()}
      title={title}
      subtitle={subtitle}
      size={size}
      loading={isSubmitting}
      loadingMessage={submittingLabel || t("status.processing")}
      closeOnOverlayClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      className={className}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="min-w-0">{footerExtra}</div>
          <div className="flex items-center justify-end gap-2.5 ml-auto">
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onClose}
            >
              {cancelLabel || t("actions.cancel")}
            </Button>
            <Button
              type="submit"
              form={formId}
              variant={submitVariant}
              loading={isSubmitting}
              disabled={isSubmitting}
              loadingText={submittingLabel || t("actions.saving")}
            >
              {submitLabel || t("actions.save")}
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={onSubmit} noValidate className="space-y-4">
        {children}
      </form>
    </Modal>
  );
};

export default FormModal;
