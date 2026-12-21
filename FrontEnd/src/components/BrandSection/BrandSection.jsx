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
    <section
      aria-label={t("brandSection.ariaLabel")}
      className="bg-[var(--surface-0)] border-b border-[var(--border-subtle)] py-4 sm:py-5 transition-colors duration-200"
    >
      <div className="container-custom">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--text-muted)]">
            {t("brandSection.title")}
          </h2>
          <Link
            to="/brand"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline rounded-md px-1 py-0.5"
          >
            <span>{t("brandSection.viewAll")}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="p-2.5 sm:p-3 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)]">
          <Carousel
            items={brands}
            keyExtractor={(brand) => brand.id}
            ariaLabel={t("brandSection.ariaLabel")}
            autoPlayIntervalMs={3600}
            itemClassName="w-[116px] sm:w-[132px]"
            renderItem={(brand) => (
              <button
                type="button"
                onClick={() => navigate(`/brand/${brand.slug}`)}
                aria-label={t("brandSection.viewBrand", { name: brand.name })}
                className="w-full group cursor-pointer bg-[var(--surface-0)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] rounded-lg transition-colors duration-200 flex items-center justify-center h-[42px] px-3 touch-manipulation"
              >
                <img
                  src={brand.image}
                  alt={brand.name}
                  loading="lazy"
                  decoding="async"
                  className="max-w-full max-h-[20px] object-contain opacity-75 grayscale group-hover:opacity-100 group-hover:grayscale-0 transition-all duration-200"
                />
              </button>
            )}
          />
        </div>
      </div>
    </section>
  );
};

export default BrandSection;
