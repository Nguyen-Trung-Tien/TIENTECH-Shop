import { Inbox as FiInbox, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";

export const EmptyState = ({
  icon: Icon = FiInbox,
  title,
  description,
  actionText,
  onAction,
  secondaryActionText,
  onSecondaryAction,
  size = "md",
  className = "",
}) => {
  const { t } = useTranslation("common");
  const resolvedTitle = title ?? t("emptyState.defaultTitle");
  const resolvedDesc = description === undefined ? t("emptyState.defaultDesc") : description;
  const isCompact = size === "sm";
  return (
    <div
      className={`w-full flex flex-col items-center justify-center text-center rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-1)] ${
        isCompact ? "p-6 sm:p-8" : "p-8 sm:p-12"
      } ${className}`}
    >
      <div
        className={`${
          isCompact ? "size-11 sm:size-12 mb-3" : "size-14 sm:size-16 mb-4"
        } rounded-[var(--radius-md)] bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)]`}
      >
        {React.isValidElement(Icon) ? (
          Icon
        ) : typeof Icon === "function" || Icon?.$$typeof ? (
          <Icon className={isCompact ? "size-5" : "size-7"} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <FiInbox className={isCompact ? "size-5" : "size-7"} strokeWidth={1.75} aria-hidden="true" />
        )}
      </div>
      <h3
        className={`${
          isCompact ? "text-sm sm:text-base" : "text-base sm:text-lg"
        } font-bold text-slate-900 dark:text-white tracking-tight mb-1 break-words`}
      >
        {resolvedTitle}
      </h3>
      {resolvedDesc && (
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed mb-4 break-words">
          {resolvedDesc}
        </p>
      )}
      {(actionText || secondaryActionText) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
          {actionText && onAction && (
            <Button variant="primary" size="sm" onClick={onAction}>
              {actionText}
            </Button>
          )}
          {secondaryActionText && onSecondaryAction && (
            <Button variant="outline" size="sm" onClick={onSecondaryAction}>
              {secondaryActionText}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export const ErrorState = ({
  icon: Icon = FiAlertCircle,
  title,
  description,
  retryText,
  onRetry,
  className = "",
}) => {
  const { t } = useTranslation("common");
  const resolvedTitle = title ?? t("errorState.defaultTitle");
  const resolvedDesc = description === undefined ? t("errorState.defaultDesc") : description;
  const resolvedRetryText = retryText ?? t("errorState.retry");
  return (
    <div
      className={`w-full flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-[var(--radius-lg)] border border-rose-200/80 dark:border-rose-950/50 bg-rose-50/30 dark:bg-rose-950/10 ${className}`}
    >
      <div className="size-14 sm:size-16 rounded-[var(--radius-md)] bg-rose-100/80 dark:bg-rose-900/30 border border-rose-200/70 dark:border-rose-800/50 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-4">
        <Icon className="size-7" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight mb-1">
        {resolvedTitle}
      </h3>
      {resolvedDesc && (
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed mb-5">
          {resolvedDesc}
        </p>
      )}
      {onRetry && (
        <Button variant="danger" size="sm" onClick={onRetry}>
          {resolvedRetryText}
        </Button>
      )}
    </div>
  );
};

export const FilteredEmptyState = ({
  title,
  description,
  resetText,
  onReset,
  ...props
}) => {
  const { t } = useTranslation("common");
  return (
    <EmptyState
      title={title ?? t("emptyState.filteredTitle")}
      description={description ?? t("emptyState.filteredDesc")}
      actionText={onReset ? (resetText ?? t("emptyState.resetFilter")) : undefined}
      onAction={onReset}
      {...props}
    />
  );
};

export default EmptyState;
