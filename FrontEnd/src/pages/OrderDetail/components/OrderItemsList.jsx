import {
  Package as FiPackage,
  RefreshCcw as FiRefreshCcw,
  RotateCcw as FiRotateCcw,
} from "lucide-react";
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
    <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] shadow-xs overflow-hidden print:border print:shadow-none print:avoid-break">
      <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--surface-0)]/60 flex items-center gap-2.5">
        <FiPackage className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
          {t("orderDetail.itemsListTitle")}
        </h3>
      </div>
      <div className="divide-y divide-[var(--border-subtle)]">
        {order.orderItems.map((item) => {
          const skuLabel = item.variant?.sku || item.variantName || null;
          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col gap-3 hover:bg-[var(--surface-0)]/40 transition-colors"
            >
              <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                <div className="size-16 sm:size-20 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] p-2 flex-shrink-0 flex items-center justify-center overflow-hidden">
                  <img
                    src={getProductImage(item)}
                    alt={item.productName || t("orderDetail.productFallback")}
                    onError={handleImageError}
                    className="w-full h-full object-contain dark:mix-blend-normal"
                    loading="lazy"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <Link
                    to={`/product-detail/${item.product?.slug || item.product?.id || item.productId}`}
                    className="text-sm sm:text-base font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors line-clamp-2 break-words"
                  >
                    {item.productName}
                  </Link>
                  {skuLabel && (
                    <p className="text-xs font-mono text-[var(--text-muted)]">
                      SKU: {skuLabel}
                    </p>
                  )}
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] font-mono">
                    <span>{t("orderDetail.qtyLabel", { qty: item.quantity })}</span>
                    <span>×</span>
                    <span>{formatCurrency(item.price)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <StatusBadge
                      map={returnStatusMap}
                      status={item.returnStatus}
                    />
                    {isWithinReturnWindow(order) &&
                      (!item.returnStatus || item.returnStatus === "none") && (
                        <button
                          type="button"
                          onClick={() => onOpenReturnModal(item.id)}
                          className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer print:hidden"
                        >
                          {t("orderDetail.requestReturnItem")}
                        </button>
                      )}
                    {item.returnStatus === "requested" &&
                      isWithin12Hours(item.returnRequestedAt) && (
                        <button
                          type="button"
                          onClick={() => onCancelReturn(item.id)}
                          className="text-xs font-semibold text-rose-500 hover:underline inline-flex items-center gap-1 cursor-pointer print:hidden"
                        >
                          <FiRefreshCcw size={12} aria-hidden="true" />
                          <span>{t("orderDetail.withdrawReturnItem")}</span>
                        </button>
                      )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm sm:text-base font-extrabold font-mono text-[var(--text-primary)] tabular-nums">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              </div>

              {item.returnStatus !== "none" && item.returnReason && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg min-w-0">
                  <p className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <FiRotateCcw size={12} aria-hidden="true" />
                    <span>{t("orderDetail.returnReasonLabel")}</span>
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] italic break-words">
                    "{item.returnReason}"
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderItemsList;
