import { useTranslation } from "react-i18next";
import { UploadCloud as FiUploadCloud, Trash2 as FiTrash2, Plus as FiPlus, Box as FiBox, DollarSign as FiDollarSign, Percent as FiPercent, Layers as FiLayers, AlertCircle as FiAlertCircle, RefreshCw as FiRefreshCw, Zap as FiZap, Check as FiCheck } from "lucide-react";
import React from "react";
import { m as Motion } from "framer-motion";

const TabBasicInfo = ({
  formData,
  handleChange,
  imagePreview,
  handleImageChange,
  galleryPreviews,
  handleGalleryChange,
  handleDeleteGalleryImage,
  errors,
}) => {
  const { t } = useTranslation("admin");
  // Auto-generate a clean SKU if empty
  const handleAutoGenerateSKU = () => {
    if (!formData.name) return;
    const prefix = formData.name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    const random = Math.floor(1000 + Math.random() * 9000);
    handleChange("sku", `${prefix || "PROD"}-${random}`);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Top Banner: Quick Mode Indicator */}
      <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-sm shadow-md shadow-indigo-200 dark:shadow-none">
            <FiZap className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase text-indigo-900 dark:text-indigo-300">
              {t("productsUi.quickCreateTitle")}
            </h4>
            <p className="text-[11px] text-indigo-600/80 dark:text-indigo-400 font-medium">
              {t("productsUi.quickCreateDesc")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Image Upload Area */}
        <div className="lg:col-span-5 space-y-6">
          {/* Primary Image Upload (Compact Preview Frame) */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary flex items-center justify-between">
              <span>{t("productsUi.mainImageLabel")}</span>
              {imagePreview && (
                <span className="text-indigo-600 dark:text-indigo-400 text-[10px] font-bold inline-flex items-center gap-1">
                  <FiCheck className="size-3" /> {t("productsUi.imageSelected")}
                </span>
              )}
            </label>
            <div className={`group relative flex items-center gap-4 p-3 rounded-lg bg-white dark:bg-dark-bg border border-dashed ${errors?.image ? "border-rose-400" : "border-slate-300 dark:border-dark-border"} hover:border-indigo-500 transition-colors cursor-pointer`}>
              <div className="relative size-28 sm:size-32 aspect-square rounded-lg bg-slate-50 dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border flex items-center justify-center overflow-hidden shrink-0">
                {imagePreview ? (
                  <>
                    <img
                      src={imagePreview}
                      alt="Primary Preview"
                      className="w-full h-full object-contain p-1.5 transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-2 py-1 bg-white/95 text-slate-900 rounded-md text-[10px] font-bold">
                        {t("productsUi.changeAvatarImage")}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="size-10 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <FiUploadCloud className="size-5" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-bold text-slate-700 dark:text-dark-text-primary">
                  {t("productsUi.uploadMainImage")}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-dark-text-secondary">
                  {t("productsUi.dropzoneHint")}
                </p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
            {errors?.image && (
              <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                <FiAlertCircle className="size-3.5 shrink-0" /> {errors.image}
              </p>
            )}
          </div>

          {/* Detailed Gallery Images */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary">
              {t("productsUi.galleryTitle", { count: galleryPreviews.length })}
            </label>
            <div className="flex flex-wrap gap-2.5">
              {galleryPreviews.map((url, idx) => (
                <div
                  key={idx}
                  className="relative size-20 sm:size-22 aspect-square rounded-lg border border-slate-200 dark:border-dark-border overflow-hidden group bg-white dark:bg-dark-bg shrink-0"
                >
                  <img src={url} alt="" className="w-full h-full object-contain p-1" />
                  <button
                    type="button"
                    onClick={() => handleDeleteGalleryImage(idx)}
                    className="absolute inset-0 bg-rose-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    title={t("productsUi.deleteThisImage")}
                  >
                    <FiTrash2 className="size-4" />
                  </button>
                </div>
              ))}
              <div className="relative size-20 sm:size-22 aspect-square rounded-lg border border-dashed border-slate-300 dark:border-dark-border flex flex-col items-center justify-center text-slate-400 hover:border-indigo-500 hover:text-indigo-600 transition-colors bg-white dark:bg-dark-bg cursor-pointer shrink-0">
                <FiPlus className="size-4" />
                <span className="text-[9px] font-bold mt-1">{t("productsUi.addPhoto")}</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleGalleryChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Key Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Product Name */}
          <div className="space-y-2">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary flex items-center justify-between">
              <span>{t("productsUi.productNameLabel")}</span>
            </label>
            <input
              className={`input-modern h-12 font-bold text-slate-900 dark:text-white dark:bg-dark-surface ${
                errors?.name ? "border-rose-500 focus:ring-rose-500" : "focus:ring-indigo-500"
              }`}
              placeholder={t("products.namePlaceholder")}
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
            {errors?.name && (
              <p className="text-xs font-bold text-rose-500 flex items-center gap-1">
                <FiAlertCircle className="size-3.5 shrink-0" /> {errors.name}
              </p>
            )}
          </div>

          {/* SKU Field with Auto-Generate Button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary">
                {t("productsUi.skuLabel")}
              </label>
              <button
                type="button"
                onClick={handleAutoGenerateSKU}
                className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <FiRefreshCw size={10} /> {t("productsUi.autoGenerateSku")}
              </button>
            </div>
            <input
              className="input-modern h-11 font-mono text-indigo-600 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900/30"
              placeholder={t("products.skuPlaceholder")}
              value={formData.sku}
              onChange={(e) => handleChange("sku", e.target.value)}
            />
          </div>

          {/* Pricing & Stock Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary flex items-center gap-1">
                <FiDollarSign className="size-4 text-indigo-500 shrink-0" /> {t("productsUi.basePriceLabel")}
              </label>
              <input
                type="number"
                min="0"
                className={`input-modern h-12 font-black text-slate-900 dark:text-white dark:bg-dark-surface ${
                  errors?.price ? "border-rose-500" : ""
                }`}
                placeholder="0"
                value={formData.price}
                onChange={(e) => handleChange("price", e.target.value)}
              />
              {errors?.price && (
                <p className="text-[10px] font-bold text-rose-500">{errors.price}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary flex items-center gap-1">
                <FiPercent className="size-4 text-rose-500 shrink-0" /> {t("productsUi.discountLabel")}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                className="input-modern h-12 font-black text-slate-900 dark:text-white dark:bg-dark-surface"
                placeholder="0"
                value={formData.discount}
                onChange={(e) => handleChange("discount", e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary flex items-center gap-1">
                <FiBox className="size-4 text-emerald-500 shrink-0" /> {t("productsUi.stockLabel")}
              </label>
              <input
                type="number"
                min="0"
                className="input-modern h-12 font-black text-slate-900 dark:text-white dark:bg-dark-surface"
                placeholder="0"
                value={formData.stock}
                onChange={(e) => handleChange("stock", e.target.value)}
              />
            </div>
          </div>

          {/* Quick Controls: Business Status & Variant Mode Toggle */}
          <div className="p-5 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border space-y-4 shadow-sm">
            <label className="flex items-center justify-between cursor-pointer group">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-dark-text-primary">
                  {t("productsUi.businessStatusLabel")}
                </span>
                <p className="text-[10px] text-slate-400 dark:text-dark-text-secondary">
                  {formData.isActive ? t("productsUi.statusPublic") : t("productsUi.statusHidden")}
                </p>
              </div>
              <div className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => handleChange("isActive", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </div>
            </label>

            <div className="border-t border-slate-100 dark:border-dark-border pt-3">
              <label className="flex items-center justify-between cursor-pointer group">
                <div>
                  <span className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <FiLayers className="size-4 shrink-0" /> {t("productsUi.hasVariantsLabel")}
                  </span>
                  <p className="text-[10px] text-slate-400 dark:text-dark-text-secondary">
                    {t("productsUi.hasVariantsDesc")}
                  </p>
                </div>
                <div className="relative inline-flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.hasVariants}
                    onChange={(e) => handleChange("hasVariants", e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-indigo-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TabBasicInfo;
