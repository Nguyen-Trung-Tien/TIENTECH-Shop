import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  AlertTriangle,
  ArrowRight,
  ShoppingCart,
  Truck,
} from "lucide-react";
import Drawer from "../ui/Drawer";
import { Button } from "../ui/Button";
import { ProgressBar } from "../ui/DataDisplay";
import ConfirmDialog from "../shared/ConfirmDialog";
import { closeCartDrawer } from "../../redux/cartSlice";
import { setCartCheckout } from "../../redux/checkoutSlice";
import { useCart } from "../../hooks/useCart";
import { useSystemSettings } from "../../context/useSystemSettings";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { showInfoToast, showWarningToast } from "../../utils/toastHelper";

const getItemStock = (item) => {
  if (item?.variant && item.variant.stock !== undefined && item.variant.stock !== null) {
    return Number(item.variant.stock);
  }
  if (item?.product && item.product.stock !== undefined && item.product.stock !== null) {
    return Number(item.product.stock);
  }
  return null;
};

const CartDrawer = () => {
  const { t } = useTranslation(["checkout", "common"]);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isOpen = useSelector((state) => state.cart.isDrawerOpen);
  const user = useSelector((state) => state.user.user);
  const { cartItems, handleUpdateQty, handleRemoveItem } = useCart();
  const { freeshipMinOrder } = useSystemSettings() || {};

  const [itemToRemove, setItemToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const totalCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
    [cartItems],
  );

  const subtotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const unitPrice =
          item.finalPrice != null
            ? Number(item.finalPrice)
            : calculateFinalPrice(item.product, item.variant);
        return sum + unitPrice * (Number(item.quantity) || 0);
      }, 0),
    [cartItems],
  );

  const hasOutOfStock = useMemo(
    () =>
      cartItems.some((item) => {
        const stock = getItemStock(item);
        return stock !== null && (stock <= 0 || item.quantity > stock);
      }),
    [cartItems],
  );

  const handleClose = () => dispatch(closeCartDrawer());

  const handleConfirmRemove = async () => {
    if (!itemToRemove) return;
    setRemoving(true);
    try {
      await handleRemoveItem(itemToRemove.id);
      setItemToRemove(null);
    } finally {
      setRemoving(false);
    }
  };

  const handleGoToCart = () => {
    handleClose();
    navigate("/cart");
  };

  const handleQuickCheckout = () => {
    if (cartItems.length === 0) return;
    if (hasOutOfStock) {
      showWarningToast(t("checkout:cart.removeOutOfStockNotice"));
      handleGoToCart();
      return;
    }

    dispatch(setCartCheckout(cartItems));
    handleClose();

    if (!user?.id) {
      showInfoToast(t("checkout:cart.guestBanner"));
      navigate("/login?redirect=/checkout");
      return;
    }

    navigate("/checkout", {
      state: {
        selectedItems: cartItems,
        subtotal,
        mode: "cart",
      },
    });
  };

  const footerContent =
    cartItems.length > 0 ? (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t("checkout:subtotal")}
          </span>
          <span className="text-lg font-black text-primary font-mono">
            {formatCurrency(subtotal)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleGoToCart}
            className="w-full rounded-xl text-xs font-bold"
          >
            <ShoppingCart className="size-4 mr-1.5" />
            {t("checkout:cart.viewFullCart")}
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={handleQuickCheckout}
            className="w-full rounded-xl text-xs font-bold"
          >
            {t("checkout:cart.proceedCheckout")}
            <ArrowRight className="size-4 ml-1.5" />
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <>
      <Drawer
        isOpen={isOpen}
        onClose={handleClose}
        side="right"
        size="md"
        title={t("checkout:cart.drawerTitle")}
        subtitle={t("checkout:cart.drawerSubtitle", { count: totalCount })}
        footer={footerContent}
      >
        {cartItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4 space-y-4">
            <div className="size-16 rounded-2xl bg-slate-100 dark:bg-dark-bg flex items-center justify-center text-slate-400">
              <ShoppingBag className="size-8" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {t("checkout:cart.emptyTitle")}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                {t("checkout:cart.emptyDescription")}
              </p>
            </div>
            <Button
              type="button"
              variant="default"
              onClick={() => {
                handleClose();
                navigate("/products");
              }}
              className="rounded-xl text-xs font-bold"
            >
              {t("checkout:cart.continueShopping")}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Smart Freeship Progress Bar */}
            {(() => {
              const threshold = Number(freeshipMinOrder) > 0 ? Number(freeshipMinOrder) : 1000000;
              const remaining = Math.max(0, threshold - subtotal);
              const unlocked = remaining === 0;
              return (
                <div className="p-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-2)]/70 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                      <Truck className="size-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                      {unlocked ? (
                        <span>{t("checkout:cart.freeshipUnlocked", { defaultValue: "Free shipping unlocked!" })}</span>
                      ) : (
                        <span>
                          {t("checkout:cart.freeshipRemainingPrefix", { defaultValue: "Add" })}{" "}
                          <strong className="font-mono tabular-nums text-[var(--accent-primary)]">{formatCurrency(remaining)}</strong>{" "}
                          {t("checkout:cart.freeshipRemainingSuffix", { defaultValue: "more for free shipping" })}
                        </span>
                      )}
                    </span>
                  </div>
                  <ProgressBar
                    value={Math.min(subtotal, threshold)}
                    max={threshold}
                    className="h-1.5"
                    barClassName={unlocked ? "bg-[var(--semantic-success)]" : "bg-[var(--accent-primary)]"}
                  />
                </div>
              );
            })()}
            {cartItems.map((item) => {
              const unitPrice =
                item.finalPrice != null
                  ? Number(item.finalPrice)
                  : calculateFinalPrice(item.product, item.variant);
              const stock = getItemStock(item);
              const isOut = stock !== null && stock <= 0;
              const exceeds = stock !== null && stock > 0 && item.quantity > stock;
              const imgUrl =
                item.variant?.imageUrl || item.variant?.image || item.product?.image;

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-2xl border transition-colors flex gap-3 min-w-0 ${
                    isOut || exceeds
                      ? "border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20"
                      : "border-slate-200/80 dark:border-dark-border bg-white dark:bg-dark-bg/50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      navigate(
                        `/product-detail/${item.product?.slug || item.product?.id}${
                          item.variant?.id ? `?variant=${item.variant.id}` : ""
                        }`,
                      );
                    }}
                    className="size-16 shrink-0 rounded-xl bg-slate-50 dark:bg-dark-bg border border-slate-100 dark:border-dark-border p-1.5 overflow-hidden cursor-pointer"
                  >
                    <img
                      src={imgUrl}
                      alt={item.product?.name || ""}
                      className="w-full h-full object-contain"
                    />
                  </button>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 break-words [overflow-wrap:anywhere] min-w-0">
                        {item.product?.name}
                      </p>
                      <button
                        type="button"
                        onClick={() => setItemToRemove(item)}
                        aria-label={t("common:actions.delete")}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    {(isOut || exceeds || item.priceChanged) && (
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="size-3.5 shrink-0" />
                        <span className="break-words">
                          {isOut
                            ? t("checkout:cart.outOfStock")
                            : exceeds
                              ? t("checkout:cart.exceedsStock", { stock })
                              : t("checkout:cart.priceChanged")}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-black text-primary font-mono">
                        {formatCurrency(unitPrice)}
                      </span>

                      <div className="flex items-center bg-slate-100 dark:bg-dark-surface rounded-xl border border-slate-200/70 dark:border-dark-border p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateQty(item.id, Math.max(1, item.quantity - 1))
                          }
                          disabled={item.quantity <= 1}
                          aria-label="-"
                          className="size-6 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-dark-bg disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-black text-slate-900 dark:text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                          disabled={isOut || (stock !== null && item.quantity >= stock)}
                          aria-label="+"
                          className="size-6 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-dark-bg disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Drawer>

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
    </>
  );
};

export default CartDrawer;
