import { useTranslation } from "react-i18next";
import React from "react";
import { Trash2, CheckCircle2, XCircle, Ban } from "lucide-react";
import { Modal, Button, ConfirmModal } from "../../../../components/ui";
import { formatOrderCurrency } from "../hooks/useAdminOrders";

const OrderActionModals = ({
  confirmModal,
  setConfirmModal,
  isDeleting,
  onClose,
  onConfirmAction,
}) => {
  const { t } = useTranslation("admin");
  return (
    <>
      <ConfirmModal
        isOpen={confirmModal.show && confirmModal.type === "delete"}
        onClose={onClose}
        onConfirm={() => onConfirmAction("delete")}
        title={t("ordersUi.confirmDeleteTitle")}
        message={t("ordersUi.confirmDeleteMsg", { code: confirmModal.orderCode || `DH${confirmModal.orderId}` })}
        confirmText={t("ordersUi.confirmDeleteBtn")}
        variant="danger"
        icon={Trash2}
        iconClassName="bg-rose-50 text-rose-500"
        loading={isDeleting}
      />

      <ConfirmModal
        isOpen={confirmModal.show && confirmModal.type === "approve_cancel"}
        onClose={onClose}
        onConfirm={() => onConfirmAction("approve_cancel")}
        title={t("ordersUi.confirmApproveCancelTitle")}
        message={t("ordersUi.confirmApproveCancelMsg", { code: confirmModal.orderCode })}
        confirmText={t("ordersUi.confirmApproveCancelBtn")}
        variant="danger"
        icon={CheckCircle2}
        loading={isDeleting}
      >
        <div className="w-full bg-slate-50 dark:bg-dark-bg/60 p-3 rounded-xl border border-slate-200 dark:border-dark-border text-left mb-2">
          <p className="text-[10px] font-black uppercase text-slate-400 dark:text-dark-text-secondary tracking-wider mb-1">
            {t("ordersUi.customerReasonHeader")}
          </p>
          <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold italic break-words [overflow-wrap:anywhere]">
            &ldquo;{confirmModal.order?.cancelReason || t("ordersUi.noCustomerReason")}&rdquo;
          </p>
        </div>
      </ConfirmModal>

      <ConfirmModal
        isOpen={confirmModal.show && confirmModal.type === "reject_cancel"}
        onClose={onClose}
        onConfirm={() => onConfirmAction("reject_cancel")}
        title={t("ordersUi.confirmRejectCancelTitle")}
        message={t("ordersUi.confirmRejectCancelMsg", { code: confirmModal.orderCode })}
        confirmText={t("ordersUi.confirmRejectCancelBtn")}
        variant="primary"
        icon={XCircle}
        loading={isDeleting}
      >
        <div className="w-full text-left space-y-1.5 mb-2">
          <label className="text-[10px] font-black uppercase text-slate-400 dark:text-dark-text-secondary tracking-wider block">
            {t("ordersUi.rejectNoteHeader")}
          </label>
          <input
            type="text"
            placeholder={t("ordersUi.rejectNotePlaceholder")}
            value={confirmModal.reason || ""}
            onChange={(e) =>
              setConfirmModal((prev) => ({ ...prev, reason: e.target.value }))
            }
            className="w-full bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border rounded-xl p-2.5 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </ConfirmModal>

      <ConfirmModal
        isOpen={confirmModal.show && confirmModal.type === "admin_cancel"}
        onClose={onClose}
        onConfirm={() => onConfirmAction("admin_cancel")}
        title={t("ordersUi.adminCancelTitle", { code: confirmModal.orderCode })}
        message={t("ordersUi.adminCancelMsg")}
        confirmText={t("ordersUi.adminCancelBtn")}
        variant="danger"
        icon={Ban}
        loading={isDeleting}
      >
        <div className="w-full text-left space-y-1.5 mb-2">
          <label className="text-[10px] font-black uppercase text-rose-500 tracking-wider block">
            {t("ordersUi.adminCancelReasonHeader")}
          </label>
          <textarea
            rows={2}
            placeholder={t("ordersUi.adminCancelPlaceholder")}
            value={confirmModal.reason || ""}
            onChange={(e) =>
              setConfirmModal((prev) => ({ ...prev, reason: e.target.value }))
            }
            className="w-full bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border rounded-xl p-2.5 text-xs text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20"
          />
        </div>
      </ConfirmModal>

      <Modal
        isOpen={Boolean(confirmModal.show && confirmModal.type === "process_return")}
        onClose={onClose}
        size="md"
        title={t("ordersUi.handleReturnTitle", { code: confirmModal.orderCode })}
        subtitle={t("ordersUi.handleReturnSub")}
        footer={
          <div className="flex gap-2.5 w-full">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => onConfirmAction("reject_return")}
              className="flex-1 h-11 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/40 hover:bg-rose-600 hover:text-white"
              icon={<XCircle className="size-4" />}
            >
              {t("ordersUi.rejectReturnBtn")}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={isDeleting}
              onClick={() => onConfirmAction("approve_return")}
              className="flex-1 h-11 bg-emerald-600 hover:bg-emerald-700 text-white"
              icon={<CheckCircle2 className="size-4" />}
            >
              {t("ordersUi.approveReturnRestockBtn")}
            </Button>
          </div>
        }
      >
        <div className="space-y-2.5 max-h-[50vh] overflow-y-auto custom-scrollbar">
          {confirmModal.order?.orderItems
            ?.filter((item) => item.returnStatus === "requested")
            ?.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-slate-50 dark:bg-dark-bg/60 rounded-2xl border border-slate-100 dark:border-dark-border flex items-start gap-3"
              >
                <div className="size-11 bg-white dark:bg-dark-surface rounded-xl p-1 border border-slate-100 dark:border-dark-border shrink-0 overflow-hidden">
                  <img
                    src={item.image}
                    alt=""
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.productName}
                  </p>
                  <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                    SL: <span className="text-primary font-black">x{item.quantity}</span>{" "}
                    • {formatOrderCurrency(item.price)}
                  </p>
                  <p className="text-[10px] text-amber-700 dark:text-amber-300 font-medium italic mt-1.5 bg-amber-50 dark:bg-amber-950/40 p-2 rounded-lg border border-amber-200/60 dark:border-amber-900/30 break-words [overflow-wrap:anywhere]">
                    {t("ordersUi.reasonWithText", { reason: item.returnReason || t("ordersUi.noReturnReason") })}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </Modal>
    </>
  );
};

export default OrderActionModals;
