import {
  Percent as FiPercent,
  Shield as FiShield,
  RefreshCw as FiRefreshCw,
  ArrowRight as FiArrowRight,
  CheckCircle2 as FiCheckCircle,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";
import { useSystemSettings } from "../../context/useSystemSettings";

/**
 * Clean Retail Tech OrderSummary Component (Cart)
 */
const OrderSummary = ({
  items = [],
  subtotal = 0,
  onCheckout,
  appliedVoucher = null,
  isCheckoutPage = false,
  loading = false,
}) => {
  const { t } = useTranslation("checkout");
  const { defaultShippingFee, freeshipMinOrder } = useSystemSettings();
  const shippingFee = subtotal >= freeshipMinOrder ? 0 : defaultShippingFee;
  const discountAmount = appliedVoucher
    ? Number(appliedVoucher.discountAmount)
    : 0;
  const total = Math.max(0, subtotal + shippingFee - discountAmount);

  return (
    <div className="bg-white dark:bg-[#111c33] rounded-2xl p-5 sm:p-6 text-slate-900 dark:text-white shadow-xs border border-slate-200/80 dark:border-slate-700/70">
      <h2 className="text-base font-bold tracking-tight mb-5 pb-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-2.5">
        <span className="size-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
          <FiCheckCircle className="size-4" />
        </span>
        <span>{t("cartSummary.title")}</span>
      </h2>

      <div className="space-y-3.5 mb-6">
        <div className="flex justify-between items-center text-sm text-slate-500 dark:text-slate-400 gap-2">
          <span>{t("cartSummary.subtotalItems", { count: items.length })}</span>
          <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
            {subtotal.toLocaleString()}₫
          </span>
        </div>

        <div className="flex justify-between items-center text-sm text-slate-500 dark:text-slate-400 gap-2">
          <span>{t("cartSummary.shippingFee")}</span>
          <span
            className={`font-semibold tabular-nums ${
              shippingFee === 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-900 dark:text-white"
            }`}
          >
            {shippingFee === 0
              ? t("cartSummary.free")
              : `${shippingFee.toLocaleString()}₫`}
          </span>
        </div>

        {appliedVoucher && (
          <div className="flex justify-between items-center text-sm text-emerald-600 dark:text-emerald-400 gap-2">
            <span className="flex items-center gap-1.5 min-w-0">
              <FiPercent className="size-3.5 shrink-0" />
              <span className="truncate font-medium">
                {t("cartSummary.discountCode", { code: appliedVoucher.code })}
              </span>
            </span>
            <span className="font-semibold tabular-nums shrink-0">
              -{discountAmount.toLocaleString()}₫
            </span>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row justify-between sm:items-end gap-2">
          <div>
            <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-0.5">
              {t("cartSummary.totalPayment")}
            </span>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
              {total.toLocaleString()}₫
            </span>
          </div>

          {shippingFee === 0 && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 text-[11px] font-semibold">
              {t("cartSummary.saveAmount", {
                amount:
                  discountAmount > 0
                    ? (discountAmount + 30000).toLocaleString()
                    : "30.000",
              })}
            </span>
          )}
        </div>
      </div>

      {!isCheckoutPage && (
        <Button
          variant="primary"
          loading={loading}
          loadingText={t("cartSummary.processing")}
          className="w-full h-12 rounded-xl font-semibold text-sm mb-5 bg-blue-600 hover:bg-blue-700 group flex items-center justify-center gap-2"
          onClick={onCheckout}
          disabled={items.length === 0 || loading}
        >
          <span>{t("cartSummary.proceedCheckout")}</span>
          {!loading && (
            <FiArrowRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
          )}
        </Button>
      )}

      {/* Trust Badges */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
            <FiShield className="size-4" />
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
            {t("cartSummary.securePayment")}
          </span>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0">
            <FiRefreshCw className="size-4" />
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
            {t("cartSummary.easyReturn")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default React.memo(OrderSummary);
