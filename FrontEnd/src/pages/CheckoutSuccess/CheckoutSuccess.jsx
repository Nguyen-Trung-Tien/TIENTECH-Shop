import {
  CheckCircle2 as FiCheckCircle,
  ShoppingBag as FiShoppingBag,
  ArrowRight as FiArrowRight,
  Copy as FiCopy,
  Check as FiCheck,
  Truck as FiTruck,
  Package as FiPackage,
  CreditCard as FiCreditCard,
  Pause as FiPause,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { getOrderById } from "../../api/orderApi";
import { queryKeys } from "../../features/shared/queries/queryKeys";
import { formatCurrency } from "../../utils/format";
import SuccessBurst from "../../components/ui/SuccessBurst";

const CheckoutSuccess = () => {
  const { t } = useTranslation("checkout");
  const navigate = useNavigate();
  const { orderId } = useParams();
  const location = useLocation();
  const [countdown, setCountdown] = useState(12);
  const [autoRedirect, setAutoRedirect] = useState(true);
  const [copied, setCopied] = useState(false);

  const { data: fetchedOrder } = useQuery({
    queryKey: queryKeys.orders.detail(orderId || ""),
    enabled: Boolean(!location.state?.order && orderId),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await getOrderById(orderId);
      if (res?.errCode === 0 && res?.data) return res.data;
      throw new Error(res?.errMessage || "ORDER_NOT_FOUND");
    },
  });

  const order = location.state?.order || fetchedOrder;
  const displayOrderCode = order?.orderCode || orderId || "CHECKOUT";
  const totalAmount =
    order?.totalPrice ?? order?.totalAmount ?? order?.finalAmount;
  const orderItems = order?.orderItems || order?.items || [];

  useEffect(() => {
    if (!autoRedirect) return;
    if (countdown <= 0) {
      navigate(order?.id ? `/orders-detail/${order.id}` : "/orders");
      return;
    }
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown, autoRedirect, navigate, order?.id]);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(displayOrderCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const targetOrderUrl = order?.id ? `/orders-detail/${order.id}` : "/orders";

  return (
    <div className="flex-1 bg-surface-50 dark:bg-dark-bg flex items-center justify-center p-4 md:p-6 relative overflow-hidden transition-colors duration-300">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-[450px] h-[450px] bg-emerald-500/10 dark:bg-emerald-600/15 rounded-full blur-[130px]"></div>
        <div className="absolute bottom-1/4 left-1/4 w-[400px] h-[400px] bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-[110px]"></div>
      </div>

      <Motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[28px] shadow-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 text-center"
      >
        <div className="relative mx-auto mb-5 w-fit">
          <SuccessBurst active />
          <Motion.div
            initial={{ scale: 0, rotate: -35 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.1 }}
            className="size-18 bg-gradient-to-tr from-emerald-600 to-teal-400 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-500/25 relative z-10"
          >
            <FiCheckCircle className="size-7" />
          </Motion.div>
        </div>

        <div className="space-y-1.5 mb-3">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            {t("success.title")}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
            {t("success.subtitle")}
          </p>
        </div>

        {/* ORDER INFO CARD */}
        <div className="bg-slate-50 dark:bg-slate-950/80 rounded-2xl p-4 sm:p-5 my-5 border border-slate-200/80 dark:border-slate-800 text-left space-y-3 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-emerald-500 to-teal-400" />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <FiPackage className="size-3.5 text-emerald-500 shrink-0" /> {t("success.orderCode")}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {copied ? <FiCheck className="size-3.5 text-emerald-500" /> : <FiCopy className="size-3.5" />}
              <span>{copied ? t("success.copied") : t("success.copy")}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-2 min-w-0">
            <strong className="text-base sm:text-lg font-black text-slate-900 dark:text-white font-mono tracking-wide break-all min-w-0">
              {displayOrderCode.startsWith("#")
                ? displayOrderCode
                : `#${displayOrderCode}`}
            </strong>

            {Number(totalAmount) > 0 && (
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400 shrink-0 font-mono">
                {formatCurrency(Number(totalAmount))}
              </span>
            )}
          </div>

          <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <FiTruck className="size-3.5 text-blue-500 shrink-0" />
              {t("success.estimatedDelivery")}
            </span>
            {order?.paymentMethod && (
              <span className="flex items-center gap-1.5 font-medium uppercase">
                <FiCreditCard className="size-3.5 text-emerald-500 shrink-0" />
                <strong className="text-slate-800 dark:text-slate-200">
                  {order.paymentMethod}
                </strong>
              </span>
            )}
          </div>
        </div>

        {/* ORDERED ITEMS SUMMARY */}
        {Array.isArray(orderItems) && orderItems.length > 0 && (
          <div className="bg-slate-50 dark:bg-slate-950/60 rounded-2xl p-4 mb-5 border border-slate-200/80 dark:border-slate-800 text-left space-y-2.5">
            <p className="text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              {t("success.itemsSummary")} ({orderItems.length})
            </p>
            <div className="divide-y divide-slate-200/60 dark:divide-slate-800 max-h-48 overflow-y-auto pr-1">
              {orderItems.map((item, idx) => {
                const name =
                  item.productName || item.product?.name || `Item #${idx + 1}`;
                const img =
                  item.productImage ||
                  item.variant?.imageUrl ||
                  item.variant?.image ||
                  item.product?.image;
                const price = Number(item.price || item.finalPrice || 0);
                return (
                  <div
                    key={item.id || idx}
                    className="py-2 flex items-center gap-3 min-w-0"
                  >
                    {img && (
                      <img
                        src={img}
                        alt={name}
                        className="size-10 rounded-lg object-contain bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 p-1 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        x{item.quantity}
                      </p>
                    </div>
                    {price > 0 && (
                      <span className="text-xs font-bold text-slate-900 dark:text-white font-mono shrink-0">
                        {formatCurrency(price * (item.quantity || 1))}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="flex flex-col sm:flex-row items-center gap-3 mb-5">
          <button
            type="button"
            onClick={() => navigate(targetOrderUrl)}
            className="w-full sm:flex-1 py-3 px-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <FiShoppingBag className="size-4 shrink-0" />
            <span>{t("success.viewOrderDetail")}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/products")}
            className="w-full sm:flex-1 py-3 px-5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider rounded-xl border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{t("success.continueShopping")}</span>
            <FiArrowRight className="size-4 shrink-0" />
          </button>
        </div>

        {/* AUTO REDIRECT */}
        {autoRedirect && (
          <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
            <span>{t("success.autoRedirect", { seconds: countdown })}</span>
            <button
              type="button"
              onClick={() => setAutoRedirect(false)}
              className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
            >
              <FiPause size={12} />
              {t("success.stayHere")}
            </button>
          </div>
        )}
      </Motion.div>
    </div>
  );
};

export default CheckoutSuccess;
