import { useTranslation } from "react-i18next";
import { Zap as FiZap, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { m as Motion } from "framer-motion";

const TabFlashSale = ({ formData, handleChange, errors }) => {
  const { t } = useTranslation("admin");
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      <div className="p-8 bg-orange-50/50 dark:bg-orange-950/20 rounded-3xl border border-orange-200/80 dark:border-orange-900/40 space-y-6">
        <label className="flex items-center gap-4 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.isFlashSale}
            onChange={(e) => handleChange("isFlashSale", e.target.checked)}
            className="form-checkbox size-6 text-orange-500 rounded-lg cursor-pointer"
          />
          <div>
            <span className="text-base font-black uppercase text-orange-600 dark:text-orange-400 flex items-center gap-2">
              <FiZap className={`size-4 shrink-0 ${formData.isFlashSale ? "fill-orange-500" : ""}`} /> {t("productsUi.enableFlashSaleTitle")}
            </span>
            <p className="text-xs text-slate-500 dark:text-dark-text-secondary mt-0.5">
              {t("productsUi.enableFlashSaleDesc")}
            </p>
          </div>
        </label>

        {formData.isFlashSale && (
          <div className="space-y-5 pt-4 border-t border-orange-200/60 dark:border-orange-900/30">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  {t("productsUi.flashSalePriceLabel")}
                </label>
                <input
                  type="number"
                  min="0"
                  className={`input-modern h-11 bg-[var(--adm-surface-1)] font-bold text-orange-600 dark:text-orange-400 tabular-nums ${
                    errors?.flashSalePrice ? "border-rose-500" : "border-orange-200 dark:border-orange-900/50"
                  }`}
                  placeholder={t("productsUi.flashSalePricePlaceholder")}
                  value={formData.flashSalePrice}
                  onChange={(e) => handleChange("flashSalePrice", e.target.value)}
                />
                {errors?.flashSalePrice && (
                  <p className="text-[10px] font-bold text-rose-500 flex items-center gap-1">
                    <FiAlertCircle className="size-3.5 shrink-0" /> {errors.flashSalePrice}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                  {t("productsUi.startTimeLabel")}
                </label>
                <input
                  type="datetime-local"
                  className="input-modern h-11 bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] border-[var(--adm-border)]"
                  value={formData.flashSaleStart}
                  onChange={(e) => handleChange("flashSaleStart", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                  {t("productsUi.endTimeLabel")}
                </label>
                <input
                  type="datetime-local"
                  className={`input-modern h-11 bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] ${
                    errors?.flashSaleEnd ? "border-rose-500" : "border-[var(--adm-border)]"
                  }`}
                  value={formData.flashSaleEnd}
                  onChange={(e) => handleChange("flashSaleEnd", e.target.value)}
                />
                {errors?.flashSaleEnd && (
                  <p className="text-[10px] font-bold text-rose-500 flex items-center gap-1">
                    <FiAlertCircle className="size-3.5 shrink-0" /> {errors.flashSaleEnd}
                  </p>
                )}
              </div>
            </div>

            {/* Flash Sale Quota & Per-User Anti-Hoarding Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-orange-200/50 dark:border-orange-900/20">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                  Flash Sale Stock Quota
                </label>
                <input
                  type="number"
                  min="0"
                  className="input-modern h-11 bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] border-[var(--adm-border)] tabular-nums"
                  placeholder="Unlimited"
                  value={formData.flashSaleStock ?? ""}
                  onChange={(e) => handleChange("flashSaleStock", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                  Max Qty / Customer
                </label>
                <input
                  type="number"
                  min="1"
                  className="input-modern h-11 bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] border-[var(--adm-border)] tabular-nums"
                  placeholder="Unlimited"
                  value={formData.flashSaleMaxPerUser ?? ""}
                  onChange={(e) => handleChange("flashSaleMaxPerUser", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-3)]">
                  Flash Sale Sold
                </label>
                <div className="h-11 px-3.5 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface-2)] flex items-center justify-between text-xs font-mono font-bold text-[var(--adm-text-1)] tabular-nums">
                  <span>{Number(formData.flashSaleSold || 0)}</span>
                  <span className="text-[var(--adm-text-3)]">
                    / {formData.flashSaleStock ? formData.flashSaleStock : "∞"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TabFlashSale;
