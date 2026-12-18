import React from "react";
import { Check, AlertTriangle, RefreshCw, LogIn } from "lucide-react";
import { FilterChip } from "../ui/DataDisplay";
import { Button } from "../ui/Button";
import Modal from "../ui/Modal";
import { cn } from "../../utils/cn";

/**
 * Admin DataTableToolbar with active FilterChips and Bulk Action Bar.
 */
export const DataTableToolbar = ({
  filters = [],
  onClearAll,
  selectedCount = 0,
  bulkActions = null,
  rightActions = null,
  className = "",
}) => (
  <div className={cn("flex flex-col gap-2.5", className)}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {filters.map((f) => (
          <FilterChip key={f.key} label={f.label} onRemove={f.onRemove} />
        ))}
        {filters.length > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline px-1.5 cursor-pointer"
          >
            Xóa tất cả
          </button>
        )}
      </div>
      {rightActions && <div className="flex items-center gap-2 shrink-0">{rightActions}</div>}
    </div>

    {selectedCount > 0 && (
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-subtle)]">
        <span className="text-xs font-bold font-mono tabular-nums text-[var(--accent-primary)]">
          Đã chọn {selectedCount} mục
        </span>
        <div className="flex flex-wrap items-center gap-2">{bulkActions}</div>
      </div>
    )}
  </div>
);

/**
 * OrderFulfillmentStepper for order timeline.
 */
export const OrderFulfillmentStepper = ({ steps = [], currentStep = 0, className = "" }) => (
  <div className={cn("flex items-center justify-between gap-2 overflow-x-auto py-2", className)}>
    {steps.map((step, idx) => {
      const done = idx <= currentStep;
      return (
        <div key={step.key || idx} className="flex items-center gap-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={cn(
                "size-7 rounded-full border flex items-center justify-center text-xs font-mono font-bold",
                done
                  ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white"
                  : "bg-[var(--surface-2)] border-[var(--border-subtle)] text-[var(--text-muted)]"
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden="true" /> : idx + 1}
            </div>
            <span
              className={cn(
                "text-xs font-semibold whitespace-nowrap",
                done ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
              )}
            >
              {step.label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div
              className={cn(
                "h-px flex-1 min-w-[16px]",
                idx < currentStep ? "bg-[var(--accent-primary)]" : "bg-[var(--border-subtle)]"
              )}
            />
          )}
        </div>
      );
    })}
  </div>
);

export const DirtyFormBanner = ({ visible = false, onSave, onDiscard, saving = false }) => {
  if (!visible) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-[var(--radius-md)] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs">
      <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold">
        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
        <span>Bạn có thay đổi chưa được lưu</span>
      </div>
      <div className="flex items-center gap-2">
        {onDiscard && (
          <Button size="xs" variant="outline" onClick={onDiscard} disabled={saving}>
            Hoàn tác
          </Button>
        )}
        {onSave && (
          <Button size="xs" variant="primary" onClick={onSave} loading={saving}>
            Lưu thay đổi
          </Button>
        )}
      </div>
    </div>
  );
};

export const Conflict409Dialog = ({ isOpen, onClose, onReload }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Dữ liệu đã được cập nhật" size="sm">
    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mb-4">
      Bản ghi này vừa được chỉnh sửa bởi người khác hoặc phiên khác. Vui lòng tải lại dữ liệu mới nhất trước khi lưu.
    </p>
    <div className="flex justify-end gap-2">
      <Button variant="outline" size="sm" onClick={onClose}>
        Đóng
      </Button>
      <Button variant="primary" size="sm" icon={RefreshCw} onClick={onReload}>
        Tải lại dữ liệu
      </Button>
    </div>
  </Modal>
);

export const SessionExpiredModal = ({ isOpen, onLogin }) => (
  <Modal isOpen={isOpen} onClose={() => {}} showClose={false} closeOnEscape={false} closeOnOverlayClick={false} title="Phiên đăng nhập hết hạn" size="sm">
    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mb-4">
      Phiên làm việc của bạn đã hết hạn vì lý do bảo mật. Vui lòng đăng nhập lại để tiếp tục.
    </p>
    <div className="flex justify-end">
      <Button variant="primary" size="sm" icon={LogIn} onClick={onLogin}>
        Đăng nhập lại
      </Button>
    </div>
  </Modal>
);
