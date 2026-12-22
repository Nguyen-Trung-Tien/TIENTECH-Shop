import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, ExternalLink, CheckCircle2 } from "lucide-react";
import Modal from "../ui/Modal";
import { Button, Input, AlertBanner } from "../ui";
import { requestInvoiceApi } from "../../api/invoiceApi";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";

export const InvoiceRequestModal = ({
  open,
  onClose,
  orderId,
  existingInvoice = null,
  onSubmitted,
}) => {
  const { t } = useTranslation("orders");
  const [companyName, setCompanyName] = useState(existingInvoice?.companyName || "");
  const [taxCode, setTaxCode] = useState(existingInvoice?.taxCode || "");
  const [companyAddress, setCompanyAddress] = useState(existingInvoice?.companyAddress || "");
  const [invoiceEmail, setInvoiceEmail] = useState(existingInvoice?.invoiceEmail || "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setCompanyName(existingInvoice?.companyName || "");
      setTaxCode(existingInvoice?.taxCode || "");
      setCompanyAddress(existingInvoice?.companyAddress || "");
      setInvoiceEmail(existingInvoice?.invoiceEmail || "");
      setError("");
    }
  }, [open, existingInvoice]);

  const isIssued = existingInvoice?.status === "issued";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!companyName.trim() || !taxCode.trim() || !companyAddress.trim() || !invoiceEmail.trim()) {
      setError(t("vatInvoices.modal.errorRequired"));
      return;
    }
    if (!/^[0-9]{10}(-[0-9]{3})?$/.test(taxCode.trim())) {
      setError(t("vatInvoices.modal.errorTaxCode"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invoiceEmail.trim())) {
      setError(t("vatInvoices.modal.errorEmail"));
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
        showSuccessToast(t("vatInvoices.modal.successToast"));
        onSubmitted?.(res?.data || null);
        onClose?.();
      } else {
        setError(res?.errMessage || t("vatInvoices.modal.errorGeneric"));
      }
    } catch (err) {
      const msg = err?.response?.data?.errMessage || t("vatInvoices.modal.errorGeneric");
      setError(msg);
      showErrorToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={open} onClose={onClose} title={t("vatInvoices.modal.title")} size="lg">
      <div className="space-y-4">
        {isIssued ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 text-sm font-semibold">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>{t("vatInvoices.modal.issuedTitle")}</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {existingInvoice.companyName} — {t("vatInvoices.taxCode")}: {existingInvoice.taxCode}
            </p>
            {existingInvoice.invoiceUrl && (
              <a
                href={existingInvoice.invoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span>{t("vatInvoices.modal.downloadPdf")}</span>
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {existingInvoice?.status === "rejected" && existingInvoice?.rejectReason && (
              <AlertBanner
                variant="error"
                message={`${t("vatInvoices.modal.rejectedPrefix")} ${existingInvoice.rejectReason}`}
              />
            )}

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                {t("vatInvoices.modal.companyNameLabel")}
              </label>
              <Input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={t("vatInvoices.modal.companyNamePlaceholder")}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                {t("vatInvoices.modal.taxCodeLabel")}
              </label>
              <Input
                type="text"
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
                placeholder={t("vatInvoices.modal.taxCodePlaceholder")}
                className="font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                {t("vatInvoices.modal.companyAddressLabel")}
              </label>
              <Input
                type="text"
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                placeholder={t("vatInvoices.modal.companyAddressPlaceholder")}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-primary)]">
                {t("vatInvoices.modal.invoiceEmailLabel")}
              </label>
              <Input
                type="email"
                value={invoiceEmail}
                onChange={(e) => setInvoiceEmail(e.target.value)}
                placeholder={t("vatInvoices.modal.invoiceEmailPlaceholder")}
              />
            </div>

            {error && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                {t("vatInvoices.modal.close")}
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={submitting}
                disabled={submitting}
                className="inline-flex items-center gap-1.5"
              >
                <FileText className="size-3.5" aria-hidden="true" />
                <span>
                  {submitting
                    ? t("vatInvoices.modal.submitting")
                    : t("vatInvoices.modal.submit")}
                </span>
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};

export default InvoiceRequestModal;
