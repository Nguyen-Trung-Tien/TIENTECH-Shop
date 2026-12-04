import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Command } from "cmdk";
import {
  Search,
  X,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  Loader2,
} from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import Tooltip from "./Tooltip";

/**
 * Shared cmdk-powered Command Palette modal used across Storefront and Admin.
 */
const CommandPalette = ({
  isOpen,
  onClose,
  searchValue,
  onSearchChange,
  placeholder,
  loading = false,
  shouldFilter = true,
  emptyMessage,
  children,
  footerHint,
  ariaLabel,
}) => {
  const { t } = useTranslation("common");
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const previousFocusRef = useRef(null);

  useFocusTrap(containerRef, isOpen);

  useEffect(() => {
    if (!isOpen) return undefined;
    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      inputRef.current?.focus?.({ preventScroll: true });
    }, 10);

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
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
  }, [isOpen, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel || t("commandPalette.title")}
        >
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          />

          <Motion.div
            ref={containerRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-2xl rounded-2xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border shadow-2xl overflow-hidden flex flex-col max-h-[75dvh] outline-none"
          >
            <Command
              shouldFilter={shouldFilter}
              loop
              className="flex flex-col min-h-0 flex-1"
            >
              {/* Search Bar */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-dark-border shrink-0">
                <Search
                  className="size-5 text-primary dark:text-primary-light shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <Command.Input
                  ref={inputRef}
                  value={searchValue}
                  onValueChange={onSearchChange}
                  placeholder={placeholder || t("commandPalette.placeholder")}
                  className="flex-1 min-w-0 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none border-none"
                />
                {loading && (
                  <Loader2
                    className="size-4 text-primary animate-spin shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                <Tooltip content={t("commandPalette.closeEsc")} side="bottom">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t("commandPalette.closeEsc")}
                    className="inline-flex items-center justify-center min-h-10 min-w-10 sm:min-h-8 sm:min-w-8 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>

              {/* Command List */}
              <Command.List className="flex-1 overflow-y-auto p-2.5 space-y-2 scroll-py-2">
                <Command.Empty className="py-10 text-center text-sm text-slate-600 dark:text-slate-300">
                  {emptyMessage || t("commandPalette.empty")}
                </Command.Empty>
                {children}
              </Command.List>

              {/* Keyboard Hints Footer */}
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-dark-card border-t border-slate-200 dark:border-dark-border flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                      <ArrowUp className="size-3" strokeWidth={2} aria-hidden="true" />
                    </kbd>
                    <kbd className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                      <ArrowDown className="size-3" strokeWidth={2} aria-hidden="true" />
                    </kbd>
                    <span>{t("commandPalette.navigate")}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                      <CornerDownLeft className="size-3" strokeWidth={2} aria-hidden="true" />
                    </kbd>
                    <span>{t("commandPalette.select")}</span>
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold">
                      ESC
                    </kbd>
                    <span>{t("commandPalette.close")}</span>
                  </span>
                </div>
                {footerHint && <span className="text-slate-500 dark:text-slate-400">{footerHint}</span>}
              </div>
            </Command>
          </Motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export const CommandGroup = ({ heading, children }) => (
  <Command.Group
    heading={heading}
    className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-slate-500 [&_[cmdk-group-heading]]:dark:text-slate-400"
  >
    {children}
  </Command.Group>
);

export const CommandItem = ({
  children,
  onSelect,
  value,
  keywords,
  icon: Icon,
  badge,
  className = "",
}) => (
  <Command.Item
    value={value}
    keywords={keywords}
    onSelect={onSelect}
    className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none transition-colors aria-selected:bg-primary/10 dark:aria-selected:bg-primary/20 aria-selected:text-primary dark:aria-selected:text-primary-light hover:bg-slate-100 dark:hover:bg-slate-800/70 ${className}`}
  >
    <div className="flex items-center gap-3 min-w-0 flex-1">
      {Icon && (
        <span className="size-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-600 dark:text-slate-300">
          <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
    {badge && (
      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0 tabular-nums">
        {badge}
      </span>
    )}
  </Command.Item>
);

export default CommandPalette;
