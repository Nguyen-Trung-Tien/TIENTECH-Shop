import { Minus as FiMinus, Plus as FiPlus, Trash2 as FiTrash2, AlertTriangle } from "lucide-react";
import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LazyMotion, domAnimation, m as Motion } from "framer-motion";
import { formatCurrency } from "../../utils/format";
import {
  calculateDiscountPercent,
  calculateFinalPrice,
  calculateOriginalPrice,
  isFlashSaleActive,
} from "../../utils/priceHelper";

/**
 * CartItem Component
 * Hiển thị thông tin chi tiết item trong giỏ hàng, bao gồm cả biến thể (Variant) và cảnh báo tồn kho/giá.
 */
const CartItem = ({
  item,
  onUpdateQty,
  onRemove,
  onSelect,
  isSelected,
  isLast,
  lastItemRef,
}) => {
  const { t } = useTranslation(["checkout", "common"]);
  const navigate = useNavigate();

  const finalPrice = useMemo(() => {
    if (item.finalPrice != null) return Number(item.finalPrice);
    return calculateFinalPrice(item.product, item.variant);
  }, [item]);

  const basePrice = useMemo(() => {
    return calculateOriginalPrice(item.product, item.variant);
  }, [item]);

  const availableStock = useMemo(() => {
    if (item?.variant && item.variant.stock !== undefined && item.variant.stock !== null) {
      return Number(item.variant.stock);
    }
    if (item?.product && item.product.stock !== undefined && item.product.stock !== null) {
      return Number(item.product.stock);
    }
    return null;
  }, [item]);

  const isOutOfStock = availableStock !== null && availableStock <= 0;
  const exceedsStock =
    availableStock !== null && availableStock > 0 && Number(item.quantity) > availableStock;
  const isPriceChanged = Boolean(item.priceChanged);

  const isFlashSale = Boolean(
    item.isFlashSaleActive ?? isFlashSaleActive(item.product),
  );
  const discount = Number(
    isFlashSale
      ? item.flashSaleDiscount ||
          calculateDiscountPercent(item.product, item.variant)
      : item.discountPercent ||
          calculateDiscountPercent(item.product, item.variant),
  );

  const variantOptions = useMemo(() => {
    const attrs = item.variant?.attributeValues || item.variant?.attributes;
    if (!attrs) return null;
    let processedAttrs = attrs;
    if (typeof processedAttrs === "string") {
      try {
        processedAttrs = JSON.parse(processedAttrs);
      } catch {
        return null;
      }
    }

    if (Array.isArray(processedAttrs)) {
      return processedAttrs
        .flatMap((a) => (a && a.value ? [a.value] : []))
        .join(" - ");
    }

    const values = Object.values(processedAttrs).filter(Boolean);
    return values
      .flatMap((v) => {
        const val = typeof v === "object" ? v.value || "" : v;
        return val ? [val] : [];
      })
      .join(" - ");
  }, [item.variant]);

  const itemImage =
    item.variant?.imageUrl || item.variant?.image || item.product?.image;

  return (
    <LazyMotion features={domAnimation}>
      <Motion.div
        ref={lastItemRef}
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`p-3.5 sm:p-6 md:p-8 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 md:gap-8 min-w-0 ${
          !isLast ? "border-b border-slate-100 dark:border-dark-border" : ""
        } ${isOutOfStock || exceedsStock ? "bg-rose-50/30 dark:bg-rose-950/10" : ""}`}
      >
        {/* Selection & Image */}
        <div className="flex items-center gap-3 sm:gap-6 w-full sm:w-auto shrink-0">
          <label className="flex items-center cursor-pointer group shrink-0">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={isSelected}
              onChange={() => onSelect(item.id)}
            />
            <div className="size-6 border-2 border-slate-200 dark:border-dark-border rounded-lg peer-checked:bg-primary peer-checked:border-primary transition-all duration-300 group-hover:border-primary/50 flex items-center justify-center">
              <div className="size-2 bg-white rounded-full opacity-0 peer-checked:opacity-100 transition-opacity"></div>
            </div>
          </label>

          <div
            className="size-20 sm:size-28 shrink-0 bg-slate-50 dark:bg-dark-bg rounded-2xl border border-slate-100 dark:border-dark-border p-2 sm:p-4 overflow-hidden group cursor-pointer shadow-xs hover:shadow-md transition-all"
            onClick={() =>
              navigate(
                `/product-detail/${item.product?.slug || item.product?.id}${
                  item.variant?.id ? `?variant=${item.variant.id}` : ""
                }`,
              )
            }
          >
            <img
              src={itemImage}
              alt={item.product?.name}
              className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal group-hover:scale-110 transition-transform duration-500"
            />
          </div>
        </div>

        {/* Info Content */}
        <div className="flex-1 space-y-2.5 text-center sm:text-left min-w-0 w-full">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="text-[9px] font-black text-primary uppercase tracking-widest bg-primary/5 px-2 py-0.5 rounded-full border border-primary/10">
              {item.product?.category?.name || "Tech"}
            </span>
            {isFlashSale ? (
              <span className="text-[9px] font-black text-white bg-danger px-2 py-0.5 rounded-full shadow-lg shadow-danger/20 animate-pulse">
                FLASH SALE -{discount}%
              </span>
            ) : (
              discount > 0 && (
                <span className="text-[9px] font-black text-white bg-brand px-2 py-0.5 rounded-full shadow-lg shadow-brand/20">
                  -{discount}%
                </span>
              )
            )}
          </div>

          <div className="space-y-1 min-w-0">
            <h3
              className="text-base md:text-lg font-black text-slate-900 dark:text-white hover:text-primary transition-colors cursor-pointer line-clamp-2 break-words [overflow-wrap:anywhere] leading-tight"
              onClick={() =>
                navigate(
                  `/product-detail/${item.product?.slug || item.product?.id}${
                    item.variant?.id ? `?variant=${item.variant.id}` : ""
                  }`,
                )
              }
            >
              {item.product?.name}
            </h3>

            {variantOptions && (
              <p className="text-[11px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-tight flex items-center justify-center sm:justify-start gap-2 break-words">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-dark-border shrink-0"></span>
                <span>{variantOptions}</span>
              </p>
            )}
          </div>

          {(isOutOfStock || exceedsStock || isPriceChanged) && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 text-xs font-bold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>
                {isOutOfStock
                  ? t("checkout:cart.outOfStock")
                  : exceedsStock
                    ? t("checkout:cart.exceedsStock", { stock: availableStock })
                    : t("checkout:cart.priceChanged")}
              </span>
            </div>
          )}

          <div className="flex items-center justify-center sm:justify-start gap-3">
            <span className="text-xl font-black text-primary tracking-tighter">
              {formatCurrency(finalPrice)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-slate-400 dark:text-dark-text-secondary line-through decoration-danger/30 decoration-2">
                {formatCurrency(basePrice)}
              </span>
            )}
          </div>
        </div>

        {/* Control Actions */}
        <div className="flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-3 sm:gap-6 w-full sm:w-auto border-t sm:border-t-0 sm:border-l border-slate-100 dark:border-dark-border pt-3 sm:pt-0 sm:pl-6 md:pl-8 shrink-0">
          <div className="flex items-center bg-slate-50 dark:bg-dark-bg rounded-2xl border border-slate-100 dark:border-dark-border p-1 shadow-inner shrink-0">
            <button
              type="button"
              onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
              disabled={item.quantity <= 1}
              aria-label="-"
              className="size-9 flex items-center justify-center bg-white dark:bg-dark-surface rounded-xl text-slate-500 dark:text-dark-text-secondary hover:text-primary transition-all shadow-sm active:scale-90 disabled:opacity-40 cursor-pointer"
            >
              <FiMinus size={14} />
            </button>
            <span className="w-10 text-center text-sm font-black text-slate-800 dark:text-white">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQty(item.id, item.quantity + 1)}
              disabled={isOutOfStock || (availableStock !== null && item.quantity >= availableStock)}
              aria-label="+"
              className="size-9 flex items-center justify-center bg-white dark:bg-dark-surface rounded-xl text-slate-500 dark:text-dark-text-secondary hover:text-primary transition-all shadow-sm active:scale-90 disabled:opacity-40 cursor-pointer"
            >
              <FiPlus size={14} />
            </button>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <p className="text-[9px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest leading-none mb-1">
                {t("checkout:subtotal")}
              </p>
              <p className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                {formatCurrency(finalPrice * item.quantity)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(item)}
              className="size-11 flex items-center justify-center text-danger hover:bg-danger/5 rounded-2xl transition-all active:scale-90 cursor-pointer"
              aria-label={t("common:actions.delete")}
              title={t("common:actions.delete")}
            >
              <FiTrash2 size={20} />
            </button>
          </div>
        </div>
      </Motion.div>
    </LazyMotion>
  );
};

export default React.memo(CartItem);
