import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ProductCardSkeleton as SkeletonCard } from "../Loading";
import { useCategoriesQuery } from "../../features/shared/queries/catalogQueries";

const CategorySection = React.memo(
  ({
    categories: propCategories,
    loading: propLoading,
    parentLoading = false,
  }) => {
    const { t } = useTranslation("catalog");
    const navigate = useNavigate();
    const shouldFetch = !parentLoading && !Array.isArray(propCategories);
    const { data: fetchedCategories = [], isLoading: queryLoading } =
      useCategoriesQuery(undefined, shouldFetch);

    const categories = Array.isArray(propCategories)
      ? propCategories
      : fetchedCategories;
    const loading =
      parentLoading || Boolean(propLoading) || (shouldFetch && queryLoading);

    if (loading) {
      return (
        <section className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)]">
          <div className="container-custom">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-[var(--text-primary)] tracking-tight">
                {t("categoriesSection.loadingTitle")}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          </div>
        </section>
      );
    }

    if (!categories || categories.length === 0) return null;

    return (
      <section className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200">
        <div className="container-custom">
          <div className="flex items-end justify-between mb-4 gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                {t("home.bento.categoriesSubtitle")}
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
                {t("categoriesSection.titlePrefix")}{" "}
                <span className="text-[var(--accent-primary)]">
                  {t("categoriesSection.titleHighlight")}
                </span>
              </h2>
            </div>

            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline shrink-0"
            >
              <span>{t("home.bento.viewAll")}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((cat, index) => (
              <Motion.button
                key={cat.id || index}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: (index % 6) * 0.03 }}
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group text-left cursor-pointer min-w-0 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] p-3 flex flex-col justify-between gap-2.5 transition-colors duration-200"
              >
                <div className="relative w-full h-20 rounded-lg overflow-hidden bg-[var(--surface-0)] flex items-center justify-center p-2 border border-[var(--border-subtle)]">
                  <img
                    src={cat.image || cat.imageUrl || "/images/no-image.png"}
                    alt={cat.name}
                    className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                  {cat.productCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 text-[10px] font-bold font-mono tabular-nums bg-[var(--surface-1)] text-[var(--text-primary)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded-md">
                      {cat.productCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--accent-primary)] transition-colors">
                    {cat.name}
                  </h3>
                  <ArrowRight
                    className="size-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Motion.button>
            ))}
          </div>
        </div>
      </section>
    );
  },
);

export default CategorySection;
