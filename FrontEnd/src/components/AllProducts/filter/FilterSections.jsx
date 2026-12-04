import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Tag,
  DollarSign,
  PackageCheck,
  Zap,
  SlidersHorizontal,
} from "lucide-react";

const PRICE_PRESETS = [
  { key: "under10m", min: "", max: "10000000" },
  { key: "10mTo20m", min: "10000000", max: "20000000" },
  { key: "20mTo35m", min: "20000000", max: "35000000" },
  { key: "over35m", min: "35000000", max: "" },
];

const FilterSections = ({
  filters,
  categories = [],
  brands = [],
  attributes = [],
  onUpdateFilters,
  onToggleMultiValue,
  isValueSelected,
}) => {
  const { t } = useTranslation("catalog");
  const [minInput, setMinInput] = useState(filters.minPrice || "");
  const [maxInput, setMaxInput] = useState(filters.maxPrice || "");
  const [showSpecs, setShowSpecs] = useState(false);

  React.useEffect(() => {
    setMinInput(filters.minPrice || "");
    setMaxInput(filters.maxPrice || "");
  }, [filters.minPrice, filters.maxPrice]);

  const handleApplyCustomPrice = (e) => {
    e.preventDefault();
    onUpdateFilters({
      minPrice: minInput.trim(),
      maxPrice: maxInput.trim(),
    });
  };

  const isInStock = filters.inStock === "true";
  const isFlashSale = filters.isFlashSale === "true" || filters.flashSaleOnly;

  return (
    <div className="space-y-5 min-w-0">
      {/* Category */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          <Tag className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>{t("products.category")}</span>
        </div>
        <div className="max-h-48 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
          {categories.map((cat) => {
            const selected = isValueSelected("category", cat);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onToggleMultiValue("category", String(cat.id), cat.slug)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer text-left min-w-0 ${
                  selected
                    ? "bg-primary/10 text-primary dark:text-blue-400 font-bold"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                }`}
              >
                <span className="truncate">{cat.name}</span>
                {selected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Brand */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-dark-border space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          <Layers className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>{t("products.brand")}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {brands.map((brand) => {
            const selected = isValueSelected("brand", brand);
            return (
              <button
                key={brand.id}
                type="button"
                onClick={() => onToggleMultiValue("brand", String(brand.id), brand.slug)}
                className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                  selected
                    ? "bg-primary text-white border-primary font-bold"
                    : "bg-white dark:bg-dark-bg border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-300 hover:border-primary/50"
                }`}
              >
                {brand.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-dark-border space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
          <DollarSign className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>{t("products.priceRange")}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PRICE_PRESETS.map((preset) => {
            const active =
              String(filters.minPrice || "") === preset.min &&
              String(filters.maxPrice || "") === preset.max;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() =>
                  onUpdateFilters(
                    active
                      ? { minPrice: "", maxPrice: "" }
                      : { minPrice: preset.min, maxPrice: preset.max },
                  )
                }
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer truncate ${
                  active
                    ? "bg-primary text-white border-primary"
                    : "bg-white dark:bg-dark-bg border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-300 hover:border-primary/50"
                }`}
              >
                {t(`products.pricePresets.${preset.key}`)}
              </button>
            );
          })}
        </div>
        <form onSubmit={handleApplyCustomPrice} className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              value={minInput}
              onChange={(e) => setMinInput(e.target.value)}
              placeholder={t("products.priceFrom")}
              aria-label={t("products.priceFrom")}
              className="w-full min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-900 dark:text-white outline-none focus:border-primary"
            />
            <input
              type="number"
              min="0"
              value={maxInput}
              onChange={(e) => setMaxInput(e.target.value)}
              placeholder={t("products.priceTo")}
              aria-label={t("products.priceTo")}
              className="w-full min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-900 dark:text-white outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            className="w-full py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
          >
            {t("products.applyPrice")}
          </button>
        </form>
      </div>

      {/* Availability & Flash Sale */}
      <div className="pt-4 border-t border-slate-200/80 dark:border-dark-border space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-2">
          <PackageCheck className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>{t("products.availability")}</span>
        </div>

        <label className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg cursor-pointer hover:border-primary/40 transition-colors">
          <input
            type="checkbox"
            checked={isInStock}
            onChange={(e) =>
              onUpdateFilters({ inStock: e.target.checked ? "true" : "" })
            }
            className="size-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
          />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
            {t("products.inStockOnly")}
          </span>
        </label>

        <label className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg cursor-pointer hover:border-amber-500/40 transition-colors">
          <input
            type="checkbox"
            checked={isFlashSale}
            onChange={(e) =>
              onUpdateFilters({ isFlashSale: e.target.checked ? "true" : "" })
            }
            className="size-4 rounded border-slate-300 text-amber-500 focus:ring-amber-500 cursor-pointer"
          />
          <Zap className="size-3.5 text-amber-500 shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
            {t("products.flashSale")}
          </span>
        </label>
      </div>

      {/* Collapsible Technical Specifications */}
      {attributes.length > 0 && (
        <div className="pt-4 border-t border-slate-200/80 dark:border-dark-border">
          <button
            type="button"
            onClick={() => setShowSpecs((prev) => !prev)}
            className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="size-3.5 text-primary shrink-0" aria-hidden="true" />
              {t("products.technicalSpecs")}
            </span>
            {showSpecs ? (
              <ChevronUp className="size-4 text-slate-400" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-4 text-slate-400" aria-hidden="true" />
            )}
          </button>

          {showSpecs && (
            <div className="mt-3 space-y-3">
              {attributes.map((attr) => {
                const values = Array.isArray(attr.values) ? attr.values : [];
                if (values.length === 0) return null;
                const currentSelected = filters[attr.code]
                  ? String(filters[attr.code]).split(",")
                  : [];

                return (
                  <div key={attr.id || attr.code} className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {attr.name}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {values.map((valObj) => {
                        const valStr = String(valObj.value ?? valObj);
                        const selected = currentSelected.includes(valStr);
                        return (
                          <button
                            key={valObj.id || valStr}
                            type="button"
                            onClick={() => {
                              const next = selected
                                ? currentSelected.filter((v) => v !== valStr)
                                : [...currentSelected, valStr];
                              onUpdateFilters({ [attr.code]: next.join(",") });
                            }}
                            className={`px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                              selected
                                ? "bg-primary text-white border-primary font-bold"
                                : "bg-white dark:bg-dark-bg border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300"
                            }`}
                          >
                            {valStr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FilterSections;
