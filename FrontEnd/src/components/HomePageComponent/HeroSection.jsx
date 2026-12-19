import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  LayoutGrid,
  Sparkles,
  Tag,
} from "lucide-react";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { Skeleton } from "../Loading";

const HeroSection = ({ homeData, loading = false }) => {
  const { t } = useTranslation("catalog");

  const flagship = useMemo(() => {
    const flash = Array.isArray(homeData?.flashSale) ? homeData.flashSale : [];
    const products = Array.isArray(homeData?.products) ? homeData.products : [];
    return flash[0] || products[0] || null;
  }, [homeData]);

  const featuredCategories = useMemo(() => {
    const cats = Array.isArray(homeData?.categories) ? homeData.categories : [];
    return cats.slice(0, 4);
  }, [homeData]);

  const flagshipPricing = useMemo(() => {
    if (!flagship) return null;
    const base = Number(flagship.basePrice ?? flagship.price ?? 0);
    const finalPrice = calculateFinalPrice(flagship);
    const discountPct =
      flagship.flashSaleActive && flagship.flashSaleDiscount > 0
        ? Number(flagship.flashSaleDiscount)
        : Number(flagship.discount || 0);
    return { base, finalPrice, discountPct };
  }, [flagship]);

  const flagshipLink = flagship
    ? `/product-detail/${flagship.slug || flagship.id}`
    : "/products";

  return (
    <section className="relative overflow-x-clip bg-[var(--surface-0)] border-b border-[var(--border-subtle)] py-4 sm:py-5 transition-colors duration-200">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Primary Bento Tile: Flagship Product */}
          <div className="lg:col-span-7 xl:col-span-8 min-w-0">
            {loading ? (
              <div className="h-full min-h-[250px] rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
                <div className="flex-1 w-full space-y-3">
                  <Skeleton className="h-5 w-28 rounded-md" />
                  <Skeleton className="h-7 w-4/5 rounded-md" />
                  <Skeleton className="h-4 w-full rounded-md" />
                  <Skeleton className="h-4 w-2/3 rounded-md" />
                  <div className="flex gap-2.5 pt-1">
                    <Skeleton className="h-9 w-32 rounded-md" />
                    <Skeleton className="h-9 w-28 rounded-md" />
                  </div>
                </div>
                <Skeleton className="w-36 sm:w-44 aspect-square rounded-lg shrink-0" />
              </div>
            ) : (
              <div className="h-full rounded-[var(--radius-md)] bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
                <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-[11px] font-bold">
                    <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                    <span>
                      {flagship?.flashSaleActive
                        ? t("home.bento.flashDealBadge")
                        : t("home.bento.flagshipBadge")}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tracking-tight leading-tight line-clamp-2 break-words [overflow-wrap:anywhere]">
                    {flagship?.name || t("home.bento.fallbackName")}
                  </h1>

                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed break-words">
                    {flagship?.shortDescription ||
                      flagship?.brand?.name ||
                      t("home.bento.fallbackDesc")}
                  </p>

                  {flagshipPricing && flagshipPricing.finalPrice > 0 && (
                    <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-2 pt-0.5">
                      <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-[var(--accent-primary)]">
                        {formatCurrency(flagshipPricing.finalPrice)}
                      </span>
                      {flagshipPricing.discountPct > 0 &&
                        flagshipPricing.base > flagshipPricing.finalPrice && (
                          <>
                            <span className="text-xs font-mono tabular-nums text-[var(--text-muted)] line-through">
                              {formatCurrency(flagshipPricing.base)}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-rose-500/10 text-[var(--semantic-danger)] text-[11px] font-mono font-bold tabular-nums">
                              -{Math.round(flagshipPricing.discountPct)}%
                            </span>
                          </>
                        )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <Link
                      to={flagshipLink}
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors"
                    >
                      <span>{t("home.bento.buyFlagship")}</span>
                      <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/products"
                      className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-md bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-primary)] text-xs font-semibold border border-[var(--border-subtle)] transition-colors"
                    >
                      <LayoutGrid className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{t("home.bento.exploreProduct")}</span>
                    </Link>
                  </div>
                </div>

                <Link
                  to={flagshipLink}
                  className="w-28 h-28 sm:w-36 sm:h-36 lg:w-40 lg:h-40 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] p-2 flex items-center justify-center shrink-0 group"
                >
                  <img
                    src={flagship?.image || "/images/no-image.png"}
                    alt={flagship?.name || t("home.bento.fallbackName")}
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
              </div>
            )}
          </div>

          {/* Secondary Bento Tiles */}
          <div className="lg:col-span-5 xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 min-w-0">
            {/* Tile 1: Featured Categories */}
            <div className="rounded-lg bg-[var(--surface-1)] border border-[var(--border-subtle)] p-3.5 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {t("home.bento.categoriesTitle")}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {t("home.bento.categoriesSubtitle")}
                  </p>
                </div>
                <Link
                  to="/products"
                  className="text-xs font-semibold text-primary hover:underline shrink-0"
                >
                  {t("home.bento.viewAll")}
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-10 rounded-xl" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {featuredCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/products?category=${encodeURIComponent(cat.slug || cat.id)}`}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-dark-bg border border-slate-200/70 dark:border-dark-border hover:border-primary/50 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors min-w-0"
                    >
                      <Tag className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                      <span className="truncate">{cat.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Tile 2 & 3: Deals + Warranty */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4 min-w-0">
              <Link
                to="/products?isFlashSale=true"
                className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 p-4 flex flex-col justify-between gap-3 hover:border-amber-400 transition-colors min-w-0"
              >
                <div className="size-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Zap className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                    {t("home.bento.promoTitle")}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {t("home.bento.promoSubtitle")}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                  {t("home.bento.promoCta")}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </Link>

              <Link
                to="/warranty-lookup"
                className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-800/50 p-4 flex flex-col justify-between gap-3 hover:border-emerald-400 transition-colors min-w-0"
              >
                <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white break-words">
                    {t("home.bento.warrantyTitle")}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {t("home.bento.warrantySubtitle")}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {t("home.bento.warrantyCta")}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
