import {
  Info as FiInfo,
  CheckCircle2 as FiCheckCircle,
  AlertTriangle as FiAlertTriangle,
  AlertCircle as FiAlertCircle,
  X as FiX,
  RefreshCw,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";
import { AlertPopup } from "./AlertPopup";

const VARIANT_STYLES = {
  info: {
    wrapper:
      "bg-blue-50/90 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60 text-blue-900 dark:text-blue-100",
    icon: FiInfo,
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  success: {
    wrapper:
      "bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-100",
    icon: FiCheckCircle,
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    wrapper:
      "bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-100",
    icon: FiAlertTriangle,
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  error: {
    wrapper:
      "bg-rose-50/90 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/60 text-rose-900 dark:text-rose-100",
    icon: FiAlertCircle,
    iconColor: "text-rose-600 dark:text-rose-400",
  },
};

const normalizeMessage = (msg) => {
  if (typeof msg === "string") return msg.trim();
  if (msg && typeof msg === "object" && typeof msg.message === "string") {
    return msg.message.trim();
  }
  return "";
};

/**
 * Unified status / feedback banner or popup dialog (400/401/402/403, maintenance, notices).
 * Supports both inline banner (`mode="banner"`, default) and popup dialog (`mode="popup"` or `asPopup={true}`).
 * Supports both `actionLabel`/`onAction` and `retryLabel`/`onRetry`.
 */
const AlertBanner = ({
  variant = "info",
  title,
  message,
  children,
  actionLabel,
  onAction,
  retryLabel,
  onRetry,
  onDismiss,
  className = "",
  mode = "banner",
  asPopup = false,
  isOpen,
  show,
}) => {
  const { t } = useTranslation("common");
  const resolvedRetryLabel = retryLabel ?? t("actions.retry");
  const cleanTitle = typeof title === "string" ? title.trim() : title;
  const rawMessage = normalizeMessage(message);
  const hasExplicitMessageProp = message !== undefined && message !== null && message !== false && message !== "";
  const resolvedMessage =
    rawMessage ||
    (!cleanTitle && !children && variant === "error" && hasExplicitMessageProp
      ? t("alertBanner.loadError")
      : "");

  const resolvedActionHandler = onAction || onRetry;
  const resolvedActionLabel = actionLabel || (onRetry ? resolvedRetryLabel : "");

  if (mode === "popup" || asPopup) {
    const isVisible =
      isOpen !== undefined
        ? Boolean(isOpen)
        : show !== undefined
          ? Boolean(show)
          : true;
    return (
      <AlertPopup
        isOpen={isVisible}
        onClose={onDismiss}
        onConfirm={resolvedActionHandler || onDismiss}
        title={cleanTitle}
        message={resolvedMessage}
        variant={variant}
        confirmText={resolvedActionLabel || t("actions.understood")}
        className={className}
      />
    );
  }

  if (!cleanTitle && !resolvedMessage && !children) {
    return null;
  }

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role="status"
      className={`rounded-[var(--radius-md)] border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 ${style.wrapper} ${className}`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <Icon
          className={`size-5 shrink-0 mt-0.5 ${style.iconColor}`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          {cleanTitle && (
            <p className="text-sm font-bold break-words [overflow-wrap:anywhere]">
              {cleanTitle}
            </p>
          )}
          {resolvedMessage && (
            <p className="text-xs sm:text-sm opacity-90 mt-0.5 break-words [overflow-wrap:anywhere]">
              {resolvedMessage}
            </p>
          )}
          {children}
        </div>
      </div>

      {(resolvedActionLabel || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {resolvedActionLabel && resolvedActionHandler && (
            <Button
              size="xs"
              variant="outline"
              icon={onRetry && !onAction ? RefreshCw : undefined}
              onClick={resolvedActionHandler}
            >
              {resolvedActionLabel}
            </Button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={t("alertBanner.closeAria")}
              className="p-1.5 rounded-[var(--radius-sm)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <FiX className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AlertBanner;
