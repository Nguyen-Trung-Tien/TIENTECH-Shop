import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ShoppingCart, ArrowRight, Package } from "lucide-react";
import Modal from "../ui/Modal";
import SafeImage from "../ui/SafeImage";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice, calculateOriginalPrice, calculateDiscountPercent } from "../../utils/priceHelper";

export const QuickViewModal = ({ open, onClose, product, onAddToCart }) => {
  const { t } = useTranslation("common");
  if (!product) return null;

  const finalPrice = calculateFinalPrice(product);
  const originalPrice = calculateOriginalPrice(product);
  const discountPct = calculateDiscountPercent(product);
  const thumb =
    product?.images?.find((img) => img.isPrimary)?.imageUrl ||
    product?.images?.[0]?.imageUrl ||
    product?.image ||
    "";
  const inStock = Number(product?.totalStock ?? product?.stock ?? 1) > 0;
  const detailHref = `/product-detail/${product.slug || product.id}`;

  return (
    <Modal isOpen={open} onClose={onClose} title={t("quickView.title")} size="2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="relative aspect-square rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] p-4 flex items-center justify-center overflow-hidden">
          {thumb ? (
            <SafeImage
              src={thumb}
              alt={product.name}
              className="w-full h-full object-contain"
              wrapperClassName="w-full h-full bg-transparent"
            />
          ) : (
            <Package className="size-12 text-[var(--text-muted)]" aria-hidden="true" />
          )}
          {discountPct > 0 && (
            <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-bold tabular-nums">
              -{discountPct}%
            </span>
          )}
        </div>

        <div className="flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-2">
            {product?.brand?.name && (
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-primary">
                {product.brand.name}
              </span>
            )}
            <h3 className="text-lg font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
              {product.name}
            </h3>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-xl font-black font-mono tabular-nums text-[var(--accent-primary)]">
                {formatCurrency(finalPrice)}
              </span>
              {originalPrice > finalPrice && (
                <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] line-through">
                  {formatCurrency(originalPrice)}
                </span>
              )}
            </div>
            <p className="text-xs font-medium">
              {inStock ? (
                <span className="text-emerald-600 dark:text-emerald-400">{t("quickView.inStock")}</span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400">{t("quickView.outOfStock")}</span>
              )}
            </p>
            {product.shortDescription && (
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                {product.shortDescription}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {onAddToCart && (
              <button
                type="button"
                disabled={!inStock}
                onClick={() => {
                  onAddToCart(product);
                  onClose?.();
                }}
                className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
                <span>{inStock ? t("quickView.addToCart") : t("quickView.outOfStock")}</span>
              </button>
            )}
            <Link
              to={detailHref}
              onClick={onClose}
              className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] hover:bg-[var(--surface-2)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
            >
              <span>{t("quickView.viewFullDetail")}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default QuickViewModal;
