import {
  ArrowRight,
  ShoppingBag as FiShoppingBag,
  Trash2,
  Award,
  Sparkles,
  Plus,
  Loader2,
} from "lucide-react";
import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { useCart } from "../../hooks/useCart";
import CartItem from "../../components/Cart/CartItem";
import OrderSummary from "../../components/Cart/OrderSummary";
import { CartSkeleton } from "../../components/Loading";
import VoucherSelector from "../../components/Cart/VoucherSelector";
import { applyVoucher, removeVoucher } from "../../redux/cartSlice";
import { setBuyNowCheckout, setCartCheckout } from "../../redux/checkoutSlice";
import { validateCart } from "../../api/cartApi";
import { addToWishlistApi } from "../../api/wishlistApi";
import { getAllProductApi, getProductByIdApi } from "../../api/productApi";
import QuickVariantModal from "../../components/ProductCard/QuickVariantModal";
import { getRecentlyViewed } from "../../utils/recentlyViewed";
import { formatCurrency } from "../../utils/format";
import {
  showErrorToast,
  showWarningToast,
  showInfoToast,
  showSuccessToast,
} from "../../utils/toastHelper";
import { useSystemSettings } from "../../context/useSystemSettings";
import { useTranslation } from "react-i18next";
import SmartSuggestionCard from "../../components/shared/SmartSuggestionCard";
import { AlertBanner, PageShell, EmptyState, ErrorState } from "../../components/ui";
import { ConfirmDialog } from "../../components/shared";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";

const CartPage = () => {
  const { t, i18n } = useTranslation(["checkout", "common", "features"]);
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";

  useDocumentMeta({
    title: t("checkout:cart.title"),
    description: t("checkout:cart.metaDesc"),
    canonicalPath: "/cart",
  });

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { freeshipMinOrder, defaultShippingFee } = useSystemSettings();
  const {
    cartItems,
    fetchCart,
    handleAddToCart,
    handleUpdateQty,
    handleRemoveItem,
    calculateSubtotal,
  } = useCart();
  const appliedVoucher = useSelector((state) => state.cart.appliedVoucher);
  const user = useSelector((state) => state.user.user);
  const isInitializing = useSelector((state) => state.user.isInitializing);

  const [selectedItems, setSelectedItems] = useState([]);
  const [isValidating, setIsValidating] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);
  const [bulkRemoveOpen, setBulkRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [addingProductId, setAddingProductId] = useState(null);
  const [quickVariantProduct, setQuickVariantProduct] = useState(null);

  const {
    isLoading: cartQueryLoading,
    error: cartQueryError,
    refetch: loadCart,
  } = useQuery({
    queryKey: ["cart", user?.id || "guest"],
    enabled: !isInitializing,
    staleTime: 15 * 1000,
    queryFn: () => fetchCart(),
  });

  const recentProducts = useMemo(() => getRecentlyViewed(), []);
  const { data: fallbackProducts = [] } = useQuery({
    queryKey: ["cart-cross-sell-fallback"],
    enabled: recentProducts.length < 4,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await getAllProductApi(1, 8);
      const payload = res?.data ?? res;
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.products)) return payload.products;
      if (Array.isArray(payload?.items)) return payload.items;
      return [];
    },
  });

  const suggestedProducts = useMemo(() => {
    const inCartIds = new Set(
      cartItems.map((i) => String(i.productId || i.product?.id || "")),
    );
    const merged = [...recentProducts, ...fallbackProducts];
    const seen = new Set();
    const result = [];
    for (const p of merged) {
      if (!p || !p.id) continue;
      const key = String(p.id);
      if (inCartIds.has(key) || seen.has(key)) continue;
      seen.add(key);
      result.push(p);
      if (result.length >= 4) break;
    }
    return result;
  }, [recentProducts, fallbackProducts, cartItems]);

  const loading = isInitializing || cartQueryLoading;
  const cartError = cartQueryError ? t("checkout:cart.loadErrorDesc") : null;

  useEffect(() => {
    if (cartItems.length > 0 && !isInitialized) {
      setSelectedItems(cartItems.map((i) => i.id));
      setIsInitialized(true);
      return;
    }
    if (cartItems.length > 0 && user?.id) {
      const hasStaleGuestSelection = selectedItems.some((id) =>
        String(id).startsWith("guest_"),
      );
      const hasServerItems = cartItems.some(
        (i) => !String(i.id).startsWith("guest_"),
      );
      if (hasStaleGuestSelection && hasServerItems) {
        setSelectedItems(cartItems.map((i) => i.id));
      }
    }
  }, [cartItems, isInitialized, user?.id, selectedItems]);

  const subtotal = useMemo(
    () => calculateSubtotal(selectedItems),
    [selectedItems, calculateSubtotal],
  );

  // Auto-remove applied voucher if cart subtotal drops below minOrderValue
  useEffect(() => {
    if (!appliedVoucher) return;
    const minOrder = Number(appliedVoucher.minOrderValue || 0);
    if (subtotal === 0 || (minOrder > 0 && subtotal < minOrder)) {
      dispatch(removeVoucher());
      if (subtotal > 0) {
        showInfoToast(
          t("checkout:cart.voucherRemovedMinOrder", {
            code: appliedVoucher.code,
            min: formatCurrency(minOrder),
          }),
        );
      }
    }
  }, [subtotal, appliedVoucher, dispatch, t]);

  const freeShipThreshold = Number(freeshipMinOrder) || 1000000;
  const shippingFee =
    subtotal >= freeShipThreshold || subtotal === 0
      ? 0
      : Number(defaultShippingFee || 0);
  const discountAmount = appliedVoucher
    ? Number(appliedVoucher.discountAmount || 0)
    : 0;
  const mobileFinalTotal = Math.max(0, subtotal + shippingFee - discountAmount);

  const toggleSelect = (id) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleRemove = (itemOrId) => {
    const found =
      typeof itemOrId === "object" && itemOrId !== null
        ? itemOrId
        : cartItems.find((i) => i.id === itemOrId) || { id: itemOrId };
    setItemToRemove(found);
  };

  const handleQuickAddSuggested = async (prod) => {
    if (!prod?.id || addingProductId) return;
    if (prod.isActive === false) {
      showErrorToast(t("errors:PRODUCT_NOT_FOUND", { defaultValue: "Sản phẩm đã ngưng kinh doanh!" }));
      return;
    }

    setAddingProductId(prod.id);
    try {
      let resolvedProduct = prod;
      const shouldFetchDetail =
        prod.hasVariants === true ||
        prod.hasVariants === 1 ||
        prod.hasVariants === "true" ||
        prod.hasVariants === undefined;

      if (shouldFetchDetail) {
        try {
          const res = await getProductByIdApi(prod.id);
          const fetched = res?.product || (res?.data?.id ? res.data : null);
          if ((res?.errCode === 0 || res?.success === true) && fetched) {
            resolvedProduct = fetched;
          }
        } catch {
          // Fall back to existing product payload
        }
      }

      const hasVariants =
        resolvedProduct.hasVariants === true ||
        resolvedProduct.hasVariants === 1 ||
        resolvedProduct.hasVariants === "true" ||
        (Array.isArray(resolvedProduct.variants) && resolvedProduct.variants.length > 0);

      if (hasVariants) {
        setQuickVariantProduct(resolvedProduct);
        return;
      }

      const added = await handleAddToCart(resolvedProduct, null, 1);
      if (added?.id) {
        setSelectedItems((prev) => (prev.includes(added.id) ? prev : [...prev, added.id]));
      }
    } finally {
      setAddingProductId(null);
    }
  };

  const handleQuickVariantAdd = async (variantId) => {
    if (!quickVariantProduct) return;
    const variantObj = Array.isArray(quickVariantProduct.variants)
      ? quickVariantProduct.variants.find((v) => Number(v.id) === Number(variantId)) || null
      : null;
    const added = await handleAddToCart(quickVariantProduct, variantObj, 1);
    if (added) {
      if (added.id) {
        setSelectedItems((prev) => (prev.includes(added.id) ? prev : [...prev, added.id]));
      }
      setQuickVariantProduct(null);
    }
  };

  const handleQuickVariantBuyNow = (variantId) => {
    if (!quickVariantProduct) return;
    const variantObj = Array.isArray(quickVariantProduct.variants)
      ? quickVariantProduct.variants.find((v) => Number(v.id) === Number(variantId)) || null
      : null;
    const buyNowItem = {
      id: `buynow_${quickVariantProduct.id}_${variantObj?.id || "base"}`,
      productId: quickVariantProduct.id,
      variantId: variantObj?.id || null,
      quantity: 1,
      product: quickVariantProduct,
      variant: variantObj,
    };
    dispatch(setBuyNowCheckout([buyNowItem]));
    setQuickVariantProduct(null);
    if (!user?.id) {
      navigate("/login?redirect=/checkout");
      return;
    }
    navigate("/checkout", { state: { selectedItems: [buyNowItem], mode: "buy_now" } });
  };

  const handleMoveToWishlist = async (item) => {
    const productId = item?.productId || item?.product?.id;
    if (!productId) return;
    if (!user?.id) {
      showInfoToast(t("checkout:cart.loginForWishlist"));
      navigate("/login?redirect=/cart");
      return;
    }
    try {
      await addToWishlistApi(productId);
      await handleRemoveItem(item.id);
      setSelectedItems((prev) => prev.filter((id) => id !== item.id));
      showSuccessToast(t("checkout:cart.movedToWishlistSuccess"));
    } catch {
      showErrorToast(t("checkout:cart.movedToWishlistError"));
    }
  };

  const handleConfirmRemove = async () => {
    if (!itemToRemove) return;
    setRemoving(true);
    try {
      await handleRemoveItem(itemToRemove.id);
      setSelectedItems((prev) =>
        prev.filter((itemId) => itemId !== itemToRemove.id),
      );
      setItemToRemove(null);
    } catch {
      // Error handled in useCart
    } finally {
      setRemoving(false);
    }
  };

  const handleConfirmBulkRemove = async () => {
    if (selectedItems.length === 0) return;
    const ids = [...selectedItems];
    setRemoving(true);
    try {
      const results = await Promise.allSettled(
        ids.map((id) => handleRemoveItem(id)),
      );
      const removedIds = ids.filter(
        (_, idx) => results[idx].status === "fulfilled",
      );
      const failedCount = ids.length - removedIds.length;
      setSelectedItems((prev) => prev.filter((id) => !removedIds.includes(id)));
      setBulkRemoveOpen(false);
      if (removedIds.length > 0 && failedCount === 0) {
        showSuccessToast(
          t("checkout:cart.bulkRemoveSuccess", { count: removedIds.length }),
        );
      } else if (removedIds.length > 0) {
        showWarningToast(
          t("checkout:cart.bulkRemovePartial", {
            removed: removedIds.length,
            total: ids.length,
          }),
        );
      } else {
        showErrorToast(t("checkout:cart.bulkRemoveError"));
      }
    } finally {
      setRemoving(false);
    }
  };

  const handleCheckOut = async () => {
    const itemsToCheckout = cartItems.filter((i) =>
      selectedItems.includes(i.id),
    );
    if (itemsToCheckout.length === 0) {
      return showWarningToast(t("checkout:cart.selectAtLeastOne"));
    }

    const hasOutOfStockSelected = itemsToCheckout.some((item) => {
      const stock = item.variant?.stock ?? item.product?.stock;
      return (
        stock !== undefined &&
        stock !== null &&
        (Number(stock) <= 0 || item.quantity > Number(stock))
      );
    });
    if (hasOutOfStockSelected) {
      return showWarningToast(t("checkout:cart.removeOutOfStockNotice"));
    }

    if (!user?.id) {
      dispatch(setCartCheckout(itemsToCheckout));
      showInfoToast(t("checkout:cart.guestCheckoutRedirect"));
      navigate("/login?redirect=/checkout");
      return;
    }

    setIsValidating(true);
    try {
      const response = await validateCart(itemsToCheckout);
      if (response.errCode === 0) {
        const { items, hasChanged, totalAmount } = response.data;

        if (hasChanged) {
          showInfoToast(t("checkout:cart.validationChanged"));
          await fetchCart();
          return;
        }

        dispatch(setCartCheckout(items));
        navigate("/checkout", {
          state: {
            selectedItems: items,
            subtotal: totalAmount,
            appliedVoucher,
            mode: "cart",
          },
        });
      } else {
        showErrorToast(
          response?.error?.code ? response : response?.errMessage,
          t("checkout:cart.validationError"),
        );
      }
    } catch (error) {
      console.error("Checkout validation error:", error);
      showErrorToast(error, t("checkout:cart.validationNetworkError"));
    } finally {
      setIsValidating(false);
    }
  };

  if (loading) return <CartSkeleton />;

  const freeShipPercent = Math.min(
    100,
    Math.round((subtotal / freeShipThreshold) * 100),
  );
  const freeShipRemaining = freeShipThreshold - subtotal;

  return (
    <PageShell
      title={t("checkout:cart.title")}
      subtitle={t("checkout:cart.subtitle", { count: cartItems.length })}
      backTo="/"
      backLabel={t("checkout:cart.backHome")}
      maxWidthClass="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {/* 3-Step Funnel Stepper */}
      <nav
        aria-label={t("checkout:cart.progressAria")}
        className="mb-6 p-3.5 sm:p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 overflow-x-auto"
      >
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[var(--accent-primary)] shrink-0">
          <span className="size-6 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center font-mono text-[11px] shrink-0">
            1
          </span>
          <span>{t("common:nav.cart")}</span>
        </div>
        <div className="flex-1 h-0.5 bg-[var(--border-subtle)] min-w-[20px]" />
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] shrink-0">
          <span className="size-6 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)] flex items-center justify-center font-mono text-[11px] shrink-0">
            2
          </span>
          <span>{t("checkout:title")}</span>
        </div>
        <div className="flex-1 h-0.5 bg-[var(--border-subtle)] min-w-[20px]" />
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] shrink-0">
          <span className="size-6 rounded-full bg-[var(--surface-2)] text-[var(--text-muted)] flex items-center justify-center font-mono text-[11px] shrink-0">
            3
          </span>
          <span>{t("checkout:stepComplete")}</span>
        </div>
      </nav>

      {cartItems.length > 0 && (
        <AlertBanner
          variant="error"
          message={cartError}
          onRetry={loadCart}
          className="mb-6"
        />
      )}

      {!user?.id && cartItems.length > 0 && (
        <div className="mb-6 rounded-xl border border-blue-500/25 bg-[var(--accent-primary-subtle)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-primary)]">
          <span>{t("checkout:cart.guestBanner")}</span>
          <Link
            to="/login?redirect=/cart"
            className="inline-flex items-center gap-1 font-bold text-[var(--accent-primary)] hover:underline shrink-0"
          >
            <span>{t("checkout:cart.loginNow")}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {cartError && cartItems.length === 0 ? (
        <ErrorState
          title={t("checkout:cart.loadErrorTitle")}
          description={cartError}
          onRetry={loadCart}
        />
      ) : cartItems.length === 0 ? (
        <EmptyState
          icon={FiShoppingBag}
          title={t("checkout:cart.emptyTitle")}
          description={t("checkout:cart.emptyDescription")}
          actionLabel={t("checkout:cart.continueShopping")}
          onAction={() => navigate("/products")}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start pb-24 lg:pb-0">
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {/* Free Shipping Progress Widget */}
            <div className="rounded-xl p-4 sm:p-5 bg-[var(--surface-1)] border border-[var(--border-subtle)] shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
                <span className="text-[var(--text-primary)] flex items-center gap-2 min-w-0 truncate">
                  <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="truncate">
                    {freeShipRemaining <= 0
                      ? t("checkout:cart.freeShipReached")
                      : t("checkout:cart.freeShipRemaining", {
                          amount: `${freeShipRemaining.toLocaleString(numLocale)} ₫`,
                        })}
                  </span>
                </span>
                <span className="text-[var(--accent-primary)] font-mono font-bold ml-2 shrink-0 tabular-nums">
                  {freeShipPercent}%
                </span>
              </div>
              <div className="w-full h-2 bg-[var(--surface-2)] rounded-full overflow-hidden">
                <div
                  className="h-full w-full origin-left bg-[var(--accent-primary)] rounded-full transition-transform duration-500"
                  style={{ transform: `scaleX(${freeShipPercent / 100})` }}
                />
              </div>
            </div>

            {subtotal > 0 && (
              <SmartSuggestionCard
                icon={Award}
                tone="amber"
                title={t("features:smartPrompts.cartLoyaltyHint", {
                  points: Math.max(1, Math.floor(subtotal / 10000)),
                })}
                description={t("features:smartPrompts.cartVoucherHint")}
                ctaLabel={t("features:smartPrompts.viewLoyalty")}
                ctaTo="/loyalty"
              />
            )}

            <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[var(--border-subtle)] bg-[var(--surface-0)]/60 flex justify-between items-center gap-2">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="select-all-cart"
                    className="size-4 rounded border-[var(--border-strong)] text-[var(--accent-primary)] focus:ring-[var(--accent-primary)] cursor-pointer"
                    checked={
                      selectedItems.length === cartItems.length &&
                      cartItems.length > 0
                    }
                    onChange={() =>
                      setSelectedItems(
                        selectedItems.length === cartItems.length
                          ? []
                          : cartItems.map((i) => i.id),
                      )
                    }
                  />
                  <label
                    htmlFor="select-all-cart"
                    className="text-xs font-bold text-[var(--text-primary)] cursor-pointer"
                  >
                    {t("checkout:cart.selectAll", { count: cartItems.length })}
                  </label>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {selectedItems.length > 0 && (
                    <button
                      type="button"
                      disabled={removing}
                      onClick={() => setBulkRemoveOpen(true)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      <span>
                        {t("checkout:cart.deleteSelectedBtn", {
                          count: selectedItems.length,
                        })}
                      </span>
                    </button>
                  )}
                  <span className="hidden sm:inline-flex text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                    {t("checkout:cart.authenticBadge")}
                  </span>
                </div>
              </div>
              <div>
                {cartItems.map((item, idx) => (
                  <CartItem
                    key={item.id}
                    item={item}
                    isLast={idx === cartItems.length - 1}
                    onUpdateQty={handleUpdateQty}
                    onRemove={handleRemove}
                    onMoveToWishlist={handleMoveToWishlist}
                    onSelect={toggleSelect}
                    isSelected={selectedItems.includes(item.id)}
                  />
                ))}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 sticky top-20">
            <OrderSummary
              items={cartItems.filter((i) => selectedItems.includes(i.id))}
              subtotal={subtotal}
              appliedVoucher={appliedVoucher}
              onCheckout={handleCheckOut}
              loading={isValidating}
              voucherSection={
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                    {t("checkout:cart.vouchersTitle")}
                  </h3>
                  <VoucherSelector
                    subtotal={subtotal}
                    appliedVoucher={appliedVoucher}
                    onApply={(v) => dispatch(applyVoucher(v))}
                    onRemove={() => dispatch(removeVoucher())}
                  />
                </div>
              }
            />
          </aside>
        </div>
      )}

      {/* Cross-sell / Recently Viewed Strip */}
      {suggestedProducts.length > 0 && (
        <section className="mt-10 pb-20 lg:pb-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles
                className="size-4 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] tracking-tight">
                {t("checkout:cart.suggestedTitle")}
              </h2>
            </div>
            <Link
              to="/products"
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              {t("checkout:cart.viewAllProducts")}
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {suggestedProducts.map((prod) => {
              const price = Number(prod.displayPrice ?? prod.salePrice ?? prod.basePrice ?? prod.price ?? 0);
              const firstImg = prod.images?.[0];
              const thumbSrc =
                prod.image ||
                (typeof firstImg === "string" ? firstImg : firstImg?.imageUrl) ||
                "/images/no-image.png";
              const isAddingThis = addingProductId === prod.id;
              return (
                <div
                  key={prod.id}
                  className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3 sm:p-4 flex flex-col justify-between gap-3 hover:border-[var(--accent-primary)]/50 transition-colors"
                >
                  <Link
                    to={`/product-detail/${prod.slug || prod.id}`}
                    className="space-y-2.5 block"
                  >
                    <div className="aspect-square rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] p-3 overflow-hidden">
                      <img
                        src={thumbSrc}
                        alt={prod.name}
                        loading="lazy"
                        className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal"
                      />
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)] line-clamp-2 leading-snug">
                      {prod.name}
                    </p>
                  </Link>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    <span className="text-xs sm:text-sm font-extrabold font-mono text-[var(--accent-primary)] tabular-nums truncate">
                      {formatCurrency(price)}
                    </span>
                    <button
                      type="button"
                      disabled={isAddingThis}
                      onClick={() => handleQuickAddSuggested(prod)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-60 transition-colors shrink-0 cursor-pointer"
                    >
                      {isAddingThis ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus className="size-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">{t("checkout:cart.quickAddBtn")}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sticky Mobile Checkout Bar */}
      {cartItems.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--surface-1)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t("checkout:cartSummary.subtotalItems", {
                count: selectedItems.length,
              })}
            </p>
            <p className="text-base font-extrabold font-mono text-[var(--accent-primary)] tabular-nums truncate">
              {mobileFinalTotal.toLocaleString(numLocale)}₫
            </p>
          </div>
          <button
            type="button"
            disabled={selectedItems.length === 0 || isValidating}
            onClick={handleCheckOut}
            aria-label={t("checkout:cart.mobileCheckoutAria")}
            className="h-11 px-5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>{t("checkout:cartSummary.proceedCheckout")}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(itemToRemove)}
        onClose={() => setItemToRemove(null)}
        onConfirm={handleConfirmRemove}
        title={t("checkout:cart.removeConfirmTitle")}
        message={t("checkout:cart.removeConfirmMessage", {
          name: itemToRemove?.product?.name || "",
        })}
        confirmText={t("checkout:cart.removeConfirmButton")}
        variant="danger"
        loading={removing}
      />
      <ConfirmDialog
        isOpen={bulkRemoveOpen}
        onClose={() => setBulkRemoveOpen(false)}
        onConfirm={handleConfirmBulkRemove}
        title={t("checkout:cart.bulkRemoveTitle")}
        message={t("checkout:cart.bulkRemoveMessage", {
          count: selectedItems.length,
        })}
        confirmText={t("checkout:cart.bulkRemoveConfirm", {
          count: selectedItems.length,
        })}
        variant="danger"
        loading={removing}
      />

      {quickVariantProduct && (
        <QuickVariantModal
          product={quickVariantProduct}
          isOpen={Boolean(quickVariantProduct)}
          onClose={() => setQuickVariantProduct(null)}
          onAdd={handleQuickVariantAdd}
          onBuyNow={handleQuickVariantBuyNow}
        />
      )}
    </PageShell>
  );
};

export default CartPage;
