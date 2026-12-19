import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  Loader2,
  X,
  SlidersHorizontal,
  RotateCcw,
  ArrowUpDown,
  Zap,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useProductList } from "../../hooks/useProductList";
import {
  useCategoriesQuery,
  useBrandsQuery,
  useAttributesQuery,
} from "../../features/shared/queries/catalogQueries";
import ProductCard from "../../components/ProductCard/ProductCard";
import { ProductCardSkeleton } from "../Loading";
import AppPagination from "../Pagination/Pagination";
import { EmptyState, FilteredEmptyState, ErrorState } from "../ui";
import SidebarFilterPanel from "./filter/SidebarFilterPanel";
import BrandPillStrip from "./filter/BrandPillStrip";
import { UNIFIED_PRICE_PRESETS } from "./filter/productFilterConstants";
import FilterSlideDrawer from "./FilterSlideDrawer";
import { formatCurrency } from "../../utils/format";

const SPEC_KEYS = ["ram", "rom", "os", "screen", "battery", "refresh_rate"];
const SORT_OPTIONS = ["newest", "price_asc", "price_desc", "best_selling"];

const AllProducts = () => {
  const { t } = useTranslation("catalog");
  const limit = 12;
  const {
    products,
    total,
    loading,
    isFetching,
    isPlaceholderData,
    currentPage,
    totalPages,
    error,
    filters,
    handleUpdateFilters,
    handlePageChange,
    handleClearFilters,
    refetch,
  } = useProductList(limit);

  const { data: categories = [] } = useCategoriesQuery();
  const { data: brands = [] } = useBrandsQuery();
  const { data: attributes = [] } = useAttributesQuery();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchInput, setSearchInput] = useState(filters.q || "");
  const isDebouncing = searchInput.trim() !== (filters.q || "");
  const isFiltering = isDebouncing || Boolean(isFetching) || Boolean(isPlaceholderData);

  // Keep local search input aligned with URL (e.g. Back/Forward or Clear All)
  useEffect(() => {
    setSearchInput(filters.q || "");
  }, [filters.q]);

  // 300ms debounce syncing search input -> URL `q`
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === (filters.q || "")) return undefined;

    const timer = setTimeout(() => {
      handleUpdateFilters({ q: trimmed });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.q, handleUpdateFilters]);

  const isValueSelected = useCallback(
    (type, item) => {
      const raw = filters[type] ? String(filters[type]) : "";
      if (!raw) return false;
      const tokens = raw.split(",").map((s) => s.trim()).filter(Boolean);
      return (
        tokens.includes(String(item.id)) ||
        (item.slug ? tokens.includes(String(item.slug)) : false)
      );
    },
    [filters],
  );

  const handleToggleMultiValue = useCallback(
    (type, idStr, slugStr) => {
      const raw = filters[type] ? String(filters[type]) : "";
      const tokens = raw.split(",").map((s) => s.trim()).filter(Boolean);

      const sourceList = type === "category" ? categories : brands;
      const normalized = tokens.map((tok) => {
        if (slugStr && tok === slugStr) return idStr;
        const found = sourceList.find((x) => x.slug === tok);
        return found ? String(found.id) : tok;
      });

      const exists = normalized.includes(idStr);
      const next = exists
        ? normalized.filter((v) => v !== idStr)
        : [...normalized, idStr];

      handleUpdateFilters({ [type]: next.join(",") });
    },
    [filters, categories, brands, handleUpdateFilters],
  );

  const isInStock = filters.inStock === "true";
  const isFlashSale = Boolean(filters.isFlashSale === "true" || filters.flashSaleOnly);

  const activeChips = useMemo(() => {
    const chips = [];

    if (filters.q) {
      chips.push({
        id: "q",
        label: t("products.keywordChip", { q: filters.q }),
        onRemove: () => {
          setSearchInput("");
          handleUpdateFilters({ q: "" });
        },
      });
    }

    if (filters.category) {
      filters.category
        .split(",")
        .filter(Boolean)
        .forEach((val) => {
          const found = categories.find(
            (c) => String(c.id) === val || c.slug === val,
          );
          chips.push({
            id: `category-${val}`,
            label: `${t("products.category")}: ${found?.name || val}`,
            onRemove: () => {
              const next = filters.category
                .split(",")
                .filter((v) => v && v !== val);
              handleUpdateFilters({ category: next.join(",") });
            },
          });
        });
    }

    if (filters.brand) {
      filters.brand
        .split(",")
        .filter(Boolean)
        .forEach((val) => {
          const found = brands.find(
            (b) => String(b.id) === val || b.slug === val,
          );
          chips.push({
            id: `brand-${val}`,
            label: `${t("products.brand")}: ${found?.name || val}`,
            onRemove: () => {
              const next = filters.brand
                .split(",")
                .filter((v) => v && v !== val);
              handleUpdateFilters({ brand: next.join(",") });
            },
          });
        });
    }

    if (filters.minPrice || filters.maxPrice) {
      const minText = filters.minPrice
        ? formatCurrency(Number(filters.minPrice))
        : "0₫";
      const maxText = filters.maxPrice
        ? formatCurrency(Number(filters.maxPrice))
        : "∞";
      chips.push({
        id: "price",
        label: `${minText} - ${maxText}`,
        onRemove: () => handleUpdateFilters({ minPrice: "", maxPrice: "" }),
      });
    }

    if (isInStock) {
      chips.push({
        id: "inStock",
        label: t("products.inStockChip"),
        onRemove: () => handleUpdateFilters({ inStock: "" }),
      });
    }

    if (isFlashSale) {
      chips.push({
        id: "isFlashSale",
        label: t("products.flashSaleChip"),
        onRemove: () => handleUpdateFilters({ isFlashSale: "" }),
      });
    }

    SPEC_KEYS.forEach((key) => {
      if (filters[key]) {
        String(filters[key])
          .split(",")
          .filter(Boolean)
          .forEach((val) => {
            chips.push({
              id: `${key}-${val}`,
              label: `${key.toUpperCase()}: ${val}`,
              onRemove: () => {
                const next = String(filters[key])
                  .split(",")
                  .filter((v) => v && v !== val);
                handleUpdateFilters({ [key]: next.join(",") });
              },
            });
          });
      }
    });

    return chips;
  }, [filters, categories, brands, handleUpdateFilters, isInStock, isFlashSale, t]);

  const gridColsClass = isSidebarOpen
    ? "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5";

  return (
    <div className="container-custom min-w-0 space-y-4">
      {/* Top Prominent Brand Logo Pill Strip (CellphoneS / TGDĐ style) */}
      <BrandPillStrip
        brands={brands}
        isValueSelected={isValueSelected}
        onToggleBrand={handleToggleMultiValue}
      />

      <div className="flex flex-col md:flex-row gap-6 lg:gap-7 min-w-0">
        {/* Toggleable Sticky Desktop Sidebar (>= 768px) */}
        {isSidebarOpen && (
          <div className="hidden md:block w-64 lg:w-[276px] shrink-0">
            <SidebarFilterPanel
              filters={filters}
              categories={categories}
              brands={brands}
              attributes={attributes}
              activeCount={activeChips.length}
              onUpdateFilters={handleUpdateFilters}
              onClearFilters={handleClearFilters}
              onToggleMultiValue={handleToggleMultiValue}
              isValueSelected={isValueSelected}
            />
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Clean Retail Tech Toolbar */}
          <div className="rounded-2xl bg-white dark:bg-[#111c33] border border-slate-200/80 dark:border-slate-700/70 shadow-xs p-3 sm:p-3.5 space-y-3">
            {/* Row 1: Filter Toggle + Search + Sort */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              {/* Desktop Sidebar Toggle */}
              <button
                type="button"
                onClick={() => setIsSidebarOpen((prev) => !prev)}
                aria-expanded={isSidebarOpen}
                className="hidden md:inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-blue-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                {isSidebarOpen ? (
                  <PanelLeftClose className="size-4 text-blue-600 dark:text-blue-400" />
                ) : (
                  <PanelLeftOpen className="size-4 text-blue-600 dark:text-blue-400" />
                )}
                <span>{t("products.filter")}</span>
                {activeChips.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums">
                    {activeChips.length}
                  </span>
                )}
              </button>

              {/* Search Input (300ms debounce) */}
              <div className="relative flex-1 min-w-0">
                {searchInput.trim() !== (filters.q || "") || isPlaceholderData ? (
                  <Loader2
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-blue-600 animate-spin pointer-events-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Search
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none"
                    aria-hidden="true"
                  />
                )}
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t("products.searchPlaceholder")}
                  aria-label={t("products.searchPlaceholder")}
                  className="w-full h-10 pl-10 pr-9 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-blue-500 transition-colors"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      handleUpdateFilters({ q: "" });
                    }}
                    aria-label={t("products.clearSearch")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 size-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Mobile Drawer Trigger + Sort */}
              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  className="md:hidden inline-flex items-center gap-2 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                >
                  <SlidersHorizontal className="size-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>{t("products.filter")}</span>
                  {activeChips.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums">
                      {activeChips.length}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <ArrowUpDown
                    className="size-3.5 text-slate-400 hidden sm:block shrink-0"
                    aria-hidden="true"
                  />
                  <select
                    aria-label={t("products.sortBy")}
                    value={filters.sort || "newest"}
                    onChange={(e) => handleUpdateFilters({ sort: e.target.value })}
                    className="h-10 px-3 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 outline-none focus:border-blue-500 cursor-pointer dark:[color-scheme:dark]"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {t(`products.sortOptions.${opt}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Row 2: Quick Filter Chips (Flash Sale, In Stock, Price Presets) */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                aria-pressed={isFlashSale}
                onClick={() => handleUpdateFilters({ isFlashSale: isFlashSale ? "" : "true" })}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  isFlashSale
                    ? "bg-amber-50 dark:bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300"
                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400"
                }`}
              >
                <Zap className="size-3.5 text-amber-500" />
                <span>{t("products.flashSaleChip")}</span>
              </button>

              <button
                type="button"
                aria-pressed={isInStock}
                onClick={() => handleUpdateFilters({ inStock: isInStock ? "" : "true" })}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  isInStock
                    ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                    : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400"
                }`}
              >
                <PackageCheck className="size-3.5 text-emerald-500" />
                <span>{t("products.inStockChip")}</span>
              </button>

              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-0.5 shrink-0" aria-hidden="true" />

              {UNIFIED_PRICE_PRESETS.map((preset) => {
                const isSelected =
                  String(filters.minPrice || "") === preset.minPrice &&
                  String(filters.maxPrice || "") === preset.maxPrice;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      handleUpdateFilters(
                        isSelected
                          ? { minPrice: "", maxPrice: "" }
                          : { minPrice: preset.minPrice, maxPrice: preset.maxPrice },
                      )
                    }
                    className={`h-8 px-3 rounded-lg border text-xs font-medium tabular-nums transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      isSelected
                        ? "bg-blue-600 border-blue-600 text-white font-semibold"
                        : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Filter Chips & Result Count */}
          {(activeChips.length > 0 || !loading) && (
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {activeChips.length > 0 && (
                  <>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                      {t("products.activeFilters")}
                    </span>
                    {activeChips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={chip.onRemove}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-colors cursor-pointer max-w-full"
                      >
                        <span className="truncate">{chip.label}</span>
                        <X className="size-3 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      <span>{t("products.clearAllFilters")}</span>
                    </button>
                  </>
                )}
              </div>

              {!loading && !error && (
                <div className="flex items-center gap-2 shrink-0">
                  {isFiltering && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      <span>{t("products.searching")}</span>
                    </span>
                  )}
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    {t("products.resultsCount", {
                      count: products.length,
                      total,
                    })}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Product Grid / States */}
          {loading ? (
            <div className={`grid ${gridColsClass} gap-3 sm:gap-4`}>
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={`catalog-skeleton-${i}`} />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title={t("products.errorTitle")}
              description={t("products.errorDescription")}
              retryText={t("products.retry")}
              onRetry={refetch}
            />
          ) : products.length === 0 ? (
            activeChips.length > 0 ? (
              <FilteredEmptyState
                title={t("products.emptyTitle")}
                description={t("products.emptyDescription")}
                resetText={t("products.clearAllFilters")}
                onReset={handleClearFilters}
              />
            ) : (
              <EmptyState
                title={t("products.emptyTitle")}
                description={t("products.emptyDescription")}
              />
            )
          ) : (
            <>
              {isFiltering && (
                <div
                  role="progressbar"
                  aria-label={t("products.searching")}
                  className="h-0.5 w-full bg-slate-200 dark:bg-slate-800 overflow-hidden rounded-full"
                >
                  <div className="h-full w-1/3 bg-blue-600 animate-pulse rounded-full" />
                </div>
              )}
              <div
                className={`grid ${gridColsClass} gap-3 sm:gap-4 transition-opacity duration-200 ${
                  isFiltering ? "opacity-60 pointer-events-none" : "opacity-100"
                }`}
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <AppPagination
                page={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
                loading={isPlaceholderData}
              />
            </>
          )}
        </div>
      </div>

      {/* Staged Mobile Filter Drawer (< 768px) */}
      <FilterSlideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        filters={filters}
        totalItems={total}
        categories={categories}
        brands={brands}
        attributes={attributes}
        onUpdateFilters={handleUpdateFilters}
        onClearFilters={handleClearFilters}
      />
    </div>
  );
};

export default AllProducts;
