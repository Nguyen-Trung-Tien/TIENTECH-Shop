import React from "react";
import { useTranslation } from "react-i18next";
import { ShoppingCart, Zap } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { formatCurrency } from "../../../utils/format";
import { SNAPPY_TRANSITION } from "../../../styles/motion";

export const StickyMobileAddToCart = ({
  visible = false,
  price = 0,
  inStock = true,
  onAddToCart,
  onBuyNow,
}) => {
  const { t } = useTranslation("catalog");
  return (
    <AnimatePresence>
      {visible && (
        <m.div
          initial={{ y: "100%", opacity: 0.7 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0.7 }}
          transition={SNAPPY_TRANSITION}
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-1)]/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.2)]"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-wide">
                {t("products.promoPrice", "Giá ưu đãi")}
              </p>
              <p className="text-base font-black font-mono tabular-nums text-[var(--accent-primary)] truncate">
                {formatCurrency(price)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={!inStock}
                onClick={onAddToCart}
                aria-label={t("products.addToCartAria", "Thêm vào giỏ hàng")}
                className="h-10 px-3 rounded-xl border border-primary/40 bg-primary/10 text-primary disabled:opacity-50 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
                <span>{t("products.cartShort", "Giỏ")}</span>
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={onBuyNow}
                className="h-10 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white disabled:opacity-50 inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <Zap className="size-3.5" aria-hidden="true" />
                <span>{inStock ? t("products.buyNow", "Mua ngay") : t("products.outOfStock", "Hết hàng")}</span>
              </button>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default StickyMobileAddToCart;
