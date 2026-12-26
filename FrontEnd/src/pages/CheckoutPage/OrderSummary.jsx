import {
  Percent as FiPercent,
  Shield as FiShield,
  RefreshCw as FiRefreshCw,
  ArrowRight as FiArrowRight,
  CheckCircle2 as FiCheckCircle,
  Truck,
} from "lucide-react";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PayPalButtons, usePayPalScriptReducer } from "@paypal/react-paypal-js";
import { Button } from "../../components/ui/Button";
import { appConfig } from "../../config/runtimeConfig";
import { useSystemSettings } from "../../context/useSystemSettings";
import { calculatePointsEarned } from "../../utils/loyaltyHelper";

const DeferredPayPalButtons = ({
  total,
  appliedVoucherCode,
  pointsUsed,
  selectedCount,
  disabled,
  onPayPalCreateOrder,
  onPayPalApprove,
}) => {
  const [{ isInitial }, dispatch] = usePayPalScriptReducer();

  useEffect(() => {
    if (isInitial && appConfig.paypalClientId) {
      dispatch({ type: "setLoadingStatus", value: "pending" });
    }
  }, [isInitial, dispatch]);

  if (!appConfig.paypalClientId) {
    return null;
  }

  return (
    <PayPalButtons
      style={{ layout: "vertical", shape: "rect", color: "blue" }}
      forceReRender={[total, appliedVoucherCode, pointsUsed, selectedCount]}
      disabled={disabled}
      createOrder={() => onPayPalCreateOrder?.()}
      onApprove={onPayPalApprove}
    />
  );
};

const OrderSummary = ({
  selectedItems = [],
  subtotal = 0,
  appliedVoucher = null,
  pointsUsed = 0,
  pointsDiscount = 0,
  shippingQuote = null,
  shippingLoading = false,
  onPlaceOrder,
  onPayPalCreateOrder,
  onPayPalApprove,
  paymentMethod = "COD",
  loading = false,
}) => {
  const { t, i18n } = useTranslation("checkout");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const { defaultShippingFee, freeshipMinOrder } = useSystemSettings();

  const shippingFee = shippingQuote
    ? shippingQuote.isFreeShip
      ? 0
      : Math.max(0, Number(shippingQuote.fee || 0))
    : subtotal >= freeshipMinOrder
      ? 0
      : Number(defaultShippingFee || 0);

  const discountAmount = appliedVoucher
    ? Number(appliedVoucher.discountAmount)
    : 0;
  const loyaltyDiscount = Math.max(0, Number(pointsDiscount) || 0);
  const total = Math.max(
    0,
    subtotal + shippingFee - discountAmount - loyaltyDiscount,
  );
  const expectedEarnedPoints = calculatePointsEarned(total);

  return (
    <div className="bg-[var(--surface-1)] rounded-xl p-5 sm:p-6 text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs">
      <h2 className="text-base font-bold tracking-tight mb-5 pb-3.5 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
        <span className="size-8 rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          <FiCheckCircle className="size-4" aria-hidden="true" />
        </span>
        <span>{t("confirmPayment")}</span>
      </h2>

      <div className="space-y-3.5 mb-6">
        <div className="flex justify-between items-center text-sm text-[var(--text-secondary)] gap-2">
          <span>
            {t("subtotal")} ({t("itemsCount", { count: selectedItems.length })})
          </span>
          <span className="font-semibold font-mono text-[var(--text-primary)] tabular-nums">
            {subtotal.toLocaleString(numLocale)}₫
          </span>
        </div>

        <div className="flex justify-between items-start text-sm text-[var(--text-secondary)] gap-2">
          <div className="min-w-0">
            <span className="block">{t("shippingFee")}</span>
            {shippingQuote?.provider && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-muted)] uppercase mt-0.5">
                <Truck className="size-3 shrink-0" aria-hidden="true" />
                {shippingQuote.provider}
                {shippingQuote.estimatedDays
                  ? ` · ${t("shipping.etaDays", { days: shippingQuote.estimatedDays })}`
                  : ""}
              </span>
            )}
          </div>
          <span
            className={`font-semibold font-mono tabular-nums shrink-0 ${
              shippingLoading
                ? "text-[var(--text-muted)]"
                : shippingFee === 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-[var(--text-primary)]"
            }`}
          >
            {shippingLoading
              ? "..."
              : shippingFee === 0
                ? t("freeShipping")
                : `${shippingFee.toLocaleString(numLocale)}₫`}
          </span>
        </div>

        {appliedVoucher && (
          <div className="flex justify-between items-center text-sm text-emerald-600 dark:text-emerald-400 gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <FiPercent className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate font-medium">
                {t("discount")} ({appliedVoucher.code})
              </span>
            </span>
            <span className="font-semibold font-mono tabular-nums shrink-0">
              -{discountAmount.toLocaleString(numLocale)}₫
            </span>
          </div>
        )}

        {pointsUsed > 0 && loyaltyDiscount > 0 && (
          <div className="flex justify-between items-center text-sm text-amber-600 dark:text-amber-400 gap-2">
            <span className="font-medium">
              {t("loyaltyDiscount", { points: pointsUsed.toLocaleString(numLocale) })}
            </span>
            <span className="font-semibold font-mono tabular-nums shrink-0">
              -{loyaltyDiscount.toLocaleString(numLocale)}₫
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-[var(--border-subtle)] flex justify-between items-end gap-3 flex-wrap">
          <div>
            <span className="block text-xs font-medium text-[var(--text-muted)] mb-0.5">
              {t("total")}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[var(--accent-primary)] tracking-tight tabular-nums">
              {total.toLocaleString(numLocale)}₫
            </span>
          </div>
          {expectedEarnedPoints > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] font-semibold font-mono text-amber-700 dark:text-amber-300">
              {t("expectedPoints", { points: expectedEarnedPoints.toLocaleString(numLocale) })}
            </span>
          )}
        </div>
      </div>

      <div>
        {paymentMethod === "PAYPAL" ? (
          <div className="mb-5">
            <DeferredPayPalButtons
              total={total}
              appliedVoucherCode={appliedVoucher?.code || ""}
              pointsUsed={pointsUsed}
              selectedCount={selectedItems.length}
              disabled={selectedItems.length === 0 || loading}
              onPayPalCreateOrder={onPayPalCreateOrder}
              onPayPalApprove={onPayPalApprove}
            />
          </div>
        ) : (
          <Button
            type="button"
            variant="primary"
            className="w-full h-12 rounded-xl font-semibold text-sm mb-5 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] group flex items-center justify-center gap-2"
            onClick={onPlaceOrder}
            loading={loading}
            disabled={selectedItems.length === 0 || loading}
          >
            <span>
              {loading
                ? t("placingOrder")
                : paymentMethod === "VNPAY"
                  ? t("payVnpay")
                  : t("placeOrder")}
            </span>
            {!loading && (
              <FiArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            )}
          </Button>
        )}
      </div>

      {/* Trust Badges */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <FiShield className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight">
            {t("trust.secure")}
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <FiRefreshCw className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight">
            {t("trust.authentic")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default OrderSummary;
