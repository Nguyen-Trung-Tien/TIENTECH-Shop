import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Clock,
  Tag,
  SlidersHorizontal,
  RotateCcw,
  Check,
} from "lucide-react";
import ProductCard from "../ProductCard/ProductCard";
import { ProductCardSkeleton } from "../Loading";
import { EmptyState } from "../ui";
import { calculateFinalPrice } from "../../utils/priceHelper";

const PRICE_RANGES = {
  all: { min: 0, max: Infinity },
  under5: { min: 0, max: 5_000_000 },
  "5to15": { min: 5_000_000, max: 15_000_000 },
  "15to30": { min: 15_000_000, max: 30_000_000 },
  over30: { min: 30_000_000, max: Infinity },
};

const ProductSection = ({
  products = [],
  categories = [],
  brands = [],
  parentLoading = false,
}) => {
  const { t } = useTranslation("catalog");
  const [activeTab, setActiveTab] = useState("featured");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedBrandId, setSelectedBrandId] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const quickCategories = useMemo(() => {
    const list = Array.isArray(categories) ? categories : [];
    return list.slice(0, 8);
  }, [categories]);

  const availableBrands = useMemo(() => {
    if (Array.isArray(brands) && brands.length > 0) {
      return brands;
    }
    const map = new Map();
    for (const p of Array.isArray(products) ? products : []) {
      const b = p?.brand || p?.Brand;
      const bId = p?.brandId ?? b?.id;
      if (bId && b?.name && !map.has(String(bId))) {
        map.set(String(bId), { id: bId, name: b.name });
      }
    }
    return Array.from(map.values());
  }, [brands, products]);

  const hasActiveFilters =
    activeTab !== "featured" ||
    selectedCategoryId !== "all" ||
    selectedBrandId !== "all" ||
    priceRange !== "all" ||
    sortBy !== "default" ||
    inStockOnly;

  const handleResetFilters = () => {
    setActiveTab("featured");
    setSelectedCategoryId("all");
    setSelectedBrandId("all");
    setPriceRange("all");
    setSortBy("default");
    setInStockOnly(false);
    setShowAll(false);
  };

  const filteredProducts = useMemo(() => {
    let list = Array.isArray(products) ? [...products] : [];

    if (selectedCategoryId !== "all") {
      list = list.filter((p) => {
        const catId = p.categoryId ?? p.category?.id ?? p.Category?.id;
        return String(catId) === String(selectedCategoryId);
      });
    }

    if (selectedBrandId !== "all") {
      list = list.filter((p) => {
        const bId = p.brandId ?? p.brand?.id ?? p.Brand?.id;
        return String(bId) === String(selectedBrandId);
      });
    }

    if (priceRange !== "all" && PRICE_RANGES[priceRange]) {
      const { min, max } = PRICE_RANGES[priceRange];
      list = list.filter((p) => {
        const price = calculateFinalPrice(p);
        return price >= min && price < max;
      });
    }

    if (inStockOnly) {
      list = list.filter((p) => {
        const stock = Number(p.totalStock ?? p.stock ?? 0);
        return stock > 0;
      });
    }

    if (activeTab === "discount") {
      list = list.filter(
        (p) =>
          (p.flashSaleActive && Number(p.flashSaleDiscount || 0) > 0) ||
          Number(p.discount || 0) > 0,
      );
    }

    if (sortBy === "price_asc") {
      list.sort((a, b) => calculateFinalPrice(a) - calculateFinalPrice(b));
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => calculateFinalPrice(b) - calculateFinalPrice(a));
    } else if (sortBy === "newest" || (sortBy === "default" && activeTab === "newest")) {
      list.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      );
    } else if (sortBy === "bestselling" || sortBy === "default") {
      list.sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
    }

    return list;
  }, [
    products,
    selectedCategoryId,
    selectedBrandId,
    priceRange,
    inStockOnly,
    activeTab,
    sortBy,
  ]);

  const displayedProducts = useMemo(
    () => (showAll ? filteredProducts : filteredProducts.slice(0, 12)),
    [filteredProducts, showAll],
  );

  const catalogLink = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedCategoryId !== "all") params.set("category", selectedCategoryId);
    if (selectedBrandId !== "all") params.set("brand", selectedBrandId);
    if (priceRange !== "all" && PRICE_RANGES[priceRange]) {
      const { min, max } = PRICE_RANGES[priceRange];
      if (min > 0) params.set("minPrice", String(min));
      if (Number.isFinite(max)) params.set("maxPrice", String(max));
    }
    if (inStockOnly) params.set("inStock", "true");
    if (sortBy !== "default") params.set("sort", sortBy);
    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }, [selectedCategoryId, selectedBrandId, priceRange, inStockOnly, sortBy]);

  return (
    <section
      aria-label={t("home.featured.title")}
      className="py-4 sm:py-5 bg-[var(--surface-0)] border-b border-[var(--border-subtle)]"
    >
      <div className="container-custom">
        {/* Compact Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              <SlidersHorizontal className="size-3.5 shrink-0" aria-hidden="true" />
              {t("home.featured.badge")}
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              {t("home.featured.title")}
            </h2>
            {!parentLoading && (
              <span className="px-2 py-0.5 rounded-md bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                {t("home.featured.showingCount", {
                  count: filteredProducts.length,
                })}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-0.5 rounded-md bg-slate-100 dark:bg-dark-surface border border-slate-200 dark:border-dark-border">
              <button
                type="button"
                onClick={() => setActiveTab("featured")}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "featured"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                {t("home.featured.tabFeatured")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("newest")}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "newest"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Clock className="size-3.5" aria-hidden="true" />
                {t("home.featured.tabNewest")}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("discount")}
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === "discount"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Tag className="size-3.5" aria-hidden="true" />
                {t("home.featured.tabDiscount")}
              </button>
            </div>

            <Link
              to={catalogLink}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-surface text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-primary/50 transition-colors"
            >
              <span>{t("home.featured.viewAllProducts")}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Top Filter Bar: Categories + Brand + Price + Sort + In-stock */}
        <div className="rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] p-2.5 sm:p-3 mb-4 space-y-2.5">
          {quickCategories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("all")}
                className={`h-8 px-3 rounded-md text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  selectedCategoryId === "all"
                    ? "bg-primary text-white border-primary"
                    : "bg-[var(--surface-0)] text-slate-600 dark:text-slate-300 border-[var(--border-subtle)] hover:border-primary/40"
                }`}
              >
                {t("home.featured.allCategories")}
              </button>
              {quickCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(String(cat.id))}
                  className={`h-8 px-3 rounded-md text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                    String(selectedCategoryId) === String(cat.id)
                      ? "bg-primary text-white border-primary"
                      : "bg-[var(--surface-0)] text-slate-600 dark:text-slate-300 border-[var(--border-subtle)] hover:border-primary/40"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {/* Brand select */}
            <select
              aria-label={t("home.featured.filterBrandAll")}
              value={selectedBrandId}
              onChange={(e) => setSelectedBrandId(e.target.value)}
              className="h-9 px-2.5 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">{t("home.featured.filterBrandAll")}</option>
              {availableBrands.map((brand) => (
                <option key={brand.id} value={String(brand.id)}>
                  {brand.name}
                </option>
              ))}
            </select>

            {/* Price range select */}
            <select
              aria-label={t("home.featured.filterPriceAll")}
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className="h-9 px-2.5 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">{t("home.featured.filterPriceAll")}</option>
              <option value="under5">{t("home.featured.priceUnder5")}</option>
              <option value="5to15">{t("home.featured.price5to15")}</option>
              <option value="15to30">{t("home.featured.price15to30")}</option>
              <option value="over30">{t("home.featured.priceOver30")}</option>
            </select>

            {/* Sort select */}
            <select
              aria-label={t("home.featured.sortDefault")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 px-2.5 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="default">{t("home.featured.sortDefault")}</option>
              <option value="price_asc">{t("home.featured.sortPriceAsc")}</option>
              <option value="price_desc">{t("home.featured.sortPriceDesc")}</option>
              <option value="bestselling">{t("home.featured.sortBestselling")}</option>
              <option value="newest">{t("home.featured.sortNewest")}</option>
            </select>

            {/* In stock toggle */}
            <button
              type="button"
              onClick={() => setInStockOnly((prev) => !prev)}
              aria-pressed={inStockOnly}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                inStockOnly
                  ? "bg-primary/10 border-primary text-primary"
                  : "bg-[var(--surface-0)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-primary/40"
              }`}
            >
              <Check
                className={`size-3.5 ${inStockOnly ? "opacity-100" : "opacity-40"}`}
                aria-hidden="true"
              />
              <span>{t("home.featured.inStockOnly")}</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-950/50 transition-colors cursor-pointer ml-auto"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>{t("home.featured.resetFilters")}</span>
              </button>
            )}
          </div>
        </div>

        {/* Product Grid or Skeleton */}
        {parentLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, idx) => (
              <ProductCardSkeleton key={`home-skeleton-${idx}`} />
            ))}
          </div>
        ) : displayedProducts.length > 0 ? (
          <>
            <Motion.div
              key={`${activeTab}-${selectedCategoryId}-${selectedBrandId}-${priceRange}-${sortBy}-${inStockOnly}`}
              initial={{ opacity: 0.45, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3"
            >
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </Motion.div>
            {filteredProducts.length > 12 && (
              <div className="flex justify-center mt-4">
                <button
                  type="button"
                  onClick={() => setShowAll((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-primary/50 text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {showAll
                    ? t("home.featured.showLess")
                    : t("home.featured.showMore", {
                        count: filteredProducts.length - 12,
                      })}
                </button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title={t("home.featured.emptyTitle")}
            description={t("home.featured.emptyDescription")}
            actionText={t("home.featured.resetFilters")}
            onAction={handleResetFilters}
          />
        )}
      </div>
    </section>
  );
};

export default ProductSection;
