import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShieldAlert, Send } from "lucide-react";
import { Modal, Textarea } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import { requestWarrantyClaimApi } from "../warrantyApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

export const WarrantyClaimModal = ({ open, onClose, warranty, onSubmitted }) => {
  const { t } = useTranslation(["features", "common"]);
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
        showSuccessToast(t("features:warrantyClaim.success"));
        setNote("");
        onSubmitted?.();
        onClose?.();
      } else {
        setError(res?.data?.errMessage || res?.errMessage || t("features:warrantyClaim.error"));
      }
    } catch (err) {
      const msg = err?.response?.data?.errMessage || t("features:warrantyClaim.error");
      setError(msg);
      showErrorToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} title={t("features:warrantyClaim.title")} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <ModalGuideBanner>
          Mô tả rõ hiện tượng lỗi, thời điểm xảy ra (10–500 ký tự) để kỹ thuật viên kiểm tra và phản hồi nhanh hơn.
        </ModalGuideBanner>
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
          <Textarea
            label={t("features:warrantyClaim.noteLabel")}
            required
            rows={4}
            maxLength={500}
            showCount
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("features:warrantyClaim.notePlaceholder")}
            suggestionsLabel={t("features:warrantyClaim.suggestionsLabel")}
            suggestions={t("features:warrantyClaim.suggestions", { returnObjects: true })}
            onSelectSuggestion={(val) => setNote(val)}
          />
          <FieldMeta helperText="Tối thiểu 10 ký tự." value={note} minLength={10} />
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
            {t("features:warrantyClaim.cancel")}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
          >
            <Send className="size-3.5" aria-hidden="true" />
            <span>{submitting ? t("common:loading", "Đang gửi...") : t("features:warrantyClaim.submit")}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default WarrantyClaimModal;
