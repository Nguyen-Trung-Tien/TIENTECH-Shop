import { Percent as FiPercent, Shield as FiShield, RefreshCw as FiRefreshCw, ArrowRight as FiArrowRight, CheckCircle2 as FiCheckCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/Button";
import { useSystemSettings } from "../../context/useSystemSettings";

/**
 * OrderSummary Component
 * Hiển thị tóm tắt đơn hàng, phí vận chuyển và nút thanh toán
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
    <div className="bg-white dark:bg-gray-900 rounded-2xl sm:rounded-[32px] p-4 sm:p-6 md:p-8 text-gray-900 dark:text-white shadow-xl border border-gray-200 dark:border-gray-800">
      <h2 className="text-lg sm:text-xl font-black uppercase tracking-widest mb-6 sm:mb-8 flex items-center gap-3">
        <FiCheckCircle className="size-5 text-primary shrink-0" />
        {t("cartSummary.title")}
      </h2>

      <div className="space-y-5 mb-8">
        <div className="flex justify-between items-center text-gray-500 dark:text-gray-400">
          <span className="text-xs font-bold uppercase tracking-wider">
            {t("cartSummary.subtotalItems", { count: items.length })}
          </span>
          <span className="font-black text-gray-900 dark:text-white">
            {subtotal.toLocaleString()}₫
          </span>
        </div>

        <div className="flex justify-between items-center text-gray-500 dark:text-gray-400">
          <span className="text-xs font-bold uppercase tracking-wider">
            {t("cartSummary.shippingFee")}
          </span>
          <span className="font-black text-emerald-500">
            {shippingFee === 0
              ? t("cartSummary.free")
              : `${shippingFee.toLocaleString()}₫`}
          </span>
        </div>

        {appliedVoucher && (
          <div className="flex justify-between items-center text-emerald-500">
            <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
              <FiPercent className="size-3.5 shrink-0" /> {t("cartSummary.discountCode", { code: appliedVoucher.code })}
            </span>
            <span className="font-black">
              -{discountAmount.toLocaleString()}₫
            </span>
          </div>
        )}

        <div className="pt-5 border-t border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row justify-between sm:items-end gap-2">
          <div>
            <span className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">
              {t("cartSummary.totalPayment")}
            </span>
            <span className="text-2xl sm:text-3xl font-black text-primary tracking-tighter">
              {total.toLocaleString()}₫
            </span>
          </div>

          {shippingFee === 0 && (
            <div className="sm:mb-1">
              <span className="inline-block bg-emerald-500/10 text-emerald-500 text-[9px] font-black px-2 py-1 rounded-lg border border-emerald-500/20 uppercase tracking-widest">
                {t("cartSummary.saveAmount", {
                  amount:
                    discountAmount > 0
                      ? (discountAmount + 30000).toLocaleString()
                      : "30.000",
                })}
              </span>
            </div>
          )}
        </div>
      </div>

      {!isCheckoutPage && (
        <Button
          variant="default"
          loading={loading}
          loadingText={t("cartSummary.processing")}
          className="w-full h-16 rounded-2xl font-black text-sm tracking-[0.2em] mb-8 group flex items-center justify-center gap-2"
          onClick={onCheckout}
          disabled={items.length === 0 || loading}
        >
          {t("cartSummary.proceedCheckout")}
          <FiArrowRight className="size-4 ml-2 group-hover:translate-x-1 transition-transform" />
        </Button>
      )}


      {/* Trust Badges */}
      <div className="grid grid-cols-2 gap-4 pt-8 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500">
            <FiShield size={14} />
          </div>
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-tight">
            {t("cartSummary.securePayment")}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-500">
            <FiRefreshCw size={14} />
          </div>
          <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-tight">
            {t("cartSummary.easyReturn")}
          </span>
        </div>
      </div>
    </div>
  );
};

export default React.memo(OrderSummary);
