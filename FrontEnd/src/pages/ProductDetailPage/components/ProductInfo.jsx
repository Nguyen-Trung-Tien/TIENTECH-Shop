import { Zap as FiZap, Clock as FiClock, ShoppingCart as FiShoppingCart, CreditCard as FiCreditCard, Heart as FiHeart, TrendingUp as FiTrendingUp, Check as FiCheck, Shield as FiShield, Truck as FiTruck, RefreshCw as FiRefreshCw, Award as FiAward, Heart as FaHeart } from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";
import { ArrowLeftRight, Minus, Plus, Hash } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { formatCurrency } from "../../../utils/format";
import {
  toggleCompareItem,
  selectCompareItems,
  selectIsInCompare,
  MAX_COMPARE_ITEMS,
} from "../../../features/compare/compareSlice";
import { showInfoToast, showSuccessToast } from "../../../utils/toastHelper";

const ProductFlashSaleTimer = ({ flashSaleEndDate, fallbackSeconds = 0 }) => {
  const computeRemaining = () => {
    if (flashSaleEndDate) {
      const diff = Math.floor(
        (new Date(flashSaleEndDate).getTime() - Date.now()) / 1000,
      );
      return Math.max(0, diff);
    }
    return Math.max(0, Number(fallbackSeconds) || 0);
  };

  const [secondsLeft, setSecondsLeft] = useState(computeRemaining);

  useEffect(() => {
    setSecondsLeft(computeRemaining());
    if (!flashSaleEndDate) return undefined;
    const timer = window.setInterval(() => {
      const next = computeRemaining();
      setSecondsLeft(next);
      if (next <= 0) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flashSaleEndDate, fallbackSeconds]);

  const h = String(Math.floor(secondsLeft / 3600)).padStart(2, "0");
  const m = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, "0");
  const s = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="bg-[var(--surface-1)] border border-rose-500/30 p-3.5 sm:p-4 rounded-xl flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 font-bold text-xs sm:text-sm uppercase tracking-wider text-rose-600 dark:text-rose-400">
        <FiClock className="size-4 shrink-0" aria-hidden="true" />
        <span>FLASH SALE KẾT THÚC SAU:</span>
      </div>
      <div className="flex items-center gap-1.5 font-mono font-bold tabular-nums text-xs sm:text-sm">
        <span className="min-w-[32px] text-center bg-[var(--text-primary)] text-[var(--surface-0)] px-2 py-1 rounded-md">
          {h}
        </span>
        <span className="text-rose-500">:</span>
        <span className="min-w-[32px] text-center bg-[var(--text-primary)] text-[var(--surface-0)] px-2 py-1 rounded-md">
          {m}
        </span>
        <span className="text-rose-500">:</span>
        <span className="min-w-[32px] text-center bg-[var(--text-primary)] text-[var(--surface-0)] px-2 py-1 rounded-md">
          {s}
        </span>
      </div>
    </div>
  );
};

const ProductInfo = ({
  product,
  isFlashSale,
  timeLeft = 0,
  flashSaleEndDate = null,
  currentPrice,
  originalPrice,
  discountPercent,
  ratingStars,
  averageRating,
  allAttributes,
  selectedAttributes,
  onSelectAttribute,
  checkAttributeAvailability,
  onAddToCart,
  handleBuyNow,
  handleWishlist,
  isWishlisted,
  loadingWishlist,
  setShowPrediction,
  selectedVariant,
  displayVariant,
  addingCart,
  activeStock = 0,
  quantity = 1,
  onQuantityChange,
  onOpenReviewsTab,
  reviewsTotal = 0,
}) => {
  const { t } = useTranslation("catalog");
  const isOutOfStock = activeStock <= 0;
  const isLowStock = activeStock > 0 && activeStock <= 5;
  const activeSku = selectedVariant?.sku || displayVariant?.sku || product?.sku || "";
  const needsVariantSelection = !selectedVariant && (product?.variants?.length ?? 0) > 0;
  const isPurchaseDisabled = addingCart || isOutOfStock || needsVariantSelection;
  // Feng Shui Dynamic API State (Không hardcode)
  const dispatch = useDispatch();
  const compareItems = useSelector(selectCompareItems);
  const isInCompare = useSelector(selectIsInCompare(product?.id));

  const handleToggleCompare = () => {
    if (!product?.id) return;
    if (!isInCompare && compareItems.length >= MAX_COMPARE_ITEMS) {
      return showInfoToast(
        `Chỉ so sánh tối đa ${MAX_COMPARE_ITEMS} sản phẩm cùng lúc.`,
      );
    }
    dispatch(
      toggleCompareItem({
        id: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image || product.images?.[0]?.imageUrl || null,
        price: currentPrice || product.basePrice || 0,
        categoryName: product.category?.name || null,
        brandName: product.brand?.name || null,
      }),
    );
    showSuccessToast(
      isInCompare ? "Đã bỏ khỏi danh sách so sánh" : "Đã thêm vào khay so sánh",
    );
  };

  const savingsAmount = Math.max(0, originalPrice - currentPrice);

  // Smart Variant Selection: suggest nearest in-stock variant when current selection is out of stock
  const suggestedInStockVariant = useMemo(() => {
    if (!Array.isArray(product?.variants) || activeStock > 0) return null;
    return product.variants.find((v) => Number(v.stock ?? v.quantity ?? 0) > 0) || null;
  }, [product?.variants, activeStock]);

  return (
    <div className="lg:col-span-7 flex flex-col space-y-4 min-w-0">
      {/* Brand & Auspicious Tags */}
      <div className="space-y-2.5">
        <div className="flex items-center flex-wrap gap-2 min-w-0">
          {product.brand && (
            <span className="bg-primary/10 text-primary dark:text-primary-light text-[10px] font-black px-2.5 py-1 rounded-xl border border-primary/20 uppercase tracking-wider">
              {product.brand.name}
            </span>
          )}
          <span className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-bold px-2.5 py-1 rounded-xl border border-amber-200 dark:border-amber-800/60 flex items-center gap-1">
            <FiAward className="size-3" /> Bảo Chứng Chính Hãng TIENTECH
          </span>
          {isFlashSale && (
            <span className="bg-gradient-to-r from-red-600 to-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-xl uppercase tracking-wider flex items-center gap-1 shadow-sm animate-pulse">
              <FiZap className="fill-current size-3" /> FLASH SALE HOT
            </span>
          )}
        </div>

        {/* Title */}
        <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white leading-snug tracking-tight break-words [overflow-wrap:anywhere]">
          {product.name}
        </h1>

        {/* Social Proof & Ratings */}
        <div className="flex items-center flex-wrap gap-3 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              if (onOpenReviewsTab) {
                onOpenReviewsTab();
              } else {
                document
                  .getElementById("reviews-section")
                  ?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="flex items-center gap-1.5 hover:opacity-80 transition-opacity cursor-pointer text-left"
          >
            <div className="flex text-amber-400 text-sm tracking-tighter drop-shadow-xs">
              {ratingStars}
            </div>
            <span className="text-slate-900 dark:text-white font-bold">
              {averageRating}
            </span>
            <span className="text-slate-400 dark:text-dark-text-secondary text-[11px]">
              ({reviewsTotal > 0 ? t("productDetail.reviewCountLabel", { count: reviewsTotal, defaultValue: `${reviewsTotal} đánh giá` }) : t("productDetail.trustedReviews", { defaultValue: "Đánh giá tin cậy" })})
            </span>
          </button>
          {activeSku && (
            <>
              <span className="text-slate-200 dark:text-dark-border">|</span>
              <span className="inline-flex items-center gap-1 text-slate-500 dark:text-dark-text-secondary font-mono text-[11px]" data-testid="product-sku">
                <Hash className="size-3 shrink-0" aria-hidden="true" />
                <span>{t("productDetail.skuLabel", { defaultValue: "SKU" })}:</span>
                <strong className="text-slate-800 dark:text-slate-200">{activeSku}</strong>
              </span>
            </>
          )}
          <span className="text-slate-200 dark:text-dark-border">|</span>
          <span className="text-slate-500 dark:text-dark-text-secondary">
            {t("productDetail.soldLabel", { defaultValue: "Đã bán" })}:{" "}
            <span className="text-slate-900 dark:text-white font-bold">
              {product.sold || 0}
            </span>
          </span>
        </div>
      </div>

      {/* Flash Sale Banner (Isolated Countdown Timer) */}
      {isFlashSale && (
        <ProductFlashSaleTimer
          flashSaleEndDate={flashSaleEndDate}
          fallbackSeconds={timeLeft}
        />
      )}

      {/* Wealth Accumulation Price Box (Hộp Giá Tụ Tài) */}
      <div className="bg-gradient-to-br from-slate-50 via-blue-50/20 to-slate-50 dark:from-dark-card dark:via-dark-surface dark:to-dark-card p-4 sm:p-5 rounded-3xl border border-slate-200/80 dark:border-dark-border flex flex-col space-y-2 shadow-xs">
        <div className="flex items-baseline flex-wrap gap-3">
          <span className="text-2xl sm:text-3xl md:text-4xl font-black text-rose-600 dark:text-rose-500 tracking-tight" data-testid="product-current-price">
            {formatCurrency(currentPrice)}
          </span>
          {(isFlashSale || discountPercent > 0) && (
            <span className="text-xs sm:text-sm font-medium text-slate-400 dark:text-slate-500 line-through">
              {formatCurrency(originalPrice)}
            </span>
          )}
          {savingsAmount > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 rounded-xl shadow-xs">
              <FiZap className="size-3 fill-current" aria-hidden="true" />
              <span>
                {t("productDetail.savings", {
                  amount: formatCurrency(savingsAmount),
                  percent: discountPercent,
                  defaultValue: `Tiết kiệm ${formatCurrency(savingsAmount)} (${discountPercent}%)`,
                })}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-dark-border/60">
          <div className="flex items-center gap-2" data-testid="stock-status-badge">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${
                isOutOfStock
                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60"
                  : isLowStock
                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
                    : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  isOutOfStock
                    ? "bg-rose-500"
                    : isLowStock
                      ? "bg-amber-500 animate-pulse"
                      : "bg-emerald-500 animate-pulse"
                }`}
              />
              <span>
                {isOutOfStock
                  ? t("productDetail.stockOut", { defaultValue: "Hết hàng" })
                  : isLowStock
                    ? t("productDetail.stockLow", {
                        count: activeStock,
                        defaultValue: `Sắp hết (Còn ${activeStock} sản phẩm)`,
                      })
                    : t("productDetail.stockIn", {
                        count: activeStock,
                        defaultValue: `Còn hàng (Còn ${activeStock} sản phẩm)`,
                      })}
              </span>
            </span>
          </div>
          <span className="text-[11px] text-primary dark:text-primary-light font-bold">
            {t("productDetail.transparentPrice", { defaultValue: "Cam kết giá minh bạch" })}
          </span>
        </div>

        {/* Smart Variant Selection Suggestion */}
        {isOutOfStock && suggestedInStockVariant && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[var(--radius-sm)] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs">
            <span className="text-amber-800 dark:text-amber-300 font-medium">
              Phiên bản này tạm hết hàng. Gợi ý còn hàng:{" "}
              <strong className="font-mono">{suggestedInStockVariant.sku || suggestedInStockVariant.name || "Phiên bản khác"}</strong>
            </span>
            {suggestedInStockVariant.attributes && onSelectAttribute && (
              <button
                type="button"
                onClick={() => {
                  Object.entries(suggestedInStockVariant.attributes).forEach(([k, v]) => {
                    onSelectAttribute(k, v);
                  });
                }}
                className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-white text-[11px] font-bold hover:opacity-90 cursor-pointer shrink-0"
              >
                Chọn ngay
              </button>
            )}
          </div>
        )}
      </div>

      {/* Góc Phong Thuỷ Công Nghệ Số (Kết nối API Backend động - Không hardcode) */}
      {/* AI Price Insight Callout */}
      <div className="p-3.5 bg-gradient-to-r from-blue-50/70 to-indigo-50/40 dark:from-dark-card dark:to-dark-surface border border-blue-100 dark:border-dark-border rounded-2xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 bg-primary text-white rounded-xl shadow-sm shadow-primary/20 flex items-center justify-center shrink-0">
            <FiTrendingUp className="size-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 truncate">
              Phân tích giá AI:{" "}
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                {isFlashSale
                  ? "Flash Sale đang diễn ra"
                  : discountPercent > 0
                    ? `Đang giảm ${discountPercent}%`
                    : "Giá niêm yết hiện tại"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-dark-text-secondary truncate">
              {isFlashSale
                ? "Ưu đãi giới hạn thời gian — xem phân tích xu hướng giá trước khi đặt mua"
                : discountPercent > 0
                  ? "Mở công cụ phân tích AI để tham khảo xu hướng giá 30–90 ngày"
                  : "Mở công cụ phân tích AI để tham khảo mức giá hợp lý và chu kỳ giảm giá"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowPrediction(true)}
          className="px-3.5 py-1.5 text-xs font-semibold text-primary dark:text-primary-light bg-white dark:bg-dark-surface border border-blue-200 dark:border-dark-border rounded-xl hover:shadow-xs transition shrink-0 cursor-pointer"
        >
          Dự báo giá AI
        </button>
      </div>

      {/* Variant Selector */}
      {Object.keys(allAttributes).length > 0 && (
        <div className="space-y-4 py-4 border-y border-slate-100 dark:border-dark-border">
          {Object.entries(allAttributes).map(([attrName, values]) => (
            <div key={attrName} className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Chọn {attrName}:
                </span>
                {selectedAttributes[attrName] && (
                  <span className="font-semibold text-primary dark:text-primary-light bg-primary/10 px-2.5 py-0.5 rounded-full">
                    {selectedAttributes[attrName]}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {values.map((val) => {
                  const isSelected = selectedAttributes[attrName] === val;
                  const isAvailable = checkAttributeAvailability(attrName, val);
                  return (
                    <button
                      key={val}
                      disabled={!isAvailable}
                      onClick={() => onSelectAttribute(attrName, val)}
                      className={`min-w-[70px] px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? "bg-primary border-primary text-white shadow-md shadow-primary/25 ring-2 ring-primary/20"
                          : isAvailable
                            ? "bg-white dark:bg-dark-surface border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-300 hover:border-primary/60 hover:text-primary"
                            : "bg-slate-50 dark:bg-slate-800/40 border-slate-200/40 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50"
                      }`}
                    >
                      {val}
                      {isSelected && <FiCheck className="size-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tứ Trụ Bình An (Four Core Guarantees) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-slate-50/80 dark:bg-dark-card/60 border border-slate-100 dark:border-dark-border rounded-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 min-w-0">
          <div className="size-7 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-primary dark:text-blue-400 flex items-center justify-center shrink-0">
            <FiShield size={14} />
          </div>
          <span className="truncate">Chính hãng 100%</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 min-w-0">
          <div className="size-7 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <FiRefreshCw size={14} />
          </div>
          <span className="truncate">1 Đổi 1 30 Ngày</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 min-w-0">
          <div className="size-7 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <FiAward size={14} />
          </div>
          <span className="truncate">Bảo hành 24T</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 min-w-0">
          <div className="size-7 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <FiTruck size={14} />
          </div>
          <span className="truncate">Giao siêu tốc 2H</span>
        </div>
      </div>

      {/* Action Buttons (Cặp Nút Hành Động Tụ Lộc) */}
      <div className="space-y-3 pt-2">
        {/* Quantity Selector */}
        <div className="flex items-center justify-between gap-4 p-3 rounded-2xl bg-slate-50/80 dark:bg-dark-card/60 border border-slate-200/70 dark:border-dark-border">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {t("productDetail.quantityLabel", { defaultValue: "Số lượng" })}:
          </span>
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-surface overflow-hidden">
              <button
                type="button"
                aria-label={t("productDetail.decreaseQuantity", { defaultValue: "Giảm số lượng" })}
                disabled={isOutOfStock || quantity <= 1}
                onClick={() => onQuantityChange?.((prev) => Math.max(1, prev - 1))}
                className="size-9 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-dark-card disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <input
                type="number"
                min={1}
                max={Math.max(1, activeStock)}
                disabled={isOutOfStock}
                aria-label={t("productDetail.quantityInput", { defaultValue: "Số lượng mua" })}
                value={isOutOfStock ? 0 : quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isNaN(val)) return;
                  const clamped = Math.max(1, Math.min(activeStock, val));
                  onQuantityChange?.(clamped);
                }}
                className="w-12 h-9 text-center text-xs font-bold text-slate-900 dark:text-white bg-transparent focus:outline-hidden [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label={t("productDetail.increaseQuantity", { defaultValue: "Tăng số lượng" })}
                disabled={isOutOfStock || quantity >= activeStock}
                onClick={() => onQuantityChange?.((prev) => Math.min(activeStock, prev + 1))}
                className="size-9 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-dark-card disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            {!isOutOfStock && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-dark-text-secondary">
                {t("productDetail.maxAvailable", {
                  count: activeStock,
                  defaultValue: `Tối đa ${activeStock}`,
                })}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 min-w-0">
          <div className="flex flex-wrap sm:flex-nowrap flex-1 gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onAddToCart}
              disabled={isPurchaseDisabled}
              className={`flex-1 min-w-[130px] h-13 px-2.5 sm:px-3 rounded-2xl font-bold text-xs sm:text-sm whitespace-nowrap transition-all flex items-center justify-center gap-1.5 sm:gap-2 border ${
                isPurchaseDisabled
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200/50 cursor-not-allowed"
                  : "bg-white dark:bg-dark-surface border-slate-200 dark:border-dark-border text-slate-800 dark:text-white hover:border-primary dark:hover:border-primary shadow-xs hover:shadow-md cursor-pointer"
              }`}
            >
              <FiShoppingCart className="size-4 text-primary shrink-0" />
              <span>
                {addingCart
                  ? t("products.adding", { defaultValue: "Đang xử lý..." })
                  : isOutOfStock
                    ? t("products.outOfStock", { defaultValue: "Hết hàng" })
                    : t("products.addToCart", { defaultValue: "Thêm vào giỏ" })}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={isPurchaseDisabled}
              className={`flex-[1.4] min-w-[130px] h-13 px-2.5 sm:px-3 rounded-2xl font-extrabold text-xs sm:text-sm whitespace-nowrap transition-all flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-primary/25 relative overflow-hidden group ${
                isPurchaseDisabled
                  ? "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none"
                  : "bg-gradient-to-r from-primary via-indigo-600 to-primary text-white hover:opacity-95 active:scale-98 cursor-pointer"
              }`}
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none" />
              <FiCreditCard className="size-4 shrink-0" />
              <span>{t("products.buyNow", { defaultValue: "Mua ngay" })}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleWishlist}
            disabled={loadingWishlist}
            aria-label={
              isWishlisted
                ? "Xóa khỏi danh sách yêu thích"
                : "Thêm vào danh sách yêu thích"
            }
            className={`w-full sm:size-13 h-13 rounded-2xl border flex items-center justify-center transition-all shadow-xs cursor-pointer shrink-0 ${
              isWishlisted
                ? "border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/30 text-rose-500"
                : "border-slate-200 dark:border-dark-border text-slate-400 hover:bg-slate-50 dark:hover:bg-dark-card hover:text-rose-500"
            }`}
          >
            {isWishlisted ? (
              <FaHeart className="size-4.5 fill-current" />
            ) : (
              <FiHeart className="size-4.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label={isInCompare ? "Bỏ khỏi so sánh" : "Thêm vào so sánh"}
            title={isInCompare ? "Đang trong khay so sánh" : "So sánh"}
            className={`w-full sm:w-auto sm:px-4 h-13 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-bold whitespace-nowrap transition-all shadow-xs cursor-pointer shrink-0 ${
              isInCompare
                ? "border-primary bg-primary/10 text-primary"
                : "border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300 hover:border-primary/60 hover:text-primary"
            }`}
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" />
            <span>{isInCompare ? "Đã chọn so sánh" : "So sánh"}</span>
          </button>
        </div>

        {!selectedVariant && product.variants?.length > 0 && (
          <p className="text-center text-rose-600 dark:text-rose-400 text-xs font-semibold bg-rose-50 dark:bg-rose-950/30 py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/40">
            Vui lòng chọn phân loại sản phẩm (màu sắc/cấu hình) trước khi đặt
            mua
          </p>
        )}
      </div>
    </div>
  );
};

export default React.memo(ProductInfo);
