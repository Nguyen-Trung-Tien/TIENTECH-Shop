import {
  X as FiX,
  AlertTriangle as FiAlertTriangle,
  CheckCircle2 as FiCheckCircle,
  Info as FiInfo,
  Trash2 as FiTrash2,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Dialog as RadixDialog, VisuallyHidden } from "radix-ui";
import { m as Motion, AnimatePresence } from "framer-motion";
import { Button } from "./Button";
import UnifiedSpinner from "../Loading/UnifiedSpinner";
import AlertPopup from "./AlertPopup";
import { MODAL_VARIANTS } from "../../styles/motion";

const SIZES = {
  xs: "max-w-xs",
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  full: "max-w-[95vw]",
};

/**
 * Precision Tech Modal powered by Radix Dialog (Portal, Focus Trap, Escape & ARIA).
 * Enforces max-h-[90dvh] with fixed header/footer and scrollable body.
 */
const Modal = ({
  isOpen,
  show,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  showClose = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
  className = "",
  headerClassName = "",
  bodyClassName = "",
  loading = false,
  loadingMessage,
}) => {
  const { t } = useTranslation("common");
  const resolvedLoadingMessage = loadingMessage ?? t("ui.modal.loadingMessage");
  const isModalOpen = Boolean(isOpen || show);

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen && !loading) {
      onClose?.();
    }
  };

  return (
    <RadixDialog.Root open={isModalOpen} onOpenChange={handleOpenChange}>
      <AnimatePresence>
        {isModalOpen && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <Motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (closeOnOverlayClick && !loading) {
                    onClose?.(e);
                  }
                }}
                className="fixed inset-0 z-[1000] bg-slate-950/60"
              />
            </RadixDialog.Overlay>

            <div
              onClick={(e) => e.stopPropagation()}
              className="fixed inset-0 z-[1001] flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-none"
            >
              <RadixDialog.Content
                onClick={(e) => e.stopPropagation()}
                onEscapeKeyDown={(e) => {
                  if (!closeOnEscape || loading) {
                    e.preventDefault();
                  }
                }}
                onPointerDownOutside={(e) => {
                  if (!closeOnOverlayClick || loading) {
                    e.preventDefault();
                  }
                }}
                onInteractOutside={(e) => {
                  if (!closeOnOverlayClick || loading) {
                    e.preventDefault();
                  }
                }}
                className={`pointer-events-auto relative w-full sm:w-[calc(100vw-2rem)] ${
                  SIZES[size] || SIZES.md
                } max-h-[90dvh] overscroll-contain bg-[var(--surface-1)] rounded-t-[var(--radius-lg)] sm:rounded-[var(--radius-lg)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden flex flex-col focus:outline-none sm:my-auto pb-[env(safe-area-inset-bottom)] sm:pb-0 ${className}`}
              >
                <Motion.div
                  variants={MODAL_VARIANTS}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="flex flex-col max-h-[90dvh] min-h-0"
                >
                  {/* Mobile Drag Indicator Pill */}
                  <div
                    className="flex justify-center pt-2.5 pb-1 sm:hidden bg-[var(--surface-2)] shrink-0"
                    aria-hidden="true"
                  >
                    <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
                  </div>

                  {/* Loading Overlay */}
                  <AnimatePresence>
                    {loading && (
                      <Motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 bg-[var(--surface-1)]/90 flex flex-col items-center justify-center gap-3 p-6 text-center"
                      >
                        <UnifiedSpinner size="lg" variant="primary" />
                        <p className="text-xs font-bold uppercase tracking-widest text-[var(--text-primary)]">
                          {resolvedLoadingMessage}
                        </p>
                      </Motion.div>
                    )}
                  </AnimatePresence>

                  {/* Accessible Title fallback when title prop is omitted */}
                  {!title && (
                    <VisuallyHidden.Root>
                      <RadixDialog.Title>Dialog</RadixDialog.Title>
                    </VisuallyHidden.Root>
                  )}

                  {/* Header */}
                  {title ? (
                    <div
                      className={`flex items-center justify-between p-4 sm:p-5 pb-3.5 border-b border-[var(--border-subtle)] gap-3 shrink-0 ${headerClassName}`}
                    >
                      <div className="min-w-0 flex-1">
                        <RadixDialog.Title className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight break-words [overflow-wrap:anywhere]">
                          {title}
                        </RadixDialog.Title>
                        {subtitle && (
                          <RadixDialog.Description className="text-xs font-medium text-[var(--text-muted)] mt-0.5 break-words [overflow-wrap:anywhere]">
                            {subtitle}
                          </RadixDialog.Description>
                        )}
                      </div>
                      {showClose && (
                        <RadixDialog.Close asChild>
                          <button
                            type="button"
                            disabled={loading}
                            title={t("ui.modal.closeTitle")}
                            aria-label={t("ui.modal.closeAria")}
                            className="size-9 bg-[var(--surface-2)] hover:bg-[var(--surface-3)] rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer border border-[var(--border-subtle)] disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                          >
                            <FiX className="size-4" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </RadixDialog.Close>
                      )}
                    </div>
                  ) : (
                    showClose && (
                      <div className="absolute top-3.5 right-3.5 z-10">
                        <RadixDialog.Close asChild>
                          <button
                            type="button"
                            disabled={loading}
                            title={t("ui.modal.closeTitle")}
                            aria-label={t("ui.modal.closeAria")}
                            className="size-9 bg-[var(--surface-2)] hover:bg-[var(--surface-3)] rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer border border-[var(--border-subtle)] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <FiX className="size-4" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </RadixDialog.Close>
                      </div>
                    )
                  )}

                  {/* Scrollable Body */}
                  <div
                    className={`p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto text-[var(--text-primary)] ${bodyClassName}`}
                  >
                    {children}
                  </div>

                  {/* Fixed Footer */}
                  {footer && (
                    <div className="p-4 sm:p-5 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-end gap-2.5 bg-[var(--surface-2)]/60 shrink-0">
                      {footer}
                    </div>
                  )}
                </Motion.div>
              </RadixDialog.Content>
            </div>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
};

export const ConfirmModal = ({
  isOpen,
  show,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  variant = "primary",
  loading = false,
  isLoading = false,
  confirmDisabled = false,
  icon: CustomIcon,
  iconClassName = "",
  children,
}) => {
  const { t } = useTranslation("common");
  const resolvedTitle = title ?? t("ui.modal.confirmTitle");
  const resolvedConfirmText = confirmText ?? t("ui.modal.confirmText");
  const resolvedCancelText = cancelText ?? t("ui.modal.cancelText");
  const isBusy = Boolean(loading || isLoading);
  const getIconAndStyle = () => {
    switch (variant) {
      case "danger":
      case "destructive":
        return {
          Icon: CustomIcon || FiTrash2,
          style:
            "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50",
        };
      case "warning":
        return {
          Icon: CustomIcon || FiAlertTriangle,
          style:
            "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
        };
      case "success":
        return {
          Icon: CustomIcon || FiCheckCircle,
          style:
            "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50",
        };
      default:
        return {
          Icon: CustomIcon || FiInfo,
          style:
            "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-900/50",
        };
    }
  };

  const { Icon, style } = getIconAndStyle();

  return (
    <Modal
      isOpen={isOpen || show}
      onClose={onClose}
      size="sm"
      title={null}
      showClose={false}
      className="text-center"
      loading={isBusy}
    >
      <div className="flex flex-col items-center py-1">
        <div
          className={`size-14 rounded-[var(--radius-md)] flex items-center justify-center mb-4 border ${style} ${iconClassName}`}
        >
          {Icon && (React.isValidElement(Icon) ? Icon : <Icon className="size-6" aria-hidden="true" />)}
        </div>

        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight mb-1.5">
          {resolvedTitle}
        </h3>

        {message && (
          <p className="text-[var(--text-secondary)] text-xs font-medium leading-relaxed mb-5 max-w-xs">
            {message}
          </p>
        )}

        {children}

        <div className="flex w-full gap-2.5 mt-4">
          <Button
            type="button"
            variant="outline"
            className="flex-1 h-10"
            onClick={(e) => {
              e?.preventDefault?.();
              e?.stopPropagation?.();
              onClose?.(e);
            }}
            disabled={isBusy}
          >
            {resolvedCancelText}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "destructive" : variant}
            className="flex-1 h-10"
            onClick={(e) => {
              e?.preventDefault?.();
              e?.stopPropagation?.();
              onConfirm?.(e);
            }}
            loading={isBusy}
            disabled={isBusy || confirmDisabled}
          >
            {resolvedConfirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export const AlertModal = (props) => <AlertPopup {...props} />;

export default Modal;
