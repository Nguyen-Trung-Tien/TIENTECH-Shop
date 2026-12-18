import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle as FiAlertTriangle } from "lucide-react";
import { ConfirmModal } from "../ui";

const CANCEL_REASONS = [
  "Thay đổi ý định mua hàng",
  "Tìm thấy giá rẻ hơn ở nơi khác",
  "Đặt nhầm sản phẩm",
  "Phí vận chuyển quá cao",
  "Thời gian giao hàng quá lâu",
  "Lý do khác",
];

/**
 * Shared Order Cancellation Modal used by both OrderPage and OrderDetail.
 * Manages its own form state internally and resets on open.
 */
const OrderCancelModal = ({
  isOpen,
  onClose,
  onConfirm,
  submitting = false,
}) => {
  const { t } = useTranslation("orders");
  const reasons = t("cancelModal.reasons", { returnObjects: true });
  const cancelReasons = Array.isArray(reasons) ? reasons : [];
  const otherReasonLabel = t("cancelModal.otherReason");
  const [selectedReason, setSelectedReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSelectedReason("");
      setCustomReason("");
    }
  }, [isOpen]);

  const finalReason =
    selectedReason === otherReasonLabel ? customReason.trim() : selectedReason;

  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={() => onConfirm(finalReason)}
      title={t("cancelModal.title")}
      confirmText={t("cancelModal.confirmText")}
      variant="danger"
      loading={submitting}
      confirmDisabled={!finalReason}
      icon={FiAlertTriangle}
    >
      <div className="mb-6 text-left w-full space-y-4">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 block">
            {t("cancelModal.selectReason")}
          </p>
          <div className="grid grid-cols-1 gap-2">
            {cancelReasons.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setSelectedReason(reason)}
                className={`px-4 py-2.5 rounded-xl text-left text-xs font-bold transition-all border cursor-pointer ${
                  selectedReason === reason
                    ? "bg-primary/5 dark:bg-brand/10 border-primary dark:border-brand text-primary dark:text-brand shadow-sm"
                    : "bg-slate-50 dark:bg-dark-bg border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:border-slate-300 dark:hover:border-dark-text-secondary"
                }`}
              >
                {reason}
              </button>
            ))}
          </div>
        </div>

        {selectedReason === otherReasonLabel && (
          <div className="space-y-2 animate-in fade-in duration-150">
            <label
              className="text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest mb-1.5 block"
              htmlFor="order-cancel-reason"
            >
              {t("cancelModal.detailLabel")}
            </label>
            <textarea
              id="order-cancel-reason"
              rows={3}
              className="w-full bg-white dark:bg-dark-bg border border-slate-200 dark:border-dark-border rounded-xl p-3 text-xs dark:text-white focus:ring-2 focus:ring-primary/10 dark:focus:ring-brand/10 focus:border-primary dark:focus:border-brand outline-none transition-all"
              placeholder={t("cancelModal.detailPlaceholder")}
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
            />
          </div>
        )}
      </div>
    </ConfirmModal>
  );
};

export default OrderCancelModal;
