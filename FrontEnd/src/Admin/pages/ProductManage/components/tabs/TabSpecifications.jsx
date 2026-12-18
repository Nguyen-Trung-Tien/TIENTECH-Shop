import { useTranslation } from "react-i18next";
import { ChevronDown as FiChevronDown, Cpu as FiCpu, Monitor as FiMonitor, Battery as FiBattery, Zap as FiZap, Settings as FiSettings, Layers as FiLayers, Box as FiBox, Tag as FiTag } from "lucide-react";
import React from "react";
import { m as Motion } from "framer-motion";

const TabSpecifications = ({
  formData,
  handleChange,
  categories = [],
  brands = [],
  attributes = [],
  handleGenerateDesc,
  isGeneratingDesc,
}) => {
  const { t } = useTranslation("admin");
  const getAttrIcon = (code) => {
    switch (code) {
      case "cpu":
        return <FiCpu className="size-4 text-indigo-500" />;
      case "ram":
        return <FiLayers className="size-4 text-indigo-500" />;
      case "rom":
        return <FiBox className="size-4 text-indigo-500" />;
      case "os":
        return <FiSettings className="size-4 text-indigo-500" />;
      case "screen":
        return <FiMonitor className="size-4 text-indigo-500" />;
      case "refresh_rate":
        return <FiZap className="size-4 text-indigo-500" />;
      case "battery":
        return <FiBattery className="size-4 text-indigo-500" />;
      default:
        return <FiTag className="size-4 text-indigo-500" />;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Category & Brand Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2 relative">
          <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary">
            {t("productsUi.brandLabel")}
          </label>
          <select
            className="input-modern h-12 font-bold appearance-none dark:bg-dark-surface dark:text-white border-slate-200 dark:border-dark-border cursor-pointer pr-10"
            value={formData.brandId}
            onChange={(e) => handleChange("brandId", e.target.value)}
          >
            <option value="">{t("productsUi.selectBrandOpt")}</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <FiChevronDown className="size-4 absolute right-4 top-[38px] text-slate-400 pointer-events-none" />
        </div>

        <div className="space-y-2 relative">
          <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary">
            {t("productsUi.categoryLabel")}
          </label>
          <select
            className="input-modern h-12 font-bold appearance-none dark:bg-dark-surface dark:text-white border-slate-200 dark:border-dark-border cursor-pointer pr-10"
            value={formData.categoryId}
            onChange={(e) => handleChange("categoryId", e.target.value)}
          >
            <option value="">{t("productsUi.selectCategoryOpt")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <FiChevronDown className="size-4 absolute right-4 top-[38px] text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Dynamic Specifications Grid */}
      <div className="p-6 md:p-8 bg-white dark:bg-dark-surface rounded-3xl border border-slate-200 dark:border-dark-border shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
              <FiSettings className="size-4 shrink-0" /> {t("productsUi.specsDetailTitle")}
            </h4>
            <p className="text-[10px] text-slate-400 dark:text-dark-text-secondary mt-0.5">
              {t("productsUi.specsDetailDesc")}
            </p>
          </div>
        </div>

        {attributes.length === 0 ? (
          <p className="text-xs text-slate-400 italic">{t("productsUi.loadingSpecs")}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {attributes.map((attr) => (
              <div key={attr.id} className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-dark-text-secondary flex items-center gap-1.5">
                  {getAttrIcon(attr.code)} {attr.name}
                </label>
                <div className="relative">
                  <input
                    list={`list-${attr.code}`}
                    className="input-modern h-11 font-bold text-xs focus:border-indigo-500 dark:bg-dark-bg dark:text-white border-slate-200 dark:border-dark-border"
                    placeholder={t("productsUi.enterAttrPlaceholder", { name: attr.name })}
                    value={formData.attributes?.[attr.code] || ""}
                    onChange={(e) =>
                      handleChange("attributes", {
                        ...formData.attributes,
                        [attr.code]: e.target.value,
                      })
                    }
                  />
                  <datalist id={`list-${attr.code}`}>
                    {attr.values?.map((v) => (
                      <option key={v.id} value={v.value} />
                    ))}
                  </datalist>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Description Section & AI Generator */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary">
            {t("productsUi.descriptionLabel")}
          </label>
          <button
            type="button"
            onClick={handleGenerateDesc}
            disabled={isGeneratingDesc || !formData.name}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-200 dark:shadow-none transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <FiCpu className={`size-4 shrink-0 ${isGeneratingDesc ? "animate-spin" : ""}`} />
            {isGeneratingDesc ? t("productsUi.generatingAiDesc") : t("productsUi.generateAiDesc")}
          </button>
        </div>
        <textarea
          className="input-modern resize-none h-44 py-4 font-medium dark:bg-dark-surface dark:text-white border-slate-200 dark:border-dark-border leading-relaxed"
          placeholder={t("productsUi.descriptionPlaceholder")}
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
        />
      </div>
    </div>
  );
};

export default TabSpecifications;
