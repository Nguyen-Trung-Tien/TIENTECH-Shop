import React, { useState } from "react";
import { FileText, ExternalLink, AlertCircle, CheckCircle2 } from "lucide-react";
import Modal from "../ui/Modal";
import { requestInvoiceApi } from "../../api/invoiceApi";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";

export const InvoiceRequestModal = ({
  open,
  onClose,
  orderId,
  existingInvoice = null,
  onSubmitted,
}) => {
  const [companyName, setCompanyName] = useState(existingInvoice?.companyName || "");
  const [taxCode, setTaxCode] = useState(existingInvoice?.taxCode || "");
  const [companyAddress, setCompanyAddress] = useState(existingInvoice?.companyAddress || "");
  const [invoiceEmail, setInvoiceEmail] = useState(existingInvoice?.invoiceEmail || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isIssued = existingInvoice?.status === "issued";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!companyName.trim() || !taxCode.trim() || !companyAddress.trim() || !invoiceEmail.trim()) {
      setError("Vui lòng điền đầy đủ thông tin xuất hóa đơn VAT.");
      return;
    }
    if (!/^[0-9]{10}(-[0-9]{3})?$/.test(taxCode.trim())) {
      setError("Mã số thuế không hợp lệ (10 hoặc 13 chữ số, ví dụ 0123456789).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invoiceEmail.trim())) {
      setError("Email nhận hóa đơn không hợp lệ.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestInvoiceApi({
        orderId,
        companyName: companyName.trim(),
        taxCode: taxCode.trim(),
        companyAddress: companyAddress.trim(),
        invoiceEmail: invoiceEmail.trim(),
      });
      if (res?.errCode === 0 || res?.success) {
        showSuccessToast("Đã gửi yêu cầu xuất hóa đơn VAT.");
        onSubmitted?.(res?.data || null);
        onClose?.();
      } else {
        setError(res?.errMessage || "Không thể gửi yêu cầu xuất hóa đơn.");
      }
    } catch (err) {
      const msg = err?.response?.data?.errMessage || "Không thể gửi yêu cầu xuất hóa đơn.";
      setError(msg);
      showErrorToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} title="Yêu cầu xuất hóa đơn VAT" size="lg">
      <div className="space-y-4">
        {isIssued ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm font-semibold">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>Hóa đơn điện tử đã được phát hành</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {existingInvoice.companyName} — MST: {existingInvoice.taxCode}
            </p>
            {existingInvoice.invoiceUrl && (
              <a
                href={existingInvoice.invoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span>Tải hóa đơn PDF</span>
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {existingInvoice?.status === "rejected" && existingInvoice?.rejectReason && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>Yêu cầu trước bị từ chối: {existingInvoice.rejectReason}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Tên công ty / đơn vị *
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Công ty TNHH ABC"
                className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Mã số thuế *
              </label>
              <input
                type="text"
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
                placeholder="0123456789"
                className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Địa chỉ đăng ký kinh doanh *
              </label>
              <input
                type="text"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                placeholder="Số 1 Đường ABC, Quận 1, TP.HCM"
                className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                Email nhận hóa đơn *
              </label>
              <input
                type="email"
                value={invoiceEmail}
                onChange={(e) => setInvoiceEmail(e.target.value)}
                placeholder="ketoan@congty.vn"
                className="w-full h-10 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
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
                <FileText className="size-3.5" aria-hidden="true" />
                <span>{submitting ? "Đang gửi..." : "Gửi yêu cầu"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

export default InvoiceRequestModal;
