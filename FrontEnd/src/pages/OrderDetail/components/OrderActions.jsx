import {
  XCircle as FiXCircle,
  CheckCircle2 as FiCheckCircle,
  SquarePen as FiEdit3,
  RotateCcw as FiRotateCcw,
  RefreshCcw as FiRefreshCcw,
  Printer as FiPrinter,
  ShoppingCart,
  ShieldCheck,
  LifeBuoy,
} from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";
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
  isAdmin = false,
  reordering = false,
  onOpenCancelModal,
  onConfirmReceipt,
  onOpenReviewModal,
  onOpenReturnModal,
  onRecallAllReturns,
  onPrintInvoice,
  onReorder,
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
    <div className="space-y-2.5 print:hidden">
      {order.status === "pending" && (
        <Button
          variant="destructive"
          className="w-full h-11 rounded-xl font-semibold text-sm"
          icon={FiXCircle}
          onClick={onOpenCancelModal}
          loading={submitting}
        >
          {t("orderDetail.cancelOrderBtn")}
        </Button>
      )}

      {order.status === "delivered" && (
        <Button
          variant="primary"
          className="w-full h-11 rounded-xl font-semibold text-sm bg-emerald-600 hover:bg-emerald-700"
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
            className="w-full h-11 rounded-xl font-semibold text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]"
            icon={FiEdit3}
            onClick={onOpenReviewModal}
          >
            {t("orderDetail.reviewOrderBtn")}
          </Button>
          {hasReturnableItems && (
            <Button
              variant="warning"
              className="w-full h-11 rounded-xl font-semibold text-sm"
              icon={FiRotateCcw}
              onClick={onOpenReturnModal}
            >
              {t("orderDetail.requestReturnBtn")}
            </Button>
          )}
          {hasRecallableItems && (
            <Button
              variant="destructive"
              className="w-full h-11 rounded-xl font-semibold text-sm"
              icon={FiRefreshCcw}
              onClick={onRecallAllReturns}
              loading={submitting}
            >
              {t("orderDetail.withdrawAllReturnsBtn")}
            </Button>
          )}
        </>
      )}

      {!isAdmin &&
        onReorder &&
        ["delivered", "completed", "cancelled"].includes(order.status) && (
          <Button
            variant="outline"
            className="w-full h-10 rounded-xl font-semibold text-xs"
            icon={ShoppingCart}
            loading={reordering}
            onClick={onReorder}
          >
            {t("orderDetail.reorderBtn")}
          </Button>
        )}

      <Button
        variant="outline"
        className="w-full h-10 rounded-xl font-semibold text-xs"
        icon={FiPrinter}
        onClick={onPrintInvoice}
      >
        {t("orderDetail.printInvoiceBtn")}
      </Button>

      {!isAdmin && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Link
            to="/warranty-lookup"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("orderDetail.warrantyShortcut")}</span>
          </Link>
          <Link
            to="/support-tickets"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <LifeBuoy className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("orderDetail.supportShortcut")}</span>
          </Link>
        </div>
      )}
    </div>
  );
};

export default OrderActions;
