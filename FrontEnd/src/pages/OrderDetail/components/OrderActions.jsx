import { XCircle as FiXCircle, CheckCircle2 as FiCheckCircle, SquarePen as FiEdit3, RotateCcw as FiRotateCcw, RefreshCcw as FiRefreshCcw, Printer as FiPrinter } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../../components/ui";
import { isWithinReturnWindow } from "../../../utils/constants";

const isWithin12Hours = (dateString) => {
  if (!dateString) return false;
  const requestedAt = new Date(dateString);
  const now = new Date();
  const diffHours = (now - requestedAt) / (1000 * 60 * 60);
  return diffHours <= 12;
};

const OrderActions = ({
  order,
  submitting,
  onOpenCancelModal,
  onConfirmReceipt,
  onOpenReviewModal,
  onOpenReturnModal,
  onRecallAllReturns,
  onPrintInvoice,
}) => {
  const { t } = useTranslation("orders");
  if (!order) return null;

  const hasReturnableItems =
    isWithinReturnWindow(order) &&
    order?.orderItems?.some(
    (item) => !item.returnStatus || item.returnStatus === "none",
  );

  const hasRecallableItems = order?.orderItems?.some(
    (item) =>
      item.returnStatus === "requested" &&
      isWithin12Hours(item.returnRequestedAt),
  );

  return (
    <div className="space-y-3 print:hidden">
      {order.status === "pending" && (
        <Button
          variant="destructive"
          className="w-full"
          size="lg"
          icon={FiXCircle}
          onClick={onOpenCancelModal}
          loading={submitting}
        >
          {t("orderDetail.cancelOrderBtn")}
        </Button>
      )}
      {order.status === "delivered" && (
        <Button
          variant="default"
          className="w-full"
          size="lg"
          icon={FiCheckCircle}
          onClick={onConfirmReceipt}
          loading={submitting}
        >
          {t("orderDetail.confirmReceivedBtn")}
        </Button>
      )}
      {["delivered", "completed"].includes(order.status) && (
        <>
          <Button
            variant="primary"
            className="w-full !rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-xl shadow-primary/20 bg-gradient-to-r from-primary to-violet-600 border-none h-12 cursor-pointer"
            size="lg"
            icon={FiEdit3}
            onClick={onOpenReviewModal}
          >
            {t("orderDetail.reviewOrderBtn")}
          </Button>
          {hasReturnableItems && (
            <Button
              variant="warning"
              className="w-full !rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] h-12 shadow-lg shadow-warning/20 border-none"
              size="lg"
              icon={FiRotateCcw}
              onClick={onOpenReturnModal}
            >
              {t("orderDetail.requestReturnBtn")}
            </Button>
          )}
          {hasRecallableItems && (
            <Button
              variant="destructive"
              className="w-full !rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] h-12"
              size="lg"
              icon={FiRefreshCcw}
              onClick={onRecallAllReturns}
              loading={submitting}
            >
              {t("orderDetail.withdrawAllReturnsBtn")}
            </Button>
          )}
        </>
      )}
      <Button
        variant="outline"
        className="w-full !rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] h-12 border-primary/20 text-primary hover:bg-primary/5 hover:border-primary/40 transition-all hover:scale-[1.01]"
        size="lg"
        icon={FiPrinter}
        onClick={onPrintInvoice}
      >
        {t("orderDetail.printInvoiceBtn")}
      </Button>
    </div>
  );
};

export default OrderActions;
