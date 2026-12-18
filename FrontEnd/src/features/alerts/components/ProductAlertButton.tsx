import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { BellRing, PackageCheck } from "lucide-react";
import { subscribeProductAlertApi } from "../alertApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

interface ProductAlertButtonProps {
  productId: number;
  variantId?: number | null;
  inStock: boolean;
  currentPrice?: number;
}

export const ProductAlertButton: React.FC<ProductAlertButtonProps> = ({
  productId,
  variantId = null,
  inStock,
  currentPrice,
}) => {
  const { t } = useTranslation("catalog");
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const alertType = inStock ? "price_drop" : "back_in_stock";
      const targetPrice =
        inStock && currentPrice ? Math.round(currentPrice * 0.95) : null;
      const res = (await subscribeProductAlertApi({
        productId,
        variantId,
        alertType,
        targetPrice,
      })) as unknown as { errCode?: number; errMessage?: string };

      if (res?.errCode === 0) {
        setSubscribed(true);
        showSuccessToast(res.errMessage || t("productAlert.subscribedSuccess"));
      } else {
        showErrorToast(res?.errMessage || t("productAlert.loginRequired"));
      }
    } catch (err) {
      showErrorToast(err, t("productAlert.loginRequiredAction"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSubscribe}
      disabled={loading || subscribed}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all min-h-[40px] ${
        subscribed
          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800"
          : "bg-white dark:bg-dark-surface text-slate-700 dark:text-dark-text-primary border-slate-200 dark:border-dark-border hover:border-primary/50 hover:text-primary"
      } ${loading ? "opacity-60 cursor-wait" : "cursor-pointer"}`}
    >
      {inStock ? <BellRing className="size-4 shrink-0" /> : <PackageCheck className="size-4 shrink-0" />}
      <span>
        {subscribed
          ? t("productAlert.enabled")
          : inStock
            ? t("productAlert.priceDrop")
            : t("productAlert.backInStock")}
      </span>
    </button>
  );
};

export default ProductAlertButton;
