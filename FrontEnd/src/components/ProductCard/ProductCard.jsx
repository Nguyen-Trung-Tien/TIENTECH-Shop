import { ShoppingCart as FiShoppingCart, Heart as FiHeart, Zap as FiZap, Star as FaStar, Heart as FaHeart, Check, ArrowLeftRight } from "lucide-react";
import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { addCart } from "../../api/cartApi";
import { getProductByIdApi, getProductBySlugApi } from "../../api/productApi";
import { addCartItem, addGuestCartItem } from "../../redux/cartSlice";
import { setBuyNowCheckout } from "../../redux/checkoutSlice";
import { calculateFinalPrice } from "../../utils/priceHelper";
import Tooltip from "../ui/Tooltip";
import Tilt3DCard from "../ui/Tilt3DCard";
import { SNAPPY_TRANSITION, TACTILE_PRESS } from "../../styles/motion";
import {
  toggleCompareItem,
  selectCompareItems,
  MAX_COMPARE_ITEMS,
} from "../../features/compare/compareSlice";
import { addToWishlistApi, removeFromWishlistApi } from "../../api/wishlistApi";
import { formatCurrency } from "../../utils/format";
import { showErrorToast, showSuccessToast, showWarningToast, showInfoToast } from "../../utils/toastHelper";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import QuickVariantModal from "./QuickVariantModal";

const ProductCard = ({ product, variant = "default" }) => {
  const { t } = useTranslation("catalog");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector((state) => state.user.user);
  const compareItems = useSelector(selectCompareItems);
  const isInCompare = compareItems.some((item) => Number(item.id) === Number(product?.id));
  const userId = user?.id;
  const token = user?.accessToken;

  const [loadingCart, setLoadingCart] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [showQuickModal, setShowQuickModal] = useState(false);
  const [fullProduct, setFullProduct] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const justAddedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (justAddedTimerRef.current) {
        window.clearTimeout(justAddedTimerRef.current);
      }
    };
  }, []);

  // Initialize wishlist status if user is logged in
  React.useEffect(() => {
    if (userId && product.wishlists) {
      const wishlisted = product.wishlists.some((w) => w.userId === userId);
      setIsWishlisted(wishlisted);
    }
  }, [userId, product.wishlists]);

  const {
    id,
    name,
    slug,
    price,
    displayPrice,
    discount = 0,
    stock,
    totalStock,
    sold,
    image,
    isActive,
    reviews = [],
    flashSaleActive = false,
    flashSaleDiscount = 0,
    originalPrice: flashOriginalPrice,
    basePrice,
    hasVariants,
  } = product;

  // Tính toán tồn kho thực tế: hỗ trợ cả totalStock (backend DB field), stock và tổng biến thể
  const effectiveStock = useMemo(() => {
    const rawStock = product.totalStock ?? product.stock;
    if (rawStock != null && Number(rawStock) > 0) return Number(rawStock);
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      const variantStock = product.variants.reduce(
        (sum, v) => sum + Number(v.stock || v.quantity || 0),
        0
      );
      if (variantStock > 0) return variantStock;
    }
    return rawStock != null ? Number(rawStock) : 0;
  }, [product.totalStock, product.stock, product.variants]);

  const handleWishlist = async (e) => {
    e.stopPropagation();
    if (!userId) return showWarningToast(t("products.loginToWishlist"));

    const prevWishlisted = isWishlisted;
    setIsWishlisted(!prevWishlisted);
    try {
      if (prevWishlisted) {
        await removeFromWishlistApi(id);
        showInfoToast(t("products.removedFromWishlist"));
      } else {
        await addToWishlistApi(id);
        showSuccessToast(t("products.addedToWishlist"));
      }
    } catch (error) {
      setIsWishlisted(prevWishlisted);
      showErrorToast(error, t("products.wishlistUpdateError"));
    }
  };

  const handleToggleCompare = (e) => {
    e.stopPropagation();
    if (!id) return;
    if (!isInCompare && compareItems.length >= MAX_COMPARE_ITEMS) {
      return showWarningToast(t("products.maxCompareWarning", { max: MAX_COMPARE_ITEMS }));
    }
    dispatch(
      toggleCompareItem({
        id,
        slug,
        name,
        image,
        price: finalPrice,
        categoryName: product?.category?.name || null,
        brandName: product?.brand?.name || null,
      })
    );
    showInfoToast(
      isInCompare
        ? t("products.removedFromCompareToast", { name })
        : t("products.addedToCompareToast", { name }),
    );
  };

  const reviewCount =
    product.reviewCount ??
    product.reviewsCount ??
    product.totalReviews ??
    (Array.isArray(reviews) ? reviews.length : 0);

  const avgRating = useMemo(() => {
    if (product.avgRating != null && !isNaN(product.avgRating) && Number(product.avgRating) > 0) {
      return Number(product.avgRating);
    }
    if (product.averageRating != null && !isNaN(product.averageRating) && Number(product.averageRating) > 0) {
      return Number(product.averageRating);
    }
    if (product.rating != null && !isNaN(product.rating) && Number(product.rating) > 0) {
      return Number(product.rating);
    }
    const list = Array.isArray(reviews) ? reviews : [];
    if (!list.length) return null;
    return (
      list.reduce((sum, r) => sum + (r.rating || 0), 0) / list.length
    );
  }, [reviews, product.avgRating, product.averageRating, product.rating]);

  // Tổng hợp % giảm giá: ưu tiên flash sale > discount % thông thường
  // Backend đã tính sẵn discountPercent trong applyFlashSaleToProduct
  const effectiveDiscountPct = flashSaleActive
    ? flashSaleDiscount
    : Number(product.discountPercent ?? discount ?? 0);

  // Giá gốc (trước giảm giá)
  const productOriginalPrice = Number(product.basePrice || price || 0);

  // Giá hiển thị cuối (luôn đi qua calculateFinalPrice nếu thiếu displayPrice)
  const finalPrice = Number(displayPrice || calculateFinalPrice(product));

  const handleAddToCartClick = async (e) => {
    e.stopPropagation();
    if (!isActive) return showErrorToast(t("products.discontinuedError"));

    setLoadingCart(true);
    try {
      const knownHasVariants =
        hasVariants === true ||
        hasVariants === 1 ||
        hasVariants === "true" ||
        (Array.isArray(product?.variants) && product.variants.length > 0);

      let fullP = null;
      if (knownHasVariants) {
        try {
          const res = await getProductByIdApi(id);
          const fetchedProduct =
            res?.product || (res?.data && res.data.id ? res.data : null);
          if ((res?.errCode === 0 || res?.success === true) && fetchedProduct) {
            fullP = fetchedProduct;
            const checkHasVariants =
              fullP.hasVariants === true ||
              fullP.hasVariants === 1 ||
              fullP.hasVariants === "true" ||
              (Array.isArray(fullP.variants) && fullP.variants.length > 0);

            if (checkHasVariants) {
              setFullProduct(fullP);
              setShowQuickModal(true);
              return;
            }
          }
        } catch (err) {
          console.error("Fetch product for cart error:", err);
          if (Array.isArray(product?.variants) && product.variants.length > 0) {
            setFullProduct(product);
            setShowQuickModal(true);
            return;
          }
          if (hasVariants) {
            showErrorToast(t("products.selectVariantOnDetail"));
            navigate(`/product-detail/${slug || id}`);
            return;
          }
        }
      }

      if (!fullP && Array.isArray(product?.variants) && product.variants.length > 0) {
        setFullProduct(product);
        setShowQuickModal(true);
        return;
      }

      if (!fullP && hasVariants) {
        showErrorToast(t("products.selectVariantOnDetail"));
        navigate(`/product-detail/${slug || id}`);
        return;
      }

      const currentStock = fullP
        ? (fullP.totalStock ?? fullP.stock ?? effectiveStock)
        : effectiveStock;

      if (currentStock < 1) {
        return showErrorToast(t("products.temporarilyOutOfStock"));
      }

      await executeAddToCart(id, false);
    } finally {
      setLoadingCart(false);
    }
  };

  const executeAddToCart = async (targetId, isVariant = false, showToast = true) => {
    const resolvedProduct = fullProduct || product;
    const resolvedVariantId = isVariant && targetId ? targetId : null;
    const resolvedVariant =
      resolvedVariantId && Array.isArray(resolvedProduct?.variants)
        ? resolvedProduct.variants.find(
            (v) => Number(v.id) === Number(resolvedVariantId),
          ) || null
        : null;

    if (!userId) {
      dispatch(
        addGuestCartItem({
          product: resolvedProduct,
          variant: resolvedVariant,
          quantity: 1,
        }),
      );
      if (showToast) {
        showSuccessToast(t("products.addedToCartToast"));
      }
      setJustAdded(true);
      if (justAddedTimerRef.current) window.clearTimeout(justAddedTimerRef.current);
      justAddedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1400);
      setShowQuickModal(false);
      return {
        id: `guest_${id}_${resolvedVariantId || "base"}`,
        productId: id,
        variantId: resolvedVariantId,
        product: resolvedProduct,
        variant: resolvedVariant,
        quantity: 1,
        finalPrice: calculateFinalPrice(resolvedProduct, resolvedVariant),
      };
    }

    setLoadingCart(true);
    try {
      const payload = {
        productId: id,
        variantId: resolvedVariantId,
        quantity: 1,
      };

      const res = await addCart(payload, token);

      const cartItem = {
        id: res.data.id,
        productId: res.data.productId,
        variantId: res.data.variantId,
        product: res.data.product,
        variant: res.data.variant,
        quantity: res.data.quantity,
        finalPrice: res.data.finalPrice,
      };

      dispatch(addCartItem(cartItem));

      if (showToast) {
        showSuccessToast(t("products.addedToCartToast"));
      }
      setJustAdded(true);
      if (justAddedTimerRef.current) window.clearTimeout(justAddedTimerRef.current);
      justAddedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1400);
      setShowQuickModal(false);
      return cartItem; // Trả về để dùng cho Mua ngay
    } catch (err) {
      console.error(err);
      showErrorToast(err, t("products.addToCartError"));
      return null;
    } finally {
      setLoadingCart(false);
    }
  };

  const handleBuyNow = async (targetId, isVariant = false) => {
    const resolvedProduct = fullProduct || product;
    const resolvedVariantId = isVariant && targetId ? targetId : null;
    const resolvedVariant =
      resolvedVariantId && Array.isArray(resolvedProduct?.variants)
        ? resolvedProduct.variants.find((v) => Number(v.id) === Number(resolvedVariantId)) || null
        : null;
    const buyNowItem = {
      id: `buynow_${id}_${resolvedVariantId || "base"}`,
      productId: id,
      variantId: resolvedVariantId,
      quantity: 1,
      product: resolvedProduct,
      variant: resolvedVariant,
      finalPrice: calculateFinalPrice(resolvedProduct, resolvedVariant),
    };
    dispatch(setBuyNowCheckout([buyNowItem]));
    setShowQuickModal(false);
    if (!userId) {
      showInfoToast(t("products.loginToCheckout"));
      navigate("/login?redirect=/checkout");
      return;
    }
    navigate("/checkout", {
      state: {
        selectedItems: [buyNowItem],
        mode: "buy_now",
      },
    });
  };

  return (
    <>
      <Tilt3DCard
        maxTilt={4.5}
        glareOpacity={0.11}
        disabled={variant === "swiss" || isActive === false}
        className="rounded-[var(--radius-md)]"
      >
      <Motion.article
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={SNAPPY_TRANSITION}
        viewport={{ once: true }}
        className={`group relative flex flex-col h-full bg-[var(--surface-1)] overflow-hidden transition-colors duration-150 cursor-pointer min-w-0 ${
          variant === "swiss"
            ? "rounded-none border-0 hover:bg-[var(--surface-2)]/40"
            : "rounded-[var(--radius-md)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:shadow-md hover:shadow-slate-900/5 dark:hover:shadow-black/30"
        } ${isActive === false ? "opacity-60 grayscale pointer-events-none" : ""}`}
        onMouseEnter={() => {
          const targetSlug = slug || id;
          if (!targetSlug) return;
          queryClient.prefetchQuery({
            queryKey: ["product", "detail", targetSlug],
            staleTime: 60 * 1000,
            queryFn: async () => {
              const res = await getProductBySlugApi(targetSlug);
              if (res?.errCode !== 0 && res?.success !== true) {
                throw new Error(res?.errMessage || "PRODUCT_NOT_FOUND");
              }
              return res.product || res.data;
            },
          });
        }}
        onClick={() => navigate(`/product-detail/${slug || id}`)}
      >
        {/* Image Container */}
        <div className="relative h-32 sm:h-36 overflow-hidden bg-[var(--surface-0)] p-2 flex items-center justify-center border-b border-[var(--border-subtle)]">
          <img
            src={image || "/images/no-image.png"}
            alt={name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain p-1 mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
          />

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            {effectiveStock <= 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-800/90 dark:bg-slate-700 text-white text-[10px] font-bold shadow-sm">
                {t("products.outOfStock")}
              </span>
            )}
            {flashSaleActive && effectiveDiscountPct > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold shadow-sm shadow-red-500/30">
                <FiZap className="size-3 fill-current" aria-hidden="true" />
                <span>-{Math.round(effectiveDiscountPct)}%</span>
              </span>
            ) : effectiveDiscountPct > 0 ? (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow-sm shadow-blue-500/20">
                -{Math.round(effectiveDiscountPct)}%
              </span>
            ) : null}
          </div>

          {/* Wishlist & Compare Buttons (Progressive Disclosure on desktop hover/focus) */}
          <div className="absolute top-2 right-2 z-20 flex flex-col gap-1">
            <Tooltip content={isWishlisted ? t("products.removeFromWishlist") : t("products.addToWishlist")} side="left">
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={isWishlisted ? t("products.removeFromWishlist") : t("products.addToWishlist")}
                className={`size-9 sm:size-7 flex items-center justify-center bg-[var(--surface-1)] border border-[var(--border-subtle)] rounded-[var(--radius-sm)] transition-all active:scale-95 group/heart cursor-pointer ${
                  isWishlisted ? "opacity-100" : "sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                }`}
              >
                {isWishlisted ? (
                  <FaHeart className="size-3.5 text-rose-500 fill-current" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <FiHeart
                    className="size-3.5 text-[var(--text-secondary)] group-hover/heart:text-rose-500 transition-colors"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
              </button>
            </Tooltip>

            <Tooltip content={isInCompare ? t("products.inCompareTray") : t("products.addToCompare")} side="left">
              <button
                type="button"
                onClick={handleToggleCompare}
                aria-label={isInCompare ? t("products.removeFromCompare") : t("products.addToCompare")}
                className={`size-9 sm:size-7 flex items-center justify-center border rounded-[var(--radius-sm)] transition-all active:scale-95 cursor-pointer ${
                  isInCompare
                    ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] opacity-100"
                    : "bg-[var(--surface-1)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--accent-primary)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                }`}
              >
                <ArrowLeftRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </Tooltip>
          </div>

          {/* Mobile quick add button */}
          <div className="absolute bottom-3 right-3 lg:hidden">
            <Tooltip content={effectiveStock <= 0 ? t("products.outOfStock") : t("products.addToCart")} side="left">
              <button
                type="button"
                onClick={handleAddToCartClick}
                disabled={loadingCart || effectiveStock <= 0}
                aria-label={effectiveStock <= 0 ? t("products.outOfStock") : t("products.addToCart")}
                className={`size-10 min-h-[40px] min-w-[40px] rounded-xl text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer disabled:bg-surface-400 disabled:shadow-none disabled:cursor-not-allowed ${
                  justAdded
                    ? "bg-emerald-600 shadow-emerald-500/25"
                    : "bg-primary shadow-blue-500/25"
                }`}
              >
                {justAdded ? (
                  <Check className="size-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <FiShoppingCart className="size-4" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </Tooltip>
          </div>

          {/* Desktop hover action */}
          <div className="absolute inset-x-0 bottom-0 p-3 translate-y-full group-hover:translate-y-0 transition-all duration-200 z-20 bg-white/95 dark:bg-dark-surface/95 md:backdrop-blur-md border-t border-slate-100 dark:border-slate-800 hidden lg:block">
            <Motion.button
              type="button"
              {...TACTILE_PRESS}
              className={`w-full py-2 text-white text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer flex items-center justify-center gap-1.5 disabled:bg-surface-400 disabled:shadow-none disabled:cursor-not-allowed ${
                justAdded
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20"
                  : "bg-primary hover:bg-primary-hover shadow-blue-500/20"
              }`}
              onClick={handleAddToCartClick}
              disabled={loadingCart || effectiveStock <= 0}
            >
              {justAdded ? (
                <Check className="size-4" strokeWidth={2} aria-hidden="true" />
              ) : (
                <FiShoppingCart className="size-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              {justAdded
                ? t("products.addedToCart")
                : effectiveStock <= 0
                ? t("products.outOfStock")
                : loadingCart
                ? t("products.adding")
                : t("products.addToCart")}
            </Motion.button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-3.5 sm:p-4 flex flex-col flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0 min-h-[16px]">
            <p className="text-[11px] font-bold text-primary dark:text-blue-400 uppercase tracking-wide truncate min-w-0">
              {product.brand?.name || ""}
            </p>
            {/* Stock indicator */}
            <span className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 font-medium shrink-0 whitespace-nowrap">
              <span className={`size-1.5 rounded-full ${effectiveStock > 0 ? "bg-emerald-500" : "bg-red-500"}`}></span>
              {effectiveStock > 0 ? t("products.inStock") : t("products.outOfStockShort")}
            </span>
          </div>

          <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug mb-2 h-[2.15rem] sm:h-[2.5rem] group-hover:text-primary dark:group-hover:text-blue-400 transition-colors break-words [overflow-wrap:anywhere]">
            {name}
          </h3>

          {/* Mini Specs - Attributes (reserved height to prevent card text shift) */}
          <div className="flex items-center gap-1 mb-2 min-h-[22px] overflow-hidden">
            {product.attributes &&
              product.attributes
                .filter((attr) =>
                  ["ram", "rom", "refresh_rate"].includes(attr.attribute?.code),
                )
                .slice(0, 3)
                .map((attr, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 bg-slate-50 dark:bg-slate-800/80 text-[10px] font-medium text-slate-600 dark:text-slate-300 rounded-md border border-slate-100 dark:border-slate-800 truncate max-w-[90px]"
                  >
                    {attr.value}
                  </span>
                ))}
          </div>

          <div className="flex items-center gap-1.5 mb-2.5 text-[10px] min-w-0 min-h-[16px]">
            {reviewCount > 0 && avgRating != null ? (
              <>
                <div className="flex items-center gap-1 shrink-0">
                  <div
                    className="flex text-amber-400 text-[9px] gap-0.5"
                    aria-label={t("products.ratingAria", { rating: Number(avgRating).toFixed(1) })}
                  >
                    {Array.from({ length: 5 }).map((_, i) => (
                      <FaStar
                        key={i}
                        className={`size-2.5 ${
                          Number(avgRating) >= i + 1
                            ? "fill-current"
                            : "text-slate-200 dark:text-slate-700"
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums text-[10px] leading-none">
                    {Number(avgRating).toFixed(1)}
                  </span>
                </div>
                <span className="tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                  ({reviewCount})
                </span>
              </>
            ) : (
              <span className="text-[10px] font-medium text-[var(--text-muted)] truncate">
                {t("products.noReviewsYet")}
              </span>
            )}
            {sold > 0 && (
              <span className="tabular-nums text-slate-600 dark:text-slate-300 ml-auto truncate">
                {t("products.soldCount", { count: sold })}
              </span>
            )}
          </div>

          <div className="mt-auto pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 min-w-0 min-h-[42px]">
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <p className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-none tabular-nums truncate">
                {formatCurrency(finalPrice)}
              </p>
              {effectiveDiscountPct > 0 && productOriginalPrice > finalPrice ? (
                <p className="text-[10px] text-slate-600 dark:text-slate-400 line-through tabular-nums leading-none mt-1 truncate">
                  {formatCurrency(productOriginalPrice)}
                </p>
              ) : (
                <span className="text-[10px] leading-none mt-1 opacity-0 select-none" aria-hidden="true">
                  0₫
                </span>
              )}
            </div>
          </div>
        </div>
      </Motion.article>
      </Tilt3DCard>

      {/* Quick Variant Selection Modal */}
      {fullProduct && (
        <QuickVariantModal
          isOpen={showQuickModal}
          onClose={() => setShowQuickModal(false)}
          product={fullProduct}
          onAdd={(variantId) => executeAddToCart(variantId, true)}
          onBuyNow={handleBuyNow}
        />
      )}
    </>
  );
};

export default React.memo(ProductCard);
