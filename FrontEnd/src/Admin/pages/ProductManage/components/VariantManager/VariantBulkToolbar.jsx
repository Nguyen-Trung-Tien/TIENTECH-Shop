import { useTranslation } from "react-i18next";
import { DollarSign as FiDollarSign, Box as FiBox, Percent as FiPercent, CheckCircle2 as FiCheckCircle, Zap as FiZap } from "lucide-react";
import React, { useState } from "react";
import { showWarningToast, showSuccessToast } from "../../../../../utils/toastHelper";

const VariantBulkToolbar = ({ variantsCount, onApplyBulk }) => {
  const { t } = useTranslation("admin");
  const [bulkPrice, setBulkPrice] = useState("");
  const [bulkDiscount, setBulkDiscount] = useState("");
  const [bulkStock, setBulkStock] = useState("");

  const handleApply = () => {
    if (bulkPrice === "" && bulkDiscount === "" && bulkStock === "") {
      showWarningToast(t("productsUi.bulkWarnEmpty"));
      return;
    }

    onApplyBulk({
      price: bulkPrice !== "" ? Number(bulkPrice) : undefined,
      discount: bulkDiscount !== "" ? Number(bulkDiscount) : undefined,
      stock: bulkStock !== "" ? Number(bulkStock) : undefined,
    });

    showSuccessToast(t("productsUi.bulkSuccess", { count: variantsCount }));
  };

  return (
    <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <span className="text-amber-600 dark:text-amber-400 text-lg flex items-center">
          <FiZap className="size-4 shrink-0" aria-hidden="true" />
        </span>
        <div>
          <h5 className="text-xs font-black uppercase text-amber-900 dark:text-amber-300">
            {t("productsUi.bulkTitle", { count: variantsCount })}
          </h5>
          <p className="text-[10px] text-amber-700/80 dark:text-amber-400">
            {t("productsUi.bulkDesc")}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
        <div className="relative w-28">
          <FiDollarSign className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
          <input
            type="number"
            min="0"
            className="input-modern h-9 pl-7 text-xs font-bold bg-white dark:bg-dark-bg border-amber-200"
            placeholder={t("productsUi.bulkPricePlaceholder")}
            value={bulkPrice}
            onChange={(e) => setBulkPrice(e.target.value)}
          />
        </div>

        <div className="relative w-28">
          <FiPercent className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
          <input
            type="number"
            min="0"
            max="100"
            className="input-modern h-9 pl-7 text-xs font-bold bg-white dark:bg-dark-bg border-amber-200"
            placeholder={t("productsUi.bulkDiscountPlaceholder")}
            value={bulkDiscount}
            onChange={(e) => setBulkDiscount(e.target.value)}
          />
        </div>

        <div className="relative w-24">
          <FiBox className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 size-3.5" />
          <input
            type="number"
            min="0"
            className="input-modern h-9 pl-7 text-xs font-bold bg-white dark:bg-dark-bg border-amber-200"
            placeholder={t("products.bulkStockPlaceholder")}
            value={bulkStock}
            onChange={(e) => setBulkStock(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={handleApply}
          className="h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 shrink-0"
        >
          <FiCheckCircle className="size-4 shrink-0" /> {t("productsUi.bulkApplyAll")}
        </button>
      </div>
    </div>
  );
};

export default VariantBulkToolbar;
