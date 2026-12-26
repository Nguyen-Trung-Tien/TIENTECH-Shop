import {
  Minus as FiMinus,
  Plus as FiPlus,
  Trash2 as FiTrash2,
  AlertTriangle,
  Heart,
} from "lucide-react";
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
 * Hiển thị chi tiết sản phẩm trong giỏ hàng với biến thể, tồn kho, thành tiền dòng & lưu yêu thích.
 */
const CartItem = ({
  item,
  onUpdateQty,
  onRemove,
  onMoveToWishlist,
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
  const isLowStock = availableStock !== null && availableStock > 0 && availableStock <= 10;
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
        .join(" · ");
    }

    const values = Object.values(processedAttrs).filter(Boolean);
    return values
      .flatMap((v) => {
        const val = typeof v === "object" ? v.value || "" : v;
        return val ? [val] : [];
      })
      .join(" · ");
  }, [item.variant]);

  const itemImage =
    item.variant?.imageUrl || item.variant?.image || item.product?.image;

  const goToDetail = () =>
    navigate(
      `/product-detail/${item.product?.slug || item.product?.id}${
        item.variant?.id ? `?variant=${item.variant.id}` : ""
      }`,
    );

  return (
    <LazyMotion features={domAnimation}>
      <Motion.div
        ref={lastItemRef}
        layout
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className={`p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 min-w-0 ${
          !isLast ? "border-b border-[var(--border-subtle)]" : ""
        } ${isOutOfStock || exceedsStock ? "bg-rose-500/5" : ""}`}
      >
        {/* Top/Left: Checkbox + Thumbnail + Product Info */}
        <div className="flex items-start gap-3 sm:gap-4 flex-1 min-w-0">
          <label className="flex items-center cursor-pointer pt-1 shrink-0">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={isSelected}
              onChange={() => onSelect(item.id)}
            />
            <div className="size-5 border-2 border-[var(--border-strong)] rounded-md peer-checked:bg-[var(--accent-primary)] peer-checked:border-[var(--accent-primary)] transition-colors flex items-center justify-center">
              <div className="size-2 bg-white rounded-xs opacity-0 peer-checked:opacity-100 transition-opacity" />
            </div>
          </label>

          <button
            type="button"
            onClick={goToDetail}
            className="size-20 sm:size-24 shrink-0 bg-[var(--surface-0)] rounded-xl border border-[var(--border-subtle)] p-2 overflow-hidden group cursor-pointer"
          >
            <img
              src={itemImage}
              alt={item.product?.name}
              className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal group-hover:scale-105 transition-transform duration-300"
            />
          </button>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)] bg-[var(--accent-primary-subtle)] px-2 py-0.5 rounded">
                {item.product?.category?.name || "Tech"}
              </span>
              {isFlashSale ? (
                <span className="text-[10px] font-mono font-bold text-white bg-rose-600 px-2 py-0.5 rounded">
                  FLASH SALE -{discount}%
                </span>
              ) : (
                discount > 0 && (
                  <span className="text-[10px] font-mono font-bold text-white bg-amber-600 px-2 py-0.5 rounded">
                    -{discount}%
                  </span>
                )
              )}
              {isLowStock && !exceedsStock && (
                <span className="text-[10px] font-mono font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                  {t("checkout:cart.stockRemainingBadge", { count: availableStock })}
                </span>
              )}
            </div>

            <h3
              onClick={goToDetail}
              className="text-sm sm:text-base font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer line-clamp-2 break-words leading-snug"
            >
              {item.product?.name}
            </h3>

            {variantOptions && (
              <p className="text-xs text-[var(--text-muted)] font-mono truncate">
                {variantOptions}
              </p>
            )}

            {(isOutOfStock || exceedsStock || isPriceChanged) && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isOutOfStock
                    ? t("checkout:cart.outOfStock")
                    : exceedsStock
                      ? t("checkout:cart.exceedsStock", { stock: availableStock })
                      : t("checkout:cart.priceChanged")}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-sm sm:text-base font-extrabold font-mono text-[var(--accent-primary)] tabular-nums">
                {formatCurrency(finalPrice)}
              </span>
              {discount > 0 && (
                <span className="text-xs font-mono text-[var(--text-muted)] line-through tabular-nums">
                  {formatCurrency(basePrice)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bottom/Right: Quantity Stepper + Line Total + Wishlist/Remove */}
        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)] shrink-0">
          <div className="flex items-center bg-[var(--surface-0)] rounded-xl border border-[var(--border-subtle)] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateQty(item.id, Math.max(1, item.quantity - 1))}
              disabled={item.quantity <= 1}
              aria-label="-"
              className="size-8 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-35 cursor-pointer"
            >
              <FiMinus size={14} aria-hidden="true" />
            </button>
            <span className="w-9 text-center text-sm font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQty(item.id, item.quantity + 1)}
              disabled={isOutOfStock || (availableStock !== null && item.quantity >= availableStock)}
              aria-label="+"
              className="size-8 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-35 cursor-pointer"
            >
              <FiPlus size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] hidden sm:block">
              {t("checkout:subtotal")}
            </p>
            <p className="text-sm sm:text-base font-extrabold font-mono text-[var(--text-primary)] tabular-nums">
              {formatCurrency(finalPrice * item.quantity)}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {onMoveToWishlist && (
              <button
                type="button"
                onClick={() => onMoveToWishlist(item)}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                aria-label={t("checkout:cart.moveToWishlist")}
                title={t("checkout:cart.moveToWishlist")}
              >
                <Heart className="size-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{t("checkout:cart.saveForLater")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onRemove(item)}
              className="size-8 flex items-center justify-center text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
              aria-label={t("common:actions.delete")}
              title={t("common:actions.delete")}
            >
              <FiTrash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </Motion.div>
    </LazyMotion>
  );
};

export default React.memo(CartItem);
