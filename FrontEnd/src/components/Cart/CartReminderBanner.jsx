import React, { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { ShoppingCart, ArrowRight, X } from "lucide-react";

const HIDDEN_PREFIXES = [
  "/cart",
  "/checkout",
  "/login",
  "/register",
  "/reset-password",
  "/verify-account",
  "/verify-email",
  "/admin",
];

const DISMISS_KEY = "tientech_cart_reminder_dismissed";

const CartReminderBanner = () => {
  const { t } = useTranslation("common");
  const location = useLocation();
  const cartItems = useSelector((state) => state.cart?.cartItems || []);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  const itemCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + Number(item?.quantity || 1), 0),
    [cartItems],
  );

  const isHiddenRoute = HIDDEN_PREFIXES.some((p) =>
    location.pathname.startsWith(p),
  );

  if (dismissed || isHiddenRoute || itemCount <= 0) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      role="status"
      className="bg-blue-50/95 dark:bg-blue-950/60 border-b border-blue-200/80 dark:border-blue-900/60 backdrop-blur-sm"
    >
      <div className="tt-shell px-3 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 min-w-0">
          <span className="size-6 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <ShoppingCart className="size-3.5" aria-hidden="true" />
          </span>
          <p className="truncate">
            {t("app.cartReminderPrefix")}{" "}
            <strong className="text-blue-700 dark:text-blue-300 tabular-nums">
              {t("app.cartReminderCount", { count: itemCount })}
            </strong>{" "}
            {t("app.cartReminderSuffix")}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
          >
            {t("app.cartReminderCta")}
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={t("app.cartReminderDismiss")}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartReminderBanner;
