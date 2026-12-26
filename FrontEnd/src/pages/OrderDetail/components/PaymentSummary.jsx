import {
  CreditCard as FiCreditCard,
  RefreshCcw as FiRefreshCcw,
  Truck as FiTruck,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { StatusBadge, Button } from "../../../components/ui";
import { paymentStatusMap } from "../../../utils/constants";
import { formatCurrency } from "../../../utils/format";

const PaymentSummary = ({
  order,
  onRepay,
  onChangeToCod,
  changingMethod = false,
}) => {
  const { t } = useTranslation("orders");
  if (!order) return null;

  const canChangePayment =
    order.paymentStatus === "unpaid" &&
    ["pending", "confirmed"].includes(order.status) &&
    order.paymentMethod?.toLowerCase() !== "cod";

  const itemsSubtotal = Array.isArray(order.orderItems)
    ? order.orderItems.reduce(
        (sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 1),
        0,
      )
    : Number(order.totalPrice || 0);
  const shippingFee = Number(order.shippingFee || 0);
  const discountAmount = Number(order.discountAmount || 0);
  const pointsDiscount = Number(order.pointsDiscount || 0);

  return (
    <div className="bg-[var(--surface-1)] p-5 sm:p-6 rounded-xl border border-[var(--border-subtle)] shadow-xs print:border print:shadow-none print:avoid-break">
      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] mb-4 pb-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
        <FiCreditCard className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
        <span>{t("orderDetail.paymentTitle")}</span>
      </h3>

      <div className="space-y-3 mb-5 text-xs sm:text-sm">
        <div className="flex justify-between items-center gap-2">
          <span className="text-[var(--text-secondary)]">
            {t("orderDetail.paymentMethod")}
          </span>
          <span className="text-[var(--text-primary)] uppercase font-bold font-mono">
            {order.paymentMethod}
          </span>
        </div>

        <div className="flex justify-between items-center gap-2">
          <span className="text-[var(--text-secondary)]">
            {t("orderDetail.paymentStatus")}
          </span>
          <StatusBadge map={paymentStatusMap} status={order.paymentStatus} />
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="flex justify-between items-center gap-2">
            <span className="text-[var(--text-secondary)]">
              {t("orderDetail.subtotalItems")}
            </span>
            <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
              {formatCurrency(itemsSubtotal)}
            </span>
          </div>

          <div className="flex justify-between items-center gap-2">
            <span className="text-[var(--text-secondary)]">
              {t("orderDetail.shippingFee")}
            </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                shippingFee <= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {shippingFee <= 0
                ? t("orderDetail.freeShipping")
                : formatCurrency(shippingFee)}
            </span>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-semibold gap-2">
              <span>{t("orderDetail.discount")}</span>
              <span className="font-mono tabular-nums">
                -{formatCurrency(discountAmount)}
              </span>
            </div>
          )}

          {pointsDiscount > 0 && (
            <div className="flex justify-between items-center text-amber-600 dark:text-amber-400 font-semibold gap-2">
              <span>{t("orderDetail.loyaltyDiscount")}</span>
              <span className="font-mono tabular-nums">
                -{formatCurrency(pointsDiscount)}
              </span>
            </div>
          )}

          {order.installmentPlan && (
            <div className="flex justify-between items-center text-xs text-[var(--text-secondary)] gap-2">
              <span>{t("orderDetail.installmentPlan")}</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {typeof order.installmentPlan === "string"
                  ? order.installmentPlan
                  : `${order.installmentPlan.months || 6}m`}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-[var(--border-subtle)] flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
          {t("orderDetail.totalPayment")}
        </span>
        <span className="text-2xl font-extrabold font-mono tracking-tight text-[var(--accent-primary)] tabular-nums">
          {formatCurrency(order.totalPrice)}
        </span>
      </div>

      {canChangePayment && (
        <div className="space-y-2.5 mt-5 print:hidden">
          {order.paymentMethod?.toUpperCase() === "VNPAY" && onRepay && (
            <Button
              variant="primary"
              className="w-full h-11 rounded-xl"
              icon={FiRefreshCcw}
              onClick={onRepay}
            >
              {t("orderDetail.retryVnpayBtn")}
            </Button>
          )}

          {onChangeToCod && (
            <Button
              variant="outline"
              className="w-full h-10 rounded-xl text-xs font-semibold"
              icon={FiTruck}
              loading={changingMethod}
              disabled={changingMethod}
              onClick={onChangeToCod}
            >
              {t("orderDetail.switchToCodBtn")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentSummary;
