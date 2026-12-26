import {
  Percent as FiPercent,
  Shield as FiShield,
  RefreshCw as FiRefreshCw,
  ArrowRight as FiArrowRight,
  CheckCircle2 as FiCheckCircle,
  Award,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";
import { useSystemSettings } from "../../context/useSystemSettings";
import { calculatePointsEarned } from "../../utils/loyaltyHelper";

/**
 * Clean Precision Tech OrderSummary Component (Cart)
 */
const OrderSummary = ({
  items = [],
  subtotal = 0,
  onCheckout,
  appliedVoucher = null,
  voucherSection = null,
  isCheckoutPage = false,
  loading = false,
}) => {
  const { t, i18n } = useTranslation("checkout");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const { defaultShippingFee, freeshipMinOrder } = useSystemSettings();
  const baseShippingFee = Number(defaultShippingFee || 0);
  const shippingFee = subtotal >= freeshipMinOrder || subtotal === 0 ? 0 : baseShippingFee;
  const discountAmount = appliedVoucher
    ? Number(appliedVoucher.discountAmount || 0)
    : 0;
  const total = Math.max(0, subtotal + shippingFee - discountAmount);
  const savedAmount =
    discountAmount + (subtotal > 0 && shippingFee === 0 ? baseShippingFee : 0);
  const expectedPoints = calculatePointsEarned(total);

  return (
    <div className="bg-[var(--surface-1)] rounded-xl p-5 sm:p-6 text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs space-y-5">
      <h2 className="text-base font-bold tracking-tight pb-3.5 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
        <span className="size-8 rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          <FiCheckCircle className="size-4" aria-hidden="true" />
        </span>
        <span>{t("cartSummary.title")}</span>
      </h2>

      {voucherSection && (
        <div className="pb-4 border-b border-[var(--border-subtle)]">
          {voucherSection}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex justify-between items-center text-sm text-[var(--text-secondary)] gap-2">
          <span>{t("cartSummary.subtotalItems", { count: items.length })}</span>
          <span className="font-semibold font-mono text-[var(--text-primary)] tabular-nums">
            {subtotal.toLocaleString(numLocale)}₫
          </span>
        </div>

        <div className="flex justify-between items-center text-sm text-[var(--text-secondary)] gap-2">
          <span>{t("cartSummary.shippingFee")}</span>
          <span
            className={`font-semibold font-mono tabular-nums ${
              shippingFee === 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-[var(--text-primary)]"
            }`}
          >
            {shippingFee === 0
              ? t("cartSummary.free")
              : `${shippingFee.toLocaleString(numLocale)}₫`}
          </span>
        </div>

        {appliedVoucher && (
          <div className="flex justify-between items-center text-sm text-emerald-600 dark:text-emerald-400 gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <FiPercent className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate font-medium">
                {t("cartSummary.discountCode", { code: appliedVoucher.code })}
              </span>
            </span>
            <span className="font-semibold font-mono tabular-nums shrink-0">
              -{discountAmount.toLocaleString(numLocale)}₫
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row justify-between sm:items-end gap-2">
          <div>
            <span className="block text-xs font-medium text-[var(--text-muted)] mb-0.5">
              {t("cartSummary.totalPayment")}
            </span>
            <span className="text-2xl font-extrabold font-mono text-[var(--accent-primary)] tracking-tight tabular-nums">
              {total.toLocaleString(numLocale)}₫
            </span>
          </div>

          {savedAmount > 0 && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[11px] font-semibold font-mono">
              {t("cartSummary.saveAmount", {
                amount: savedAmount.toLocaleString(numLocale),
              })}
            </span>
          )}
        </div>

        {expectedPoints > 0 && (
          <div className="flex items-center justify-between text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Award className="size-3.5 shrink-0" aria-hidden="true" />
              {t("expectedPoints", { points: expectedPoints.toLocaleString(numLocale) })}
            </span>
          </div>
        )}
      </div>

      {!isCheckoutPage && (
        <Button
          variant="primary"
          loading={loading}
          loadingText={t("cartSummary.processing")}
          className="w-full h-12 rounded-xl font-semibold text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] group flex items-center justify-center gap-2"
          onClick={onCheckout}
          disabled={items.length === 0 || loading}
        >
          <span>{t("cartSummary.proceedCheckout")}</span>
          {!loading && (
            <FiArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
          )}
        </Button>
      )}

      {/* Trust Badges */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <FiShield className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight">
            {t("cartSummary.securePayment")}
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
            <FiRefreshCw className="size-4" aria-hidden="true" />
          </span>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight">
            {t("cartSummary.easyReturn")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default React.memo(OrderSummary);
