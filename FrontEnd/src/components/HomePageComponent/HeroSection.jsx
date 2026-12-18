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
  Search,
  Camera,
} from "lucide-react";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { Skeleton } from "../Loading";
import { Kbd } from "../ui/Utilities";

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
    <section className="relative overflow-x-clip bg-[var(--surface-0)] border-b border-[var(--border-subtle)] py-6 sm:py-8 lg:py-10 transition-colors duration-200">
      <div className="container-custom space-y-5">
        {/* Command-First Hero Bar (Ctrl + K & Visual Search) */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("tientech:open_command_palette"))}
            className="flex-1 min-w-0 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[var(--radius-md)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border-subtle)] text-left transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-medium text-[var(--text-muted)] truncate">
                {t("home.bento.commandPlaceholder", "Tìm nhanh sản phẩm, SKU, đơn hàng hoặc hỏi AI...")}
              </span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 shrink-0">
              <Kbd>Ctrl</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("tientech:open_visual_search"))}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Camera className="size-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
              <span>{t("home.bento.visualSearchBtn", "Tìm bằng ảnh AI")}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Primary Bento Tile: Flagship Product */}
          <div className="lg:col-span-7 xl:col-span-8 min-w-0">
            {loading ? (
              <div className="h-full min-h-[340px] sm:min-h-[400px] rounded-2xl bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
                <div className="flex-1 w-full space-y-4">
                  <Skeleton className="h-6 w-32 rounded-full" />
                  <Skeleton className="h-10 w-4/5 rounded-xl" />
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-2/3 rounded-lg" />
                  <div className="flex gap-3 pt-2">
                    <Skeleton className="h-11 w-36 rounded-xl" />
                    <Skeleton className="h-11 w-32 rounded-xl" />
                  </div>
                </div>
                <Skeleton className="w-48 sm:w-64 aspect-square rounded-2xl shrink-0" />
              </div>
            ) : (
              <div className="h-full rounded-[var(--radius-md)] bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden">
                <div className="flex-1 min-w-0 space-y-4 text-center sm:text-left">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-xs font-bold">
                    <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {flagship?.flashSaleActive
                        ? t("home.bento.flashDealBadge")
                        : t("home.bento.flagshipBadge")}
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight line-clamp-2 break-words [overflow-wrap:anywhere]">
                    {flagship?.name || t("home.bento.fallbackName")}
                  </h1>

                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed break-words">
                    {flagship?.shortDescription ||
                      flagship?.brand?.name ||
                      t("home.bento.fallbackDesc")}
                  </p>

                  {flagshipPricing && flagshipPricing.finalPrice > 0 && (
                    <div className="flex flex-wrap items-baseline justify-center sm:justify-start gap-2.5 pt-1">
                      <span className="text-2xl sm:text-3xl font-black font-mono tabular-nums text-[var(--accent-primary)]">
                        {formatCurrency(flagshipPricing.finalPrice)}
                      </span>
                      {flagshipPricing.discountPct > 0 &&
                        flagshipPricing.base > flagshipPricing.finalPrice && (
                          <>
                            <span className="text-sm font-mono tabular-nums text-[var(--text-muted)] line-through">
                              {formatCurrency(flagshipPricing.base)}
                            </span>
                            <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-rose-500/10 text-[var(--semantic-danger)] text-xs font-mono font-bold tabular-nums">
                              -{Math.round(flagshipPricing.discountPct)}%
                            </span>
                          </>
                        )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
                    <Link
                      to={flagshipLink}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-sm transition-colors"
                    >
                      <span>{t("home.bento.buyFlagship")}</span>
                      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/products"
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors"
                    >
                      <LayoutGrid className="size-4 shrink-0" aria-hidden="true" />
                      <span>{t("home.bento.exploreProduct")}</span>
                    </Link>
                  </div>
                </div>

                <Link
                  to={flagshipLink}
                  className="w-48 sm:w-60 lg:w-64 xl:w-72 aspect-square rounded-2xl bg-slate-50 dark:bg-dark-bg border border-slate-100 dark:border-dark-border p-4 flex items-center justify-center shrink-0 group"
                >
                  <img
                    src={flagship?.image || "/images/no-image.png"}
                    alt={flagship?.name || t("home.bento.fallbackName")}
                    className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 group-hover:scale-105"
                  />
                </Link>
              </div>
            )}
          </div>

          {/* Secondary Bento Tiles */}
          <div className="lg:col-span-5 xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 min-w-0">
            {/* Tile 1: Featured Categories */}
            <div className="rounded-2xl bg-white dark:bg-dark-surface border border-slate-200/90 dark:border-dark-border p-5 shadow-xs flex flex-col justify-between min-w-0">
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
