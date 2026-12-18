import { Package as FiPackage, RefreshCcw as FiRefreshCcw, RotateCcw as FiRotateCcw } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../../components/ui";
import { returnStatusMap } from "../../../utils/StatusMap";
import { isWithinReturnWindow } from "../../../utils/constants";
import { formatCurrency } from "../../../utils/format";
import { getProductImage, handleImageError } from "../../../utils/imageHelper";

const isWithin12Hours = (dateString) => {
  if (!dateString) return false;
  const requestedAt = new Date(dateString);
  const now = new Date();
  const diffHours = (now - requestedAt) / (1000 * 60 * 60);
  return diffHours <= 12;
};

const OrderItemsList = ({ order, onOpenReturnModal, onCancelReturn }) => {
  const { t } = useTranslation("orders");
  if (!order || !order.orderItems) return null;

  return (
    <div className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-[32px] border border-surface-200 dark:border-dark-border shadow-sm overflow-hidden print:border print:shadow-none print:avoid-break">
      <div className="p-4 sm:p-6 md:p-8 border-b border-surface-100 dark:border-dark-border bg-slate-50/50 dark:bg-dark-bg/50 flex items-center gap-3">
        <FiPackage className="text-primary" size={20} />
        <h3 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">
          {t("orderDetail.itemsListTitle")}
        </h3>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-dark-border">
        {order.orderItems.map((item) => (
          <div
            key={item.id}
            className="p-4 sm:p-6 md:p-8 flex flex-col gap-6 group hover:bg-slate-50/50 dark:hover:bg-dark-bg/20 transition-all"
          >
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 min-w-0">
              <div className="size-20 sm:size-24 rounded-2xl bg-white dark:bg-dark-bg border border-slate-100 dark:border-dark-border p-2 flex-shrink-0 group-hover:scale-105 transition-transform flex items-center justify-center overflow-hidden">
                <img
                  src={getProductImage(item)}
                  alt={item.productName || t("orderDetail.productFallback")}
                  onError={handleImageError}
                  className="w-full h-full object-contain dark:mix-blend-normal"
                  loading="lazy"
                />
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/product-detail/${item.product?.slug || item.product?.id || item.productId}`}
                  className="text-base sm:text-lg font-bold text-slate-900 dark:text-white hover:text-primary transition-colors line-clamp-2 break-words [overflow-wrap:anywhere] mb-1"
                >
                  {item.productName}
                </Link>
                <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-dark-text-secondary font-medium mb-3">
                  <span>{t("orderDetail.qtyLabel", { qty: item.quantity })}</span>
                  <span>•</span>
                  <span>{t("orderDetail.unitPriceLabel", { price: formatCurrency(item.price) })}</span>
                </div>
                <div className="flex items-center gap-3 mt-3">
                  <StatusBadge
                    map={returnStatusMap}
                    status={item.returnStatus}
                  />
                  {isWithinReturnWindow(order) &&
                    (!item.returnStatus || item.returnStatus === "none") && (
                      <button
                        onClick={() => onOpenReturnModal(item.id)}
                        className="text-[10px] font-black uppercase tracking-widest text-warning hover:underline"
                      >
                        {t("orderDetail.requestReturnItem")}
                      </button>
                    )}
                  {item.returnStatus === "requested" &&
                    isWithin12Hours(item.returnRequestedAt) && (
                      <button
                        onClick={() => onCancelReturn(item.id)}
                        className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:underline flex items-center gap-1"
                      >
                        <FiRefreshCcw size={10} /> {t("orderDetail.withdrawReturnItem")}
                      </button>
                    )}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {formatCurrency(item.price * item.quantity)}
                </p>
              </div>
            </div>

            {/* Return Reason for item */}
            {item.returnStatus !== "none" && item.returnReason && (
              <div className="mt-2 p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/20 rounded-2xl min-w-0 overflow-hidden">
                <p className="text-[10px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest mb-1 flex items-center gap-2">
                  <FiRotateCcw size={12} /> {t("orderDetail.returnReasonLabel")}
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300 font-medium italic break-words [overflow-wrap:anywhere]">
                  "{item.returnReason}"
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrderItemsList;
