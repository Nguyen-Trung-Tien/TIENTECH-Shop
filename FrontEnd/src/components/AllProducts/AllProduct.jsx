import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  Loader2,
  X,
  SlidersHorizontal,
  RotateCcw,
  ArrowUpDown,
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
import FilterSlideDrawer from "./FilterSlideDrawer";
import { formatCurrency } from "../../utils/format";

const SPEC_KEYS = ["ram", "rom", "os", "screen", "battery", "refresh_rate"];
const SORT_OPTIONS = ["newest", "price_asc", "price_desc", "best_selling"];
const PRICE_PRESETS = [
  { key: "under5", label: "< 5tr", minPrice: "", maxPrice: "5000000" },
  { key: "5to15", label: "5–15tr", minPrice: "5000000", maxPrice: "15000000" },
  { key: "15to30", label: "15–30tr", minPrice: "15000000", maxPrice: "30000000" },
  { key: "over30", label: "> 30tr", minPrice: "30000000", maxPrice: "" },
];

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

      // Normalize slug token to ID if present in catalog list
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

    if (filters.inStock === "true") {
      chips.push({
        id: "inStock",
        label: t("products.inStockChip"),
        onRemove: () => handleUpdateFilters({ inStock: "" }),
      });
    }

    if (filters.isFlashSale === "true" || filters.flashSaleOnly) {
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
  }, [filters, categories, brands, handleUpdateFilters, t]);

  return (
    <div className="container-custom min-w-0">
      <div className="flex flex-col md:flex-row gap-6 lg:gap-8 min-w-0">
        {/* Desktop Sidebar Filter (>= 768px) */}
        <div className="hidden md:block w-64 lg:w-72 shrink-0">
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

        {/* Main Content */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Top Search, Mobile Filter Button & Sort Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-dark-surface p-3 sm:p-4 rounded-2xl border border-slate-200/90 dark:border-dark-border shadow-xs">
            {/* Search Input (300ms debounce) */}
            <div className="relative flex-1 min-w-0">
              {searchInput.trim() !== (filters.q || "") || isPlaceholderData ? (
                <Loader2
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-primary animate-spin pointer-events-none"
                  aria-hidden="true"
                />
              ) : (
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
              )}
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("products.searchPlaceholder")}
                aria-label={t("products.searchPlaceholder")}
                className="w-full pl-9 pr-9 py-2 rounded-xl text-sm bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-primary"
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

            {/* Mobile Filter Drawer Trigger + Sort */}
            <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="md:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-bg text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <SlidersHorizontal className="size-3.5 text-primary" aria-hidden="true" />
                <span>{t("products.filter")}</span>
                {activeChips.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold">
                    {activeChips.length}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2">
                <ArrowUpDown
                  className="size-3.5 text-slate-400 hidden sm:block shrink-0"
                  aria-hidden="true"
                />
                <select
                  aria-label={t("products.sortBy")}
                  value={filters.sort || "newest"}
                  onChange={(e) => handleUpdateFilters({ sort: e.target.value })}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-800 dark:text-slate-100 outline-none focus:border-primary cursor-pointer"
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

          {/* 1-Tap System-Wide Price Presets */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRICE_PRESETS.map((preset) => {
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
                        : { minPrice: preset.minPrice, maxPrice: preset.maxPrice }
                    )
                  }
                  className={`px-2.5 py-1 rounded-[var(--radius-sm)] border text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Active Filter Chips & Result Count */}
          {(activeChips.length > 0 || !loading) && (
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                {activeChips.length > 0 && (
                  <>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
                      {t("products.activeFilters")}
                    </span>
                    {activeChips.map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={chip.onRemove}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary dark:text-blue-400 border border-primary/20 text-xs font-semibold hover:bg-primary/15 transition-colors cursor-pointer max-w-full"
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
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      <span>{t("products.searching")}</span>
                    </span>
                  )}
                  <p className="text-xs text-slate-500 dark:text-slate-400">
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
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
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
                  className="h-0.5 w-full bg-slate-200 dark:bg-dark-border overflow-hidden rounded-full"
                >
                  <div className="h-full w-1/3 bg-primary animate-pulse rounded-full" />
                </div>
              )}
              <div
                className={`grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 transition-opacity duration-200 ${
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

      {/* Mobile Filter Drawer (< 768px) */}
      <FilterSlideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeCount={activeChips.length}
        filters={filters}
        categories={categories}
        brands={brands}
        attributes={attributes}
        onUpdateFilters={handleUpdateFilters}
        onClearFilters={handleClearFilters}
        onToggleMultiValue={handleToggleMultiValue}
        isValueSelected={isValueSelected}
      />
    </div>
  );
};

export default AllProducts;
