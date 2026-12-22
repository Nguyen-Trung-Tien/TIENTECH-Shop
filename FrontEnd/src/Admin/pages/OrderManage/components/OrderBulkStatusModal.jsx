import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import { STATUS_FLOW, ALLOWED_TRANSITIONS } from "../orderConstants";
import { statusMap } from "../../../../utils/StatusMap";
import { Modal, Button, Textarea, StatusBadge } from "../../../../components/ui";

const BULK_TARGET_STATUSES = STATUS_FLOW.filter((item) => item.key !== "pending");

const OrderBulkStatusModal = ({
  bulkStatusModal,
  setBulkStatusModal,
  selectedOrders = [],
  isUpdating,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation("admin");

  const preview = useMemo(() => {
    const target = bulkStatusModal?.selectedStatus;
    if (!target) {
      return { valid: [], invalid: [] };
    }
    const valid = [];
    const invalid = [];
    for (const order of selectedOrders) {
      const allowed = ALLOWED_TRANSITIONS[order.status] || [];
      if (allowed.includes(target)) {
        valid.push(order);
      } else {
        invalid.push(order);
      }
    }
    return { valid, invalid };
  }, [bulkStatusModal?.selectedStatus, selectedOrders]);

  if (!bulkStatusModal?.show) return null;

  const { selectedStatus, reason, result } = bulkStatusModal;
  const isCancel = selectedStatus === "cancelled";
  const hasResult = Boolean(result);
  const failedItems = Array.isArray(result?.results)
    ? result.results.filter((r) => !r.success)
    : [];

  const canSubmit =
    Boolean(selectedStatus) &&
    preview.valid.length > 0 &&
    (!isCancel || Boolean(reason?.trim())) &&
    !isUpdating;

  return (
    <Modal
      isOpen={Boolean(bulkStatusModal.show)}
      onClose={onClose}
      size="lg"
      title={t("ordersUi.bulk.modalTitle", "Cập nhật trạng thái hàng loạt")}
      subtitle={t("ordersUi.bulk.modalSubtitle", {
        count: selectedOrders.length,
        defaultValue: `Đang chọn ${selectedOrders.length} đơn hàng`,
      })}
      footer={
        hasResult ? (
          <div className="flex items-center justify-end w-full">
            <Button
              type="button"
              variant="primary"
              onClick={onClose}
              className="h-11 px-6 uppercase tracking-wider text-xs"
            >
              {t("ordersUi.bulk.closeBtn", "Đóng")}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3 w-full">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 h-11 uppercase tracking-wider text-xs"
            >
              {t("ordersUi.cancel", "Hủy bỏ")}
            </Button>
            <Button
              type="button"
              variant={isCancel ? "destructive" : "primary"}
              disabled={!canSubmit}
              onClick={onConfirm}
              loading={isUpdating}
              loadingText={t("ordersUi.updatingBtn", "Đang cập nhật...")}
              icon={CheckCircle2}
              className="flex-1 h-11 uppercase tracking-wider text-xs shadow-lg"
            >
              {t("ordersUi.bulk.confirmBtn", {
                count: preview.valid.length,
                defaultValue: `Cập nhật (${preview.valid.length})`,
              })}
            </Button>
          </div>
        )
      }
    >
      {hasResult ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40">
              <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                {t("ordersUi.bulk.resultSuccess", "Thành công")}
              </p>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {result.successCount ?? 0}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40">
              <p className="text-[11px] font-bold uppercase text-rose-700 dark:text-rose-300">
                {t("ordersUi.bulk.resultFailed", "Bỏ qua / Thất bại")}
              </p>
              <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
                {result.failureCount ?? 0}
              </p>
            </div>
          </div>

          {failedItems.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary">
                {t("ordersUi.bulk.failedListTitle", "Chi tiết đơn chưa cập nhật")}
              </p>
              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-dark-border rounded-xl border border-slate-200 dark:border-dark-border">
                {failedItems.map((item) => {
                  const matched = selectedOrders.find(
                    (o) => String(o.id) === String(item.id),
                  );
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 p-3 text-xs"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <XCircle className="size-4 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-white truncate">
                            #{matched?.orderCode || item.orderCode || item.id}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-dark-text-secondary break-words">
                            {item.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div>
            <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary block mb-3">
              {t("ordersUi.bulk.selectTargetLabel", "Chọn trạng thái mới")}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BULK_TARGET_STATUSES.map((item) => {
                const isSelected = selectedStatus === item.key;
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setBulkStatusModal((prev) => ({
                        ...prev,
                        selectedStatus: item.key,
                      }))
                    }
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                      isSelected
                        ? "bg-primary text-white border-primary shadow-md shadow-primary/20"
                        : "bg-white dark:bg-dark-surface border-slate-200 dark:border-dark-border hover:border-primary/50 text-slate-700 dark:text-dark-text-secondary"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 dark:bg-dark-card text-slate-600 dark:text-dark-text-secondary"
                        }`}
                      >
                        {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
                      </div>
                      <span
                        className={`text-xs font-bold truncate ${
                          isSelected
                            ? "text-white"
                            : "text-slate-800 dark:text-white"
                        }`}
                      >
                        {item.labelKey ? t(item.labelKey) : item.label}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="size-5 rounded-full bg-white text-primary flex items-center justify-center shrink-0">
                        <Check className="size-3 stroke-[3]" aria-hidden="true" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedStatus && (
            <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-dark-bg/60 border border-slate-200/80 dark:border-dark-border">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  {t("ordersUi.bulk.previewValid", {
                    count: preview.valid.length,
                    defaultValue: `${preview.valid.length} đơn hợp lệ sẽ được cập nhật`,
                  })}
                </span>
                {preview.invalid.length > 0 && (
                  <span className="inline-flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="size-3.5" aria-hidden="true" />
                    {t("ordersUi.bulk.previewInvalid", {
                      count: preview.invalid.length,
                      defaultValue: `${preview.invalid.length} đơn sẽ bị bỏ qua`,
                    })}
                  </span>
                )}
              </div>

              {preview.invalid.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70 dark:border-dark-border">
                  {preview.invalid.slice(0, 8).map((order) => (
                    <span
                      key={order.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-[10px] font-semibold text-slate-600 dark:text-dark-text-secondary"
                    >
                      <span>#{order.orderCode}</span>
                      <StatusBadge
                        map={statusMap}
                        status={order.status}
                        className="text-[9px] px-1.5 py-0"
                      />
                    </span>
                  ))}
                  {preview.invalid.length > 8 && (
                    <span className="text-[10px] font-semibold text-slate-500 self-center">
                      +{preview.invalid.length - 8}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {selectedStatus && (
            <Textarea
              label={
                isCancel
                  ? t("ordersUi.bulk.cancelReasonLabel", "Lý do hủy đơn (bắt buộc)")
                  : t("ordersUi.bulk.noteLabel", "Ghi chú cập nhật (tùy chọn)")
              }
              rows={3}
              required={isCancel}
              placeholder={
                isCancel
                  ? t(
                      "ordersUi.cancelReasonPlaceholder",
                      "Nhập lý do hủy đơn hàng...",
                    )
                  : t(
                      "ordersUi.bulk.notePlaceholder",
                      "Thêm ghi chú cho khách hàng nếu cần...",
                    )
              }
              value={reason}
              onChange={(e) =>
                setBulkStatusModal((prev) => ({
                  ...prev,
                  reason: e.target.value,
                }))
              }
              suggestionsLabel={isCancel ? t("textareaSuggestions.label") : undefined}
              suggestions={
                isCancel
                  ? t("textareaSuggestions.orderCancel", { returnObjects: true })
                  : undefined
              }
              onSelectSuggestion={
                isCancel
                  ? (val) =>
                      setBulkStatusModal((prev) => ({
                        ...prev,
                        reason: val,
                      }))
                  : undefined
              }
            />
          )}
        </div>
      )}
    </Modal>
  );
};

export default OrderBulkStatusModal;
