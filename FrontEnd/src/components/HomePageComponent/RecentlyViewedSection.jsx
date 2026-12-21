import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { History, Trash2 } from "lucide-react";
import ProductCard from "../ProductCard/ProductCard";
import {
  clearRecentlyViewed,
  getRecentlyViewed,
} from "../../utils/recentlyViewed";

const RecentlyViewedSection = () => {
  const { t } = useTranslation("catalog");
  const [items, setItems] = useState(() => getRecentlyViewed().slice(0, 6));

  if (!items || items.length === 0) return null;

  const handleClear = () => {
    clearRecentlyViewed();
    setItems([]);
  };

  return (
    <section
      aria-label={t("home.recentlyViewed.title")}
      className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200"
    >
      <div className="container-custom">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <History
              className="size-4 text-[var(--accent-primary)] shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] tracking-tight truncate">
              {t("home.recentlyViewed.title")}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-rose-500/40 text-xs font-semibold text-[var(--text-secondary)] hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>{t("home.recentlyViewed.clear")}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default RecentlyViewedSection;
