import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Sparkles, Clock } from "lucide-react";
import ProductCard from "../ProductCard/ProductCard";
import { ProductCardSkeleton } from "../Loading";
import { EmptyState } from "../ui";

const ProductSection = ({
  products = [],
  categories = [],
  parentLoading = false,
}) => {
  const { t } = useTranslation("catalog");
  const [activeTab, setActiveTab] = useState("featured");
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");

  const quickCategories = useMemo(() => {
    const list = Array.isArray(categories) ? categories : [];
    return list.slice(0, 6);
  }, [categories]);

  const displayedProducts = useMemo(() => {
    let list = Array.isArray(products) ? [...products] : [];

    if (selectedCategoryId !== "all") {
      list = list.filter((p) => {
        const catId = p.categoryId ?? p.category?.id ?? p.Category?.id;
        return String(catId) === String(selectedCategoryId);
      });
    }

    if (activeTab === "newest") {
      list.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime(),
      );
    } else {
      list.sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
    }

    return list.slice(0, 8);
  }, [products, selectedCategoryId, activeTab]);

  return (
    <section className="py-5 sm:py-6">
      <div className="container-custom">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary mb-1">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t("home.featured.badge")}
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t("home.featured.title")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t("home.featured.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-dark-surface border border-slate-200 dark:border-dark-border">
              <button
                type="button"
                onClick={() => setActiveTab("featured")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === "newest"
                    ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Clock className="size-3.5" aria-hidden="true" />
                {t("home.featured.tabNewest")}
              </button>
            </div>

            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-surface text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-primary/50 transition-colors"
            >
              <span>{t("home.featured.viewAllProducts")}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Quick category pills */}
        {quickCategories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedCategoryId("all")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                selectedCategoryId === "all"
                  ? "bg-primary text-white border-primary"
                  : "bg-white dark:bg-dark-surface text-slate-600 dark:text-slate-300 border-slate-200 dark:border-dark-border hover:border-primary/40"
              }`}
            >
              {t("home.featured.allCategories")}
            </button>
            {quickCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(String(cat.id))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  String(selectedCategoryId) === String(cat.id)
                    ? "bg-primary text-white border-primary"
                    : "bg-white dark:bg-dark-surface text-slate-600 dark:text-slate-300 border-slate-200 dark:border-dark-border hover:border-primary/40"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Product Grid or Skeleton */}
        {parentLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 8 }).map((_, idx) => (
              <ProductCardSkeleton key={`home-skeleton-${idx}`} />
            ))}
          </div>
        ) : displayedProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t("home.featured.emptyTitle")}
            description={t("home.featured.emptyDescription")}
            actionText={t("home.featured.viewAllProducts")}
            onAction={() => setSelectedCategoryId("all")}
          />
        )}
      </div>
    </section>
  );
};

export default ProductSection;
