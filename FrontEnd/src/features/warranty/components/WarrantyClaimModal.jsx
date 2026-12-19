import React, { useState } from "react";
import { ShieldAlert, Send } from "lucide-react";
import Modal from "../../../components/ui/Modal";
import { requestWarrantyClaimApi } from "../warrantyApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

export const WarrantyClaimModal = ({ open, onClose, warranty, onSubmitted }) => {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const trimmed = note.trim();
    if (trimmed.length < 10) {
      setError("Vui lòng mô tả tình trạng lỗi tối thiểu 10 ký tự.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestWarrantyClaimApi(warranty.id, { note: trimmed });
      if (res?.data?.errCode === 0 || res?.errCode === 0 || res?.success) {
        showSuccessToast("Đã gửi yêu cầu bảo hành. Bộ phận kỹ thuật sẽ phản hồi sớm.");
        setNote("");
        onSubmitted?.();
        onClose?.();
      } else {
        setError(res?.data?.errMessage || res?.errMessage || "Không thể gửi yêu cầu bảo hành.");
      }
    } catch (err) {
      const msg = err?.response?.data?.errMessage || "Không thể gửi yêu cầu bảo hành.";
      setError(msg);
      showErrorToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} title="Gửi yêu cầu bảo hành" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <ShieldAlert className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Serial/IMEI: <span className="font-mono">{warranty?.serialOrImei}</span>
            </p>
            {warranty?.product?.name && (
              <p className="mt-0.5 opacity-90">{warranty.product.name}</p>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-semibold text-[var(--text-primary)]">
            Mô tả tình trạng lỗi *
          </label>
          <textarea
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Máy sụt pin nhanh, màn hình nhấp nháy khi mở độ sáng thấp..."
            className="w-full p-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
          />
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            <Send className="size-3.5" aria-hidden="true" />
            <span>{submitting ? "Đang gửi..." : "Gửi yêu cầu"}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default WarrantyClaimModal;
