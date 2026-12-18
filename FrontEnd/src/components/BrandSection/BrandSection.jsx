import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import Carousel from "../../features/shared/components/Carousel";
import { useBrandsQuery } from "../../features/shared/queries/catalogQueries";

const BrandSection = ({ brands: propBrands, parentLoading = false }) => {
  const { t } = useTranslation("catalog");
  const navigate = useNavigate();
  const hasPropBrands = Array.isArray(propBrands);
  const { data: queriedBrands = [], isLoading: queryLoading } = useBrandsQuery(
    15,
    !parentLoading && !hasPropBrands,
  );

  const brands = hasPropBrands ? propBrands : queriedBrands;
  const loading = parentLoading || (!hasPropBrands && queryLoading);

  if (loading || !brands || brands.length === 0) return null;

  return (
    <div className="container-custom py-6">
      <div className="flex items-center justify-between gap-3 mb-3 px-1">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          {t("brandSection.title")}
        </h2>
        <Link
          to="/brand"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-cyan-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md px-1.5 py-0.5"
        >
          <span>{t("brandSection.viewAll")}</span>
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-2xs">
        <Carousel
          items={brands}
          keyExtractor={(brand) => brand.id}
          ariaLabel={t("brandSection.ariaLabel")}
          autoPlayIntervalMs={3200}
          itemClassName="w-[120px] sm:w-[132px]"
          renderItem={(brand) => (
            <button
              type="button"
              onClick={() => navigate(`/brand/${brand.slug}`)}
              aria-label={t("brandSection.viewBrand", { name: brand.name })}
              className="w-full group cursor-pointer bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/90 shadow-2xs rounded-xl transition-all duration-300 flex items-center justify-center h-[42px] px-2.5 hover:shadow-md hover:border-cyan-500/40 dark:hover:border-cyan-500/40 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary touch-manipulation"
            >
              <img
                src={brand.image}
                alt={brand.name}
                loading="lazy"
                className="max-w-full max-h-[22px] object-contain transition-transform duration-300 opacity-90 group-hover:opacity-100 group-hover:scale-105"
              />
            </button>
          )}
        />
      </div>
    </div>
  );
};

export default BrandSection;
