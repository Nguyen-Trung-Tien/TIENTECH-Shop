import { Inbox as FiInbox, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { Button } from "./Button";

export const EmptyState = ({
  icon: Icon = FiInbox,
  title = "Không có dữ liệu",
  description = "Hiện tại chưa có nội dung hoặc dữ liệu phù hợp với yêu cầu của bạn.",
  actionText,
  onAction,
  secondaryActionText,
  onSecondaryAction,
  size = "md",
  className = "",
}) => {
  const isCompact = size === "sm";
  return (
    <div
      className={`w-full flex flex-col items-center justify-center text-center rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-1)] ${
        isCompact ? "p-6 sm:p-8" : "p-8 sm:p-12"
      } ${className}`}
    >
      <div
        className={`${
          isCompact ? "size-12 sm:size-14 mb-3" : "size-16 sm:size-20 mb-4"
        } rounded-[var(--radius-md)] bg-[var(--surface-2)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)]`}
      >
        {React.isValidElement(Icon) ? (
          Icon
        ) : typeof Icon === "function" || Icon?.$$typeof ? (
          <Icon className={isCompact ? "size-6" : "size-10"} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <FiInbox className={isCompact ? "size-6" : "size-10"} strokeWidth={1.75} aria-hidden="true" />
        )}
      </div>
      <h3
        className={`${
          isCompact ? "text-sm sm:text-base" : "text-base sm:text-lg"
        } font-bold text-slate-900 dark:text-white tracking-tight mb-1 break-words`}
      >
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed mb-4 break-words">
          {description}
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
  title = "Đã xảy ra sự cố",
  description = "Không thể tải dữ liệu vào lúc này. Vui lòng thử lại sau.",
  retryText = "Thử lại",
  onRetry,
  className = "",
}) => {
  return (
    <div
      className={`w-full flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-3xl border border-rose-200/80 dark:border-rose-950/50 bg-rose-50/30 dark:bg-rose-950/10 ${className}`}
    >
      <div className="size-16 sm:size-20 rounded-2xl bg-rose-100/80 dark:bg-rose-900/30 border border-rose-200/70 dark:border-rose-800/50 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-4">
        <Icon className="size-10" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight mb-1">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed mb-5">
          {description}
        </p>
      )}
      {onRetry && (
        <Button variant="danger" size="sm" onClick={onRetry}>
          {retryText}
        </Button>
      )}
    </div>
  );
};

export const FilteredEmptyState = ({
  title = "Không tìm thấy kết quả phù hợp",
  description = "Thử nới lỏng tiêu chí lọc hoặc xóa bộ lọc hiện tại để xem toàn bộ sản phẩm.",
  resetText = "Xóa bộ lọc",
  onReset,
  ...props
}) => (
  <EmptyState
    title={title}
    description={description}
    actionText={onReset ? resetText : undefined}
    onAction={onReset}
    {...props}
  />
);

export default EmptyState;
