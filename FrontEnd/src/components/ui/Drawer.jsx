import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import Tooltip from "./Tooltip";

const WIDTH_MAP = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
};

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
  const drawerRef = useRef(null);
  const previousFocusRef = useRef(null);

  useFocusTrap(drawerRef, isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      drawerRef.current?.focus?.({ preventScroll: true });
    }, 0);

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && closeOnEscape) {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [isOpen, closeOnEscape, onClose]);

  if (typeof document === "undefined") return null;

  const isLeft = side === "left";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === "string" ? title : "Drawer"}
        >
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => closeOnOverlayClick && onClose?.()}
          />

          <Motion.div
            ref={drawerRef}
            tabIndex={-1}
            initial={{ x: isLeft ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: isLeft ? "-100%" : "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative z-10 flex h-dvh w-full ${
              WIDTH_MAP[size] || WIDTH_MAP.md
            } flex-col bg-white dark:bg-dark-surface border-slate-200 dark:border-dark-border shadow-2xl outline-none ${
              isLeft ? "mr-auto border-r" : "ml-auto border-l"
            } ${className}`}
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-dark-border shrink-0">
              <div className="min-w-0 flex-1">
                {title && (
                  <h2 className="text-base font-bold text-slate-900 dark:text-white break-words">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                    {subtitle}
                  </p>
                )}
              </div>
              <Tooltip content={t("actions.close")} side="bottom">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t("actions.close")}
                  className="size-10 sm:size-9 rounded-xl border border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </Tooltip>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">
              {children}
            </div>

            {footer && (
              <div className="px-5 py-4 border-t border-slate-100 dark:border-dark-border bg-slate-50/60 dark:bg-dark-bg/40 shrink-0">
                {footer}
              </div>
            )}
          </Motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default Drawer;
