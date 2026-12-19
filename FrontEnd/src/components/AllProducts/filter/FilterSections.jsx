import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronDown,
  Search,
  Layers,
  Tag,
  Banknote,
  PackageCheck,
  Zap,
  SlidersHorizontal,
} from "lucide-react";
import PriceFilterPanel from "../PriceFilterPanel";

const FilterAccordion = ({ title, icon: Icon, badgeCount = 0, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="py-4 first:pt-0 last:pb-0 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group"
      >
        <span className="flex items-center gap-2 min-w-0">
          {Icon && (
            <Icon className="size-4 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
          )}
          <span className="text-[13px] font-semibold text-slate-900 dark:text-white truncate">
            {title}
          </span>
          {badgeCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[10px] font-bold tabular-nums shrink-0">
              {badgeCount}
            </span>
          )}
        </span>
        <ChevronDown
          className={`size-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 shrink-0 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && <div className="mt-3">{children}</div>}
    </div>
  );
};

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
  const [catQuery, setCatQuery] = useState("");

  const filteredCategories = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c?.name?.toLowerCase().includes(q));
  }, [categories, catQuery]);

  const catSelectedCount = filters.category
    ? String(filters.category).split(",").filter(Boolean).length
    : 0;
  const brandSelectedCount = filters.brand
    ? String(filters.brand).split(",").filter(Boolean).length
    : 0;
  const isInStock = filters.inStock === "true";
  const isFlashSale = filters.isFlashSale === "true" || filters.flashSaleOnly;
  const hasPrice = Boolean(filters.minPrice || filters.maxPrice);

  return (
    <div className="min-w-0">
      {/* Categories */}
      {categories.length > 0 && (
        <FilterAccordion
          title={t("products.category")}
          icon={Tag}
          badgeCount={catSelectedCount}
          defaultOpen
        >
          <div className="space-y-2">
            {categories.length > 6 && (
              <div className="relative">
                <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={catQuery}
                  onChange={(e) => setCatQuery(e.target.value)}
                  placeholder="Tìm danh mục..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-blue-500"
                />
              </div>
            )}
            <div className="max-h-52 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
              {filteredCategories.map((cat) => {
                const selected = isValueSelected("category", cat);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleMultiValue("category", String(cat.id), cat.slug)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left min-w-0 ${
                      selected
                        ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-semibold"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span
                      className={`size-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        selected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                      }`}
                    >
                      {selected && <Check className="size-3" strokeWidth={2.5} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </FilterAccordion>
      )}

      {/* Brands */}
      {brands.length > 0 && (
        <FilterAccordion
          title={t("products.brand")}
          icon={Layers}
          badgeCount={brandSelectedCount}
          defaultOpen
        >
          <div className="flex flex-wrap gap-1.5">
            {brands.map((brand) => {
              const selected = isValueSelected("brand", brand);
              return (
                <button
                  key={brand.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onToggleMultiValue("brand", String(brand.id), brand.slug)}
                  className={`px-3 py-1.5 rounded-lg text-xs border font-medium transition-colors cursor-pointer ${
                    selected
                      ? "bg-blue-600 border-blue-600 text-white font-semibold"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400"
                  }`}
                >
                  {brand.name}
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      )}

      {/* Dual-Mode Price Filter */}
      <FilterAccordion
        title={t("products.priceRange")}
        icon={Banknote}
        badgeCount={hasPrice ? 1 : 0}
        defaultOpen
      >
        <PriceFilterPanel
          filters={filters}
          onApplyRange={(range) => onUpdateFilters(range)}
        />
      </FilterAccordion>

      {/* Availability & Offers */}
      <FilterAccordion
        title={t("products.availability")}
        icon={PackageCheck}
        badgeCount={(isInStock ? 1 : 0) + (isFlashSale ? 1 : 0)}
        defaultOpen
      >
        <div className="space-y-2">
          <button
            type="button"
            aria-pressed={isInStock}
            onClick={() => onUpdateFilters({ inStock: isInStock ? "" : "true" })}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              isInStock
                ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500/60 text-emerald-700 dark:text-emerald-300 font-semibold"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <PackageCheck className="size-3.5" />
              <span>{t("products.inStockChip")}</span>
            </span>
            {isInStock && <Check className="size-3.5" />}
          </button>

          <button
            type="button"
            aria-pressed={isFlashSale}
            onClick={() => onUpdateFilters({ isFlashSale: isFlashSale ? "" : "true" })}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              isFlashSale
                ? "bg-amber-50 dark:bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300 font-semibold"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Zap className="size-3.5" />
              <span>{t("products.flashSaleChip")}</span>
            </span>
            {isFlashSale && <Check className="size-3.5" />}
          </button>
        </div>
      </FilterAccordion>

      {/* Technical Specs */}
      {attributes.length > 0 && (
        <FilterAccordion
          title={t("products.technicalSpecs")}
          icon={SlidersHorizontal}
          defaultOpen={false}
        >
          <div className="space-y-4">
            {attributes.map((attr) => {
              const selectedVals = filters[attr.code]
                ? String(filters[attr.code]).split(",").filter(Boolean)
                : [];
              return (
                <div key={attr.id || attr.code} className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {attr.name}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(attr.values || []).map((valObj) => {
                      const valStr = typeof valObj === "string" ? valObj : valObj.value || valObj.name;
                      const active = selectedVals.includes(valStr);
                      return (
                        <button
                          key={valStr}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            const next = active
                              ? selectedVals.filter((v) => v !== valStr)
                              : [...selectedVals, valStr];
                            onUpdateFilters({ [attr.code]: next.join(",") });
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition-colors cursor-pointer ${
                            active
                              ? "bg-blue-600 border-blue-600 text-white font-semibold"
                              : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400"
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
        </FilterAccordion>
      )}
    </div>
  );
};

export default FilterSections;
