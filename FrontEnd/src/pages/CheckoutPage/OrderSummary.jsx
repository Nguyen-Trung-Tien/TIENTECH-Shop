import {
  Percent as FiPercent,
  Shield as FiShield,
  RefreshCw as FiRefreshCw,
  ArrowRight as FiArrowRight,
  CheckCircle2 as FiCheckCircle,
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
  onPlaceOrder,
  onPayPalCreateOrder,
  onPayPalApprove,
  paymentMethod = "COD",
  loading = false,
}) => {
  const { t } = useTranslation("checkout");
  const { defaultShippingFee, freeshipMinOrder } = useSystemSettings();
  const shippingFee = subtotal >= freeshipMinOrder ? 0 : defaultShippingFee;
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
    <div className="bg-white dark:bg-[#111c33] rounded-2xl p-5 sm:p-6 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700/70">
      <h2 className="text-base font-bold tracking-tight mb-5 pb-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-2.5">
        <span className="size-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
          <FiCheckCircle className="size-4" />
        </span>
        <span>{t("confirmPayment")}</span>
      </h2>

      <div className="space-y-3.5 mb-6">
        <div className="flex justify-between items-center text-sm text-slate-500 dark:text-slate-400 gap-2">
          <span>
            {t("subtotal")} ({t("itemsCount", { count: selectedItems.length })})
          </span>
          <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
            {subtotal.toLocaleString()}₫
          </span>
        </div>

        <div className="flex justify-between items-center text-sm text-slate-500 dark:text-slate-400 gap-2">
          <span>{t("shippingFee")}</span>
          <span
            className={`font-semibold tabular-nums ${
              shippingFee === 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-900 dark:text-white"
            }`}
          >
            {shippingFee === 0
              ? t("freeShipping")
              : `${shippingFee.toLocaleString()}₫`}
          </span>
        </div>

        {appliedVoucher && (
          <div className="flex justify-between items-center text-sm text-emerald-600 dark:text-emerald-400 gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <FiPercent className="size-3.5 shrink-0" />
              <span className="truncate font-medium">
                {t("discount")} ({appliedVoucher.code})
              </span>
            </span>
            <span className="font-semibold tabular-nums shrink-0">
              -{discountAmount.toLocaleString()}₫
            </span>
          </div>
        )}

        {pointsUsed > 0 && loyaltyDiscount > 0 && (
          <div className="flex justify-between items-center text-sm text-amber-600 dark:text-amber-400 gap-2">
            <span className="font-medium">
              {t("loyaltyDiscount", { points: pointsUsed.toLocaleString() })}
            </span>
            <span className="font-semibold tabular-nums shrink-0">
              -{loyaltyDiscount.toLocaleString()}₫
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex justify-between items-end gap-3 flex-wrap">
          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">
              {t("total")}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
              {total.toLocaleString()}₫
            </span>
          </div>
          {expectedEarnedPoints > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200/80 dark:border-amber-500/25 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {t("expectedPoints", { points: expectedEarnedPoints.toLocaleString() })}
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
            className="w-full h-12 rounded-xl font-semibold text-sm mb-5 bg-blue-600 hover:bg-blue-700 group flex items-center justify-center gap-2"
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
              <FiArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
            )}
          </Button>
        )}
      </div>

      {/* Trust Badges */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
            <FiShield className="size-4" />
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
            {t("trust.secure")}
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
            <FiRefreshCw className="size-4" />
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
            {t("trust.authentic")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default OrderSummary;
