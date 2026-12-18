import {
  Percent as FiPercent,
  Shield as FiShield,
  RefreshCw as FiRefreshCw,
  ArrowRight as FiArrowRight,
  CheckCircle2 as FiCheckCircle,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { PayPalButtons } from "@paypal/react-paypal-js";
import { Button } from "../../components/ui/Button";
import { useSystemSettings } from "../../context/useSystemSettings";
import { calculatePointsEarned } from "../../utils/loyaltyHelper";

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
    <div className="bg-white dark:bg-dark-surface rounded-[32px] p-6 sm:p-8 text-gray-900 dark:text-white shadow-xl border border-gray-200 dark:border-dark-border overflow-hidden relative">
      <div className="absolute top-0 right-0 size-32 bg-primary/10 blur-3xl rounded-full -mr-16 -mt-16" />

      <h2 className="text-lg sm:text-xl font-black uppercase tracking-widest mb-6 sm:mb-8 flex items-center gap-3 relative z-10">
        <FiCheckCircle className="size-5 text-primary shrink-0" />
        <span>{t("confirmPayment")}</span>
      </h2>

      <div className="space-y-4 sm:space-y-5 mb-6 sm:mb-8 relative z-10">
        <div className="flex justify-between items-center text-gray-500 dark:text-dark-text-secondary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider">
            {t("subtotal")} ({t("itemsCount", { count: selectedItems.length })})
          </span>
          <span className="font-black text-gray-900 dark:text-white font-mono">
            {subtotal.toLocaleString()}₫
          </span>
        </div>

        <div className="flex justify-between items-center text-gray-500 dark:text-dark-text-secondary gap-2">
          <span className="text-xs font-bold uppercase tracking-wider">
            {t("shippingFee")}
          </span>
          <span className="font-black text-emerald-500 font-mono">
            {shippingFee === 0
              ? t("freeShipping")
              : `${shippingFee.toLocaleString()}₫`}
          </span>
        </div>

        {appliedVoucher && (
          <div className="flex justify-between items-center text-emerald-500 gap-2">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 min-w-0">
              <FiPercent className="size-3.5 shrink-0" />
              <span className="truncate">
                {t("discount")} ({appliedVoucher.code})
              </span>
            </span>
            <span className="font-black font-mono shrink-0">
              -{discountAmount.toLocaleString()}₫
            </span>
          </div>
        )}

        {pointsUsed > 0 && loyaltyDiscount > 0 && (
          <div className="flex justify-between items-center text-amber-600 dark:text-amber-400 gap-2">
            <span className="text-xs font-bold uppercase tracking-wider">
              {t("loyaltyDiscount", { points: pointsUsed.toLocaleString() })}
            </span>
            <span className="font-black font-mono shrink-0">
              -{loyaltyDiscount.toLocaleString()}₫
            </span>
          </div>
        )}

        <div className="pt-6 border-t border-gray-200 dark:border-dark-border flex justify-between items-end gap-3 flex-wrap">
          <div>
            <span className="block text-[10px] font-black text-gray-400 dark:text-dark-text-secondary uppercase tracking-[0.2em] mb-1">
              {t("total")}
            </span>
            <span className="text-3xl sm:text-4xl font-black text-primary tracking-tighter font-mono">
              {total.toLocaleString()}₫
            </span>
          </div>
          {expectedEarnedPoints > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-[10px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-wider">
              {t("expectedPoints", { points: expectedEarnedPoints.toLocaleString() })}
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10">
        {paymentMethod === "PAYPAL" ? (
          <div className="mt-4">
            <PayPalButtons
              style={{ layout: "vertical", shape: "pill", color: "blue" }}
              forceReRender={[
                total,
                appliedVoucher?.code || "",
                pointsUsed,
                selectedItems.length,
              ]}
              disabled={selectedItems.length === 0 || loading}
              createOrder={() => onPayPalCreateOrder?.()}
              onApprove={onPayPalApprove}
            />
          </div>
        ) : (
          <Button
            type="button"
            variant="default"
            className="w-full h-14 sm:h-16 rounded-2xl font-black text-sm tracking-[0.15em] mb-6 sm:mb-8 group shadow-xl shadow-primary/20"
            onClick={onPlaceOrder}
            loading={loading}
            disabled={selectedItems.length === 0 || loading}
          >
            {loading
              ? t("placingOrder")
              : paymentMethod === "VNPAY"
                ? t("payVnpay")
                : t("placeOrder")}
            {!loading && (
              <FiArrowRight className="size-4 ml-2 group-hover:translate-x-1 transition-transform" />
            )}
          </Button>
        )}
      </div>

      {/* Trust Badges */}
      <div className="grid grid-cols-2 gap-4 pt-6 border-t border-gray-200 dark:border-dark-border relative z-10">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-gray-100 dark:bg-dark-bg flex items-center justify-center text-gray-500 shrink-0">
            <FiShield size={14} />
          </div>
          <span className="text-[9px] font-bold text-gray-400 dark:text-dark-text-secondary uppercase tracking-widest leading-tight">
            {t("trust.secure")}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-gray-100 dark:bg-dark-bg flex items-center justify-center text-gray-500 shrink-0">
            <FiRefreshCw size={14} />
          </div>
          <span className="text-[9px] font-bold text-gray-400 dark:text-dark-text-secondary uppercase tracking-widest leading-tight">
            {t("trust.authentic")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default OrderSummary;
