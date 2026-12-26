import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { showErrorToast, showSuccessToast } from "../utils/toastHelper";
import {
  setCartItems,
  appendCartItems,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem as removeCartItemAction,
  hydrateGuestCart,
  addGuestCartItem,
  updateGuestCartQuantity,
  removeGuestCartItem,
} from "../redux/cartSlice";
import {
  addCart,
  getAllCartItems,
  removeCartItem as removeCartItemApi,
  updateCartItem as updateCartItemApi,
} from "../api/cartApi";
import { loadGuestCart } from "../utils/guestCart";
import { calculateFinalPrice } from "../utils/priceHelper";

const QTY_DEBOUNCE_MS = 300;

export const useCart = () => {
  const { t } = useTranslation(["checkout", "errors"]);
  const dispatch = useDispatch();
  const cartItems = useSelector((state) => state.cart.cartItems);
  const userId = useSelector((state) => state.user.user?.id);
  const isAuthenticated = useSelector((state) => state.user.isAuthenticated);

  const cartItemsRef = useRef(cartItems);
  cartItemsRef.current = cartItems;

  const debounceTimersRef = useRef(new Map());
  const rollbackQtyRef = useRef(new Map());

  useEffect(() => {
    const timers = debounceTimersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const fetchCart = useCallback(
    async (page = 1, limit = 100) => {
      if (!userId || !isAuthenticated) {
        dispatch(hydrateGuestCart());
        return loadGuestCart();
      }
      try {
        const res = await getAllCartItems(page, limit);
        const items = Array.isArray(res?.data) ? res.data : [];

        if (page === 1) {
          dispatch(setCartItems(items));
        } else if (items.length > 0) {
          dispatch(appendCartItems(items));
        }
        return items;
      } catch (err) {
        console.error("Fetch cart error:", err);
        throw err;
      }
    },
    [dispatch, userId, isAuthenticated],
  );

  const handleUpdateQty = useCallback(
    async (id, quantity) => {
      const nextQuantity = Math.floor(Number(quantity));
      if (!Number.isFinite(nextQuantity) || nextQuantity < 1) return;

      const currentItem = cartItemsRef.current.find((i) => i.id === id);

      if (!userId || String(id).startsWith("guest_")) {
        const maxStock = Number(
          currentItem?.variant?.stock ?? currentItem?.product?.stock ?? 0,
        );
        if (maxStock > 0 && nextQuantity > maxStock) {
          showErrorToast(t("errors:INVENTORY_OUT_OF_STOCK"));
          return;
        }
        dispatch(updateGuestCartQuantity({ id, quantity: nextQuantity }));
        return;
      }

      if (!rollbackQtyRef.current.has(id) && currentItem) {
        rollbackQtyRef.current.set(id, currentItem.quantity);
      }

      // Optimistic update immediately for responsive UI
      dispatch(updateCartItemQuantity({ id, quantity: nextQuantity }));

      const existingTimer = debounceTimersRef.current.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      const timerId = setTimeout(async () => {
        debounceTimersRef.current.delete(id);
        const rollbackQty = rollbackQtyRef.current.get(id);

        try {
          const res = await updateCartItemApi(id, nextQuantity);
          if (res && res.errCode !== undefined && res.errCode !== 0) {
            if (rollbackQty != null) {
              dispatch(updateCartItemQuantity({ id, quantity: rollbackQty }));
            }
            rollbackQtyRef.current.delete(id);
            showErrorToast(res.error?.code || res.errMessage, t("errors:INVENTORY_OUT_OF_STOCK"));
            return;
          }
          rollbackQtyRef.current.delete(id);
        } catch (err) {
          if (rollbackQty != null) {
            dispatch(updateCartItemQuantity({ id, quantity: rollbackQty }));
          }
          rollbackQtyRef.current.delete(id);
          showErrorToast(err, t("errors:INVENTORY_OUT_OF_STOCK"));
        }
      }, QTY_DEBOUNCE_MS);

      debounceTimersRef.current.set(id, timerId);
    },
    [dispatch, userId, t],
  );

  const handleRemoveItem = useCallback(
    async (id) => {
      const pendingTimer = debounceTimersRef.current.get(id);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        debounceTimersRef.current.delete(id);
      }
      rollbackQtyRef.current.delete(id);

      if (!userId || String(id).startsWith("guest_")) {
        dispatch(removeGuestCartItem(id));
        showSuccessToast(t("checkout:cart.removeSuccess"));
        return;
      }
      try {
        const res = await removeCartItemApi(id);
        if (res && res.errCode !== undefined && res.errCode !== 0) {
          showErrorToast(res.error?.code || res.errMessage);
          return;
        }
        dispatch(removeCartItemAction(id));
        showSuccessToast(t("checkout:cart.removeSuccess"));
      } catch (err) {
        showErrorToast(err);
        throw err;
      }
    },
    [dispatch, userId, t],
  );

  const calculateSubtotal = useCallback(
    (selectedIds) => {
      return cartItems
        .filter((item) => selectedIds.includes(item.id))
        .reduce((acc, item) => {
          if (item.finalPrice !== undefined && item.finalPrice !== null) {
            return acc + Number(item.finalPrice) * (item.quantity || 0);
          }

          const price = calculateFinalPrice(item.product, item.variant);
          return acc + price * (item.quantity || 0);
        }, 0);
    },
    [cartItems],
  );

  const handleAddToCart = useCallback(
    async (product, variant = null, quantity = 1) => {
      if (!product?.id) return null;
      const qty = Math.max(1, Math.floor(Number(quantity) || 1));
      const resolvedVariantId = variant?.id ?? null;

      if (product.isActive === false) {
        showErrorToast(t("errors:PRODUCT_NOT_FOUND"));
        return null;
      }

      const rawStock = variant?.stock ?? product.totalStock ?? product.stock;
      if (rawStock !== undefined && rawStock !== null && Number(rawStock) < qty) {
        showErrorToast(t("errors:INVENTORY_OUT_OF_STOCK"));
        return null;
      }

      if (!userId || !isAuthenticated) {
        dispatch(
          addGuestCartItem({
            product,
            variant,
            quantity: qty,
          }),
        );
        showSuccessToast(t("checkout:cart.addSuccess", { defaultValue: "Đã thêm vào giỏ hàng!" }));
        return {
          id: `guest_${product.id}_${resolvedVariantId || "base"}`,
          productId: product.id,
          variantId: resolvedVariantId,
        };
      }

      try {
        const res = await addCart({
          productId: product.id,
          variantId: resolvedVariantId,
          quantity: qty,
        });
        if (res && (res.errCode === 0 || res.success === true)) {
          if (res.data?.product) {
            dispatch(addCartItem(res.data));
          } else {
            await fetchCart();
          }
          showSuccessToast(t("checkout:cart.addSuccess", { defaultValue: "Đã thêm vào giỏ hàng!" }));
          return res.data || { productId: product.id, variantId: resolvedVariantId };
        }
        showErrorToast(res?.error?.code ? res : res?.errMessage);
        return null;
      } catch (err) {
        showErrorToast(err);
        return null;
      }
    },
    [dispatch, userId, isAuthenticated, fetchCart, t],
  );

  return {
    cartItems,
    fetchCart,
    handleAddToCart,
    handleUpdateQty,
    handleRemoveItem,
    calculateSubtotal,
  };
};
