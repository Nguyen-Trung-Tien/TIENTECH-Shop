import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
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
        <section className="py-8 bg-slate-50/50 dark:bg-black/50 transition-colors duration-300">
          <div className="container-custom">
            <div className="flex flex-col items-center mb-8 text-center">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight uppercase">
                {t("categoriesSection.loadingTitle")}
              </h2>
              <div className="h-1.5 w-16 bg-blue-600 mt-2 rounded-full shadow-lg shadow-blue-500/20"></div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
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
      <section className="py-5 sm:py-6 bg-white dark:bg-dark-bg border-b border-slate-200/80 dark:border-slate-800/80 transition-colors duration-200 relative overflow-hidden">
        <div className="container-custom relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-4 gap-3">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                {t("categoriesSection.titlePrefix")}{" "}
                <span className="text-primary dark:text-blue-400">
                  {t("categoriesSection.titleHighlight")}
                </span>
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((cat, index) => (
              <Motion.div
                key={cat.id || index}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.03 }}
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group cursor-pointer min-w-0"
              >
                <div className="relative p-2.5 glass-card hover:border-primary/40 transition-colors duration-200 flex flex-col justify-between h-full">
                  <div className="relative w-full h-20 sm:h-24 rounded-md overflow-hidden bg-[var(--surface-0)] mb-2 flex items-center justify-center p-2 border border-[var(--border-subtle)]">
                    <img
                      src={cat.image || cat.imageUrl || "/images/no-image.png"}
                      alt={cat.name}
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    {cat.productCount > 0 && (
                      <span className="absolute top-2 right-2 text-[10px] font-bold font-mono bg-slate-900/85 dark:bg-slate-800/90 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full shadow-xs">
                        {cat.productCount}
                      </span>
                    )}
                  </div>

                  <div className="text-center mt-auto min-w-0 px-1">
                    <h3 className="text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-sm tracking-tight truncate group-hover:text-primary dark:group-hover:text-primary-light transition-colors">
                      {cat.name}
                    </h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block truncate mt-1 group-hover:text-primary transition-colors">
                      {t("categoriesSection.viewProducts")} &rarr;
                    </span>
                  </div>
                </div>
              </Motion.div>
            ))}
          </div>
        </div>
      </section>
    );
  },
);

export default CategorySection;
