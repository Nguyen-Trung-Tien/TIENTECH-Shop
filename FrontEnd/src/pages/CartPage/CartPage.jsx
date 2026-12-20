import { ArrowLeft as FiArrowLeft, ArrowRight, ShoppingBag as FiShoppingBag, ChevronRight as FiChevronRight, Trash2 } from "lucide-react";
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
import { setCartCheckout } from "../../redux/checkoutSlice";
import { validateCart } from "../../api/cartApi";
import { showErrorToast, showWarningToast, showInfoToast, showSuccessToast } from "../../utils/toastHelper";
import { useSystemSettings } from "../../context/useSystemSettings";
import { useTranslation } from "react-i18next";
import { Award } from "lucide-react";
import SmartSuggestionCard from "../../components/shared/SmartSuggestionCard";
import { AlertBanner, PageShell, EmptyState, ErrorState } from "../../components/ui";
import { ConfirmDialog } from "../../components/shared";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";

const CartPage = () => {
  useDocumentMeta({
    title: "Giỏ hàng",
    description: "Quản lý sản phẩm đã chọn, áp dụng voucher và tiến hành thanh toán tại TIENTECH Shop.",
    canonicalPath: "/cart",
  });
  const { t } = useTranslation(["checkout", "common", "features"]);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { freeshipMinOrder } = useSystemSettings();
  const {
    cartItems,
    fetchCart,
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

  const loading = isInitializing || cartQueryLoading;
  const cartError = cartQueryError
    ? "Không thể tải giỏ hàng. Vui lòng thử lại."
    : null;

  // Sync selected items when cart first loads or transitions from guest to synced server IDs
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

  const handleConfirmRemove = async () => {
    if (!itemToRemove) return;
    setRemoving(true);
    try {
      await handleRemoveItem(itemToRemove.id);
      setSelectedItems((prev) => prev.filter((itemId) => itemId !== itemToRemove.id));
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
      const results = await Promise.allSettled(ids.map((id) => handleRemoveItem(id)));
      const removedIds = ids.filter((_, idx) => results[idx].status === "fulfilled");
      const failedCount = ids.length - removedIds.length;
      setSelectedItems((prev) => prev.filter((id) => !removedIds.includes(id)));
      setBulkRemoveOpen(false);
      if (removedIds.length > 0 && failedCount === 0) {
        showSuccessToast(`Đã xóa ${removedIds.length} sản phẩm khỏi giỏ hàng.`);
      } else if (removedIds.length > 0) {
        showWarningToast(`Đã xóa ${removedIds.length}/${ids.length} sản phẩm. Một số mục chưa xóa được.`);
      } else {
        showErrorToast("Không thể xóa các sản phẩm đã chọn.");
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
      return stock !== undefined && stock !== null && (Number(stock) <= 0 || item.quantity > Number(stock));
    });
    if (hasOutOfStockSelected) {
      return showWarningToast(t("checkout:cart.removeOutOfStockNotice"));
    }

    // Khách vãng lai: lưu chọn lựa vào checkoutSlice (sessionStorage) và điều hướng đăng nhập -> checkout
    if (!user?.id) {
      dispatch(setCartCheckout(itemsToCheckout));
      showInfoToast("Vui lòng đăng nhập để hoàn tất đơn hàng. Giỏ hàng của bạn sẽ được tự động đồng bộ!");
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
            appliedVoucher: appliedVoucher,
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

  return (
    <PageShell
      title={t("checkout:cart.title")}
      subtitle={t("checkout:cart.subtitle", { count: cartItems.length })}
      backTo="/"
      backLabel={t("checkout:cart.backHome")}
      maxWidthClass="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      {cartItems.length > 0 && (
        <AlertBanner variant="error" message={cartError} onRetry={loadCart} className="mb-6" />
      )}

      {!user?.id && cartItems.length > 0 && (
        <div className="mb-6 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-200">
          <span>
            {t("checkout:cart.guestBanner")}
          </span>
          <Link
            to="/login?redirect=/cart"
            className="inline-flex items-center gap-1 font-black text-primary hover:underline shrink-0"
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-8 space-y-5 min-w-0">
              {/* Free Shipping Progress Widget */}
              <div className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-dark-surface border border-slate-100 dark:border-slate-800 shadow-xs">
                {(() => {
                  const freeShipThreshold = Number(freeshipMinOrder) || 500000;
                  const percent = Math.min(100, Math.round((subtotal / freeShipThreshold) * 100));
                  const remaining = freeShipThreshold - subtotal;
                  return (
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold mb-2.5">
                        <span className="text-slate-700 dark:text-slate-200 flex items-center gap-2 min-w-0 truncate">
                          <span className="size-2 rounded-full bg-emerald-500 shrink-0"></span>
                          <span className="truncate">
                            {remaining <= 0
                              ? t("checkout:cart.freeShipReached")
                              : t("checkout:cart.freeShipRemaining", {
                                  amount: `${remaining.toLocaleString("vi-VN")} ₫`,
                                })}
                          </span>
                        </span>
                        <span className="text-primary dark:text-blue-400 font-bold ml-2 shrink-0 tabular-nums">{percent}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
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

              <div className="rounded-2xl bg-white dark:bg-dark-surface border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/30 flex justify-between items-center">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      id="select-all-cart"
                      className="size-4 rounded-md border-slate-300 dark:border-slate-700 text-primary focus:ring-primary dark:bg-slate-900 cursor-pointer"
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
                    <label htmlFor="select-all-cart" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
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
                        <span>Xóa đã chọn ({selectedItems.length})</span>
                      </button>
                    )}
                    <span className="hidden sm:inline-flex text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full">
                      {t("checkout:cart.authenticBadge")}
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cartItems.map((item) => (
                    <CartItem
                      key={item.id}
                      item={item}
                      onUpdateQty={handleUpdateQty}
                      onRemove={handleRemove}
                      onSelect={toggleSelect}
                      isSelected={selectedItems.includes(item.id)}
                    />
                  ))}
                </div>
              </div>

              {/* Voucher Area */}
              <div className="bg-white dark:bg-[#111c33] rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/80 dark:border-slate-700/70">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight mb-4">
                  {t("checkout:cart.vouchersTitle")}
                </h3>
                <VoucherSelector
                  subtotal={subtotal}
                  appliedVoucher={appliedVoucher}
                  onApply={(v) => dispatch(applyVoucher(v))}
                  onRemove={() => dispatch(removeVoucher())}
                />
              </div>
            </div>

            <aside className="lg:col-span-4 sticky top-20">
              <OrderSummary
                items={cartItems.filter((i) => selectedItems.includes(i.id))}
                subtotal={subtotal}
                appliedVoucher={appliedVoucher}
                onCheckout={handleCheckOut}
                loading={isValidating}
              />
            </aside>
          </div>
        )}

      {/* Sticky Mobile Checkout Bar */}
      {cartItems.length > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#111c33]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-700/80 px-4 py-3 shadow-lg flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t("checkout:cartSummary.subtotalItems", { count: selectedItems.length })}
            </p>
            <p className="text-base font-bold text-blue-600 dark:text-blue-400 tabular-nums truncate">
              {subtotal.toLocaleString("vi-VN")}₫
            </p>
          </div>
          <button
            type="button"
            disabled={selectedItems.length === 0 || isValidating}
            onClick={handleCheckOut}
            className="h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>{t("checkout:cartSummary.proceedCheckout")}</span>
            <ArrowRight className="size-4" />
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
        title="Xóa nhiều sản phẩm"
        message={`Bạn có chắc muốn xóa ${selectedItems.length} sản phẩm đã chọn khỏi giỏ hàng?`}
        confirmText={`Xóa ${selectedItems.length} sản phẩm`}
        variant="danger"
        loading={removing}
      />
    </PageShell>
  );
};

export default CartPage;
