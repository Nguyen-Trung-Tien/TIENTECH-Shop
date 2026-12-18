import React from "react";
import { Dialog as RadixDialog, VisuallyHidden } from "radix-ui";
import { X } from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { DRAWER_TRANSITION } from "../../styles/motion";

const WIDTH_MAP = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
};

/**
 * Precision Tech Side Drawer / Sheet powered by Radix Dialog.
 */
const Drawer = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  side = "right",
  size = "md",
  closeOnOverlayClick = true,
  closeOnEscape = true,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const isLeft = side === "left";

  return (
    <RadixDialog.Root
      open={Boolean(isOpen)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose?.();
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <RadixDialog.Portal forceMount>
            <RadixDialog.Overlay asChild>
              <Motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => closeOnOverlayClick && onClose?.()}
                className="fixed inset-0 z-50 bg-slate-950/60"
              />
            </RadixDialog.Overlay>

            <RadixDialog.Content
              onEscapeKeyDown={(e) => {
                if (!closeOnEscape) e.preventDefault();
              }}
              onPointerDownOutside={(e) => {
                if (!closeOnOverlayClick) e.preventDefault();
              }}
              onClick={(e) => e.stopPropagation()}
              className={`fixed inset-y-0 ${
                isLeft ? "left-0 border-r" : "right-0 border-l"
              } z-50 flex h-dvh w-full ${
                WIDTH_MAP[size] || WIDTH_MAP.md
              } flex-col bg-[var(--surface-1)] border-[var(--border-subtle)] shadow-2xl outline-none ${className}`}
              asChild
            >
              <Motion.div
                initial={{ x: isLeft ? "-100%" : "100%" }}
                animate={{ x: 0 }}
                exit={{ x: isLeft ? "-100%" : "100%" }}
                transition={DRAWER_TRANSITION}
              >
                {!title && (
                  <VisuallyHidden.Root>
                    <RadixDialog.Title>Drawer</RadixDialog.Title>
                  </VisuallyHidden.Root>
                )}

                <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)] shrink-0">
                  <div className="min-w-0 flex-1">
                    {title && (
                      <RadixDialog.Title className="text-base font-bold text-[var(--text-primary)] break-words">
                        {title}
                      </RadixDialog.Title>
                    )}
                    {subtitle && (
                      <RadixDialog.Description className="text-xs text-[var(--text-muted)] mt-0.5 break-words">
                        {subtitle}
                      </RadixDialog.Description>
                    )}
                  </div>
                  <RadixDialog.Close asChild>
                    <button
                      type="button"
                      title={t("actions.close")}
                      aria-label={t("actions.close")}
                      className="size-9 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </RadixDialog.Close>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
                  {children}
                </div>

                {footer && (
                  <div className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--surface-2)]/60 shrink-0">
                    {footer}
                  </div>
                )}
              </Motion.div>
            </RadixDialog.Content>
          </RadixDialog.Portal>
        )}
      </AnimatePresence>
    </RadixDialog.Root>
  );
};

export default Drawer;
