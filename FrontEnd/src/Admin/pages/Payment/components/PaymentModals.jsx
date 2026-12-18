import { useTranslation } from "react-i18next";
import React, { useState, useEffect } from "react";
import { Printer, AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import {
  STATUS_LABELS,
  METHOD_BADGE,
  formatPaymentTxnCode,
} from "./paymentConstants";
import {
  Modal,
  ConfirmModal,
  Button,
  Textarea,
  Input,
  Badge,
} from "../../../../components/ui";

const PaymentModals = ({
  selectedPayment,
  onCloseDetail,
  onRefundFromDetail,
  actionModal,
  onCloseActionModal,
  onConfirmAction,
  isRefundAction,
  isCompleteAction,
  actionLoading = false,
}) => {
  const { t } = useTranslation("admin");
  const [refundNote, setRefundNote] = useState("");
  const [transactionCodeInput, setTransactionCodeInput] = useState("");

  useEffect(() => {
    if (actionModal?.show) {
      setRefundNote("");
      setTransactionCodeInput("");
    }
  }, [actionModal?.show, actionModal?.paymentId, actionModal?.actionType]);
  const getBadgeVariant = (status) => {
    switch (status) {
      case "completed":
        return "success";
      case "pending":
        return "warning";
      case "failed":
        return "danger";
      case "refunded":
        return "neutral";
      default:
        return "secondary";
    }
  };

  return (
    <>
      {/* Transaction Receipt Modal */}
      <Modal
        isOpen={Boolean(selectedPayment)}
        onClose={onCloseDetail}
        size="2xl"
        title={
          selectedPayment
            ? t("payments.receiptTitleWithCode", { code: selectedPayment.order?.orderCode || selectedPayment.id })
            : t("payments.receiptTitle")
        }
        subtitle={t("payments.receiptSubtitle")}
        className="print:p-0"
        bodyClassName="p-0"
      >
        {selectedPayment && (
          <div className="flex flex-col">
            <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6 overflow-y-auto custom-scrollbar">
              <div className="space-y-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  {t("payments.modal.customer")}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-dark-text-primary break-words [overflow-wrap:anywhere]">
                  {selectedPayment.user?.username || "—"}
                </p>
              </div>

              <div className="space-y-1 sm:text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  {t("payments.modal.amount")}
                </p>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {Number(selectedPayment.amount).toLocaleString("vi-VN")} ₫
                </p>
              </div>

              <div className="space-y-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  Email
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-dark-text-primary break-words [overflow-wrap:anywhere]">
                  {selectedPayment.user?.email || "—"}
                </p>
              </div>

              <div className="space-y-1 sm:text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  {t("payments.modal.method")}
                </p>
                <span
                  className={`inline-flex px-3 py-1 rounded-lg text-[10px] font-black uppercase border ${METHOD_BADGE[selectedPayment.method] || ""}`}
                >
                  {selectedPayment.method}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  {t("payments.modal.status")}
                </p>
                <Badge
                  variant={getBadgeVariant(selectedPayment.status)}
                  size="md"
                  className="font-black uppercase tracking-wider"
                >
                  {STATUS_LABELS[selectedPayment.status]?.textKey ? t(STATUS_LABELS[selectedPayment.status].textKey) : STATUS_LABELS[selectedPayment.status]?.text || selectedPayment.status}
                </Badge>
              </div>

              <div className="space-y-1 sm:text-right">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  {t("payments.modal.createdAt")}
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-dark-text-primary">
                  {new Date(selectedPayment.createdAt).toLocaleString("vi-VN")}
                </p>
              </div>

              <div className="sm:col-span-2 space-y-1 pt-4 border-t border-slate-100 dark:border-dark-border min-w-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
                  {t("payments.modal.transactionId")}
                </p>
                <p className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-3 py-2 rounded-xl break-all">
                  {formatPaymentTxnCode(selectedPayment)}
                </p>
              </div>

              {selectedPayment.status === "refunded" && (
                <div className="sm:col-span-2 space-y-1.5 pt-4 border-t border-slate-100 dark:border-dark-border min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest text-rose-500 flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-rose-500 animate-pulse" />
                    {t("payments.modal.refundNote")}
                  </p>
                  <div className="p-3 bg-rose-50/70 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/30 rounded-xl">
                    <p className="text-xs font-bold text-rose-700 dark:text-rose-300 italic break-words [overflow-wrap:anywhere]">
                      &ldquo;{selectedPayment.refundNote || selectedPayment.note || t("payments.noNote")}&rdquo;
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6 bg-slate-50 dark:bg-dark-bg border-t border-slate-100 dark:border-dark-border flex items-center justify-between gap-3 print:hidden">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<Printer className="size-4" />}
                onClick={() => window.print()}
              >
                {t("payments.printReceipt")}
              </Button>

              <div className="flex items-center gap-3">
                {selectedPayment.status === "completed" && (
                  <Button
                    type="button"
                    variant="warning"
                    size="sm"
                    onClick={() => onRefundFromDetail(selectedPayment.id)}
                  >
                    {t("payments.modal.refundBtn")}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={onCloseDetail}
                >
                  {t("payments.modal.closeBtn")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Unified Action Confirm Modal */}
      <ConfirmModal
        isOpen={Boolean(actionModal?.show)}
        onClose={onCloseActionModal}
        onConfirm={() => onConfirmAction({ refundNote, transactionCodeInput })}
        variant={isRefundAction ? "danger" : isCompleteAction ? "success" : "danger"}
        icon={
          isRefundAction
            ? AlertTriangle
            : isCompleteAction
              ? CheckCircle2
              : Trash2
        }
        title={
          isRefundAction
            ? t("payments.confirmRefundTitle")
            : isCompleteAction
              ? t("payments.confirmCompleteTitle")
              : t("payments.confirmDeleteTitle")
        }
        message={actionModal?.message}
        confirmText={
          isRefundAction
            ? t("payments.refund")
            : isCompleteAction
              ? t("payments.completeBtn")
              : t("payments.deleteBtn")
        }
        cancelText={t("payments.close")}
        loading={actionLoading}
        isLoading={actionLoading}
        confirmDisabled={isRefundAction && !refundNote?.trim()}
      >
        {isRefundAction && (
          <div className="w-full text-left space-y-1.5 mt-2">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-dark-text-secondary">
              {t("payments.refundReasonLabel")} <span className="text-rose-500">*</span>
            </label>
            <Textarea
              value={refundNote}
              onChange={(e) => setRefundNote(e.target.value)}
              placeholder={t("payments.refundReasonPlaceholder")}
              rows={3}
              required
              className="text-xs"
            />
          </div>
        )}

        {isCompleteAction && (
          <div className="w-full text-left space-y-1.5 mt-2">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-dark-text-secondary">
              {t("payments.txIdOptionalLabel")}
            </label>
            <Input
              type="text"
              value={transactionCodeInput}
              onChange={(e) => setTransactionCodeInput(e.target.value)}
              placeholder={t("payments.txIdOptionalPlaceholder")}
              className="text-xs"
            />
          </div>
        )}
      </ConfirmModal>
    </>
  );
};

export default PaymentModals;
