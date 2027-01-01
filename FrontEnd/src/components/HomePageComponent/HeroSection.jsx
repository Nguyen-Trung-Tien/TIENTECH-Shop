import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { m as Motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  LayoutGrid,
  Sparkles,
  Tag,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { formatCurrency } from "../../utils/format";
import { calculateFinalPrice } from "../../utils/priceHelper";
import { Skeleton } from "../Loading";
import Tilt3DCard from "../ui/Tilt3DCard";
import { useAdaptive3D } from "../../hooks/useAdaptive3D";
import { useOptionalTheme } from "../../context/useTheme";
import {
  IMAGE_CROSSFADE_VARIANTS,
  SNAPPY_TRANSITION,
  TACTILE_PRESS,
} from "../../styles/motion";

const HeroHardwareCanvas = lazy(() => import("../three/HeroHardwareCanvas"));

const AUTO_ADVANCE_MS = 6000;

const HeroSection = ({ homeData, loading = false }) => {
  const { t } = useTranslation("catalog");
  const { theme } = useOptionalTheme();
  const { allowWebGL } = useAdaptive3D();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const showcaseItems = useMemo(() => {
    const flash = Array.isArray(homeData?.flashSale) ? homeData.flashSale : [];
    const products = Array.isArray(homeData?.products) ? homeData.products : [];
    const seen = new Set();
    const merged = [];

    for (const item of [...flash, ...products]) {
      if (!item) continue;
      const key = String(item.id ?? item.slug ?? item.name);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
      if (merged.length >= 4) break;
    }
    return merged;
  }, [homeData]);

  const featuredCategories = useMemo(() => {
    const cats = Array.isArray(homeData?.categories) ? homeData.categories : [];
    return cats.slice(0, 8);
  }, [homeData]);

  const safeIndex =
    showcaseItems.length > 0 ? activeIndex % showcaseItems.length : 0;
  const activeProduct = showcaseItems[safeIndex] || null;

  useEffect(() => {
    if (showcaseItems.length <= 1 || isPaused) return undefined;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % showcaseItems.length);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [showcaseItems.length, isPaused]);

  const activePricing = useMemo(() => {
    if (!activeProduct) return null;
    const base = Number(activeProduct.basePrice ?? activeProduct.price ?? 0);
    const finalPrice = calculateFinalPrice(activeProduct);
    const discountPct =
      activeProduct.flashSaleActive && activeProduct.flashSaleDiscount > 0
        ? Number(activeProduct.flashSaleDiscount)
        : Number(activeProduct.discount || 0);
    const saved = Math.max(0, base - finalPrice);
    return { base, finalPrice, discountPct, saved };
  }, [activeProduct]);

  const activeLink = activeProduct
    ? `/product-detail/${activeProduct.slug || activeProduct.id}`
    : "/products";

  const handlePrev = () => {
    if (showcaseItems.length <= 1) return;
    setActiveIndex(
      (prev) => (prev - 1 + showcaseItems.length) % showcaseItems.length,
    );
  };

  const handleNext = () => {
    if (showcaseItems.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % showcaseItems.length);
  };

  return (
    <section
      aria-label={t("home.stage.sectionAria", "Flagship Showcase")}
      className="relative overflow-x-clip bg-[var(--surface-0)] border-b border-[var(--border-subtle)] pt-4 pb-5 sm:pt-6 sm:pb-7 transition-colors duration-200"
    >
      <div className="container-custom space-y-3.5 sm:space-y-4">
        {/* Main Editorial Stage */}
        {loading ? (
          <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3.5">
                <Skeleton className="h-5 w-36 rounded-md" />
                <Skeleton className="h-9 w-4/5 rounded-md" />
                <Skeleton className="h-4 w-full rounded-md" />
                <Skeleton className="h-4 w-2/3 rounded-md" />
                <Skeleton className="h-8 w-44 rounded-md" />
                <div className="flex gap-2.5 pt-2">
                  <Skeleton className="h-10 w-36 rounded-md" />
                  <Skeleton className="h-10 w-32 rounded-md" />
                </div>
              </div>
              <div className="lg:col-span-5 flex justify-center">
                <Skeleton className="w-52 h-52 sm:w-64 sm:h-64 rounded-xl" />
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-4 border-t border-[var(--border-subtle)]">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          </div>
        ) : (
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={() => setIsPaused(false)}
            className="relative rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] overflow-hidden"
          >
            {/* Subtle Swiss Technical Dot Grid Background */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
              style={{
                backgroundImage:
                  "radial-gradient(var(--border-strong) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />

            {/* Lazy-loaded 3D Ambient Hardware Stage (Desktop / Capable GPU only) */}
            {allowWebGL && (
              <Suspense fallback={null}>
                <HeroHardwareCanvas
                  theme={theme}
                  isFlashSale={Boolean(activeProduct?.flashSaleActive)}
                  className="opacity-70 dark:opacity-90"
                />
              </Suspense>
            )}

            {/* Stage Content */}
            <div className="relative z-10 p-5 sm:p-7 lg:p-9">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                {/* Left Column: Editorial Copy & Pricing */}
                <div className="lg:col-span-7 min-w-0 space-y-4 text-center lg:text-left">
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60 text-[var(--accent-primary)] text-[11px] font-bold uppercase tracking-wider font-mono">
                      <Sparkles className="size-3 shrink-0" aria-hidden="true" />
                      <span>
                        {activeProduct?.flashSaleActive
                          ? t("home.bento.flashDealBadge")
                          : t("home.bento.flagshipBadge")}
                      </span>
                    </span>
                    {activeProduct?.brand?.name && (
                      <span className="px-2.5 py-1 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[11px] font-semibold font-mono text-[var(--text-secondary)]">
                        {activeProduct.brand.name}
                      </span>
                    )}
                    {showcaseItems.length > 1 && (
                      <span className="px-2 py-1 rounded-md text-[11px] font-mono tabular-nums text-[var(--text-muted)]">
                        {String(safeIndex + 1).padStart(2, "0")} /{" "}
                        {String(showcaseItems.length).padStart(2, "0")}
                      </span>
                    )}
                  </div>

                  <AnimatePresence mode="wait">
                    <Motion.div
                      key={activeProduct?.id || "fallback"}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={SNAPPY_TRANSITION}
                      className="space-y-3"
                    >
                      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight leading-[1.15] line-clamp-2 break-words [overflow-wrap:anywhere]">
                        {activeProduct?.name || t("home.bento.fallbackName")}
                      </h1>

                      <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed line-clamp-2 max-w-2xl mx-auto lg:mx-0 break-words">
                        {activeProduct?.shortDescription ||
                          activeProduct?.description?.replace(/<[^>]+>/g, "") ||
                          t("home.bento.fallbackDesc")}
                      </p>

                      {activePricing && activePricing.finalPrice > 0 && (
                        <div className="flex flex-wrap items-baseline justify-center lg:justify-start gap-2.5 pt-1">
                          <span className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[var(--accent-primary)]">
                            {formatCurrency(activePricing.finalPrice)}
                          </span>
                          {activePricing.discountPct > 0 &&
                            activePricing.base > activePricing.finalPrice && (
                              <>
                                <span className="text-sm font-mono tabular-nums text-[var(--text-muted)] line-through">
                                  {formatCurrency(activePricing.base)}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-[var(--semantic-danger)] text-xs font-mono font-bold tabular-nums">
                                  -{Math.round(activePricing.discountPct)}%
                                </span>
                              </>
                            )}
                        </div>
                      )}
                    </Motion.div>
                  </AnimatePresence>

                  {/* Primary & Secondary CTAs */}
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
                    <Motion.div {...TACTILE_PRESS}>
                      <Link
                        to={activeLink}
                        className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-blue-600/20 transition-colors"
                      >
                        <span>{t("home.bento.buyFlagship")}</span>
                        <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                      </Link>
                    </Motion.div>
                    <Motion.div {...TACTILE_PRESS}>
                      <Link
                        to="/products"
                        className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-primary)] text-xs sm:text-sm font-semibold border border-[var(--border-subtle)] transition-colors"
                      >
                        <LayoutGrid className="size-4 shrink-0" aria-hidden="true" />
                        <span>{t("home.bento.exploreProduct")}</span>
                      </Link>
                    </Motion.div>

                    {showcaseItems.length > 1 && (
                      <div className="inline-flex items-center gap-1 ml-auto sm:ml-2">
                        <button
                          type="button"
                          onClick={handlePrev}
                          aria-label={t("home.stage.prevSlide", "Sản phẩm trước")}
                          className="size-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNext}
                          aria-label={t("home.stage.nextSlide", "Sản phẩm tiếp theo")}
                          className="size-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] hover:border-[var(--accent-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ChevronRight className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: 3D Flagship Product Visual Stage */}
                <div className="lg:col-span-5 flex items-center justify-center min-w-0">
                  <Tilt3DCard
                    maxTilt={7}
                    glareOpacity={0.18}
                    className="w-full max-w-[340px] sm:max-w-[310px] rounded-xl"
                  >
                    <Link
                      to={activeLink}
                      className="relative w-full aspect-[4/3] sm:aspect-square rounded-xl bg-[var(--surface-0)]/90 dark:bg-[var(--surface-0)]/80 border border-[var(--border-subtle)] shadow-lg shadow-slate-900/5 dark:shadow-black/40 p-5 flex items-center justify-center group overflow-hidden"
                    >
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-4 rounded-full bg-radial from-blue-500/15 via-transparent to-transparent blur-xl"
                      />
                      <AnimatePresence mode="wait">
                        <Motion.img
                          key={activeProduct?.id || activeProduct?.image || "fallback-img"}
                          src={activeProduct?.image || "/images/no-image.png"}
                          alt={activeProduct?.name || t("home.bento.fallbackName")}
                          loading="eager"
                          decoding="async"
                          fetchPriority="high"
                          variants={IMAGE_CROSSFADE_VARIANTS}
                          initial="initial"
                          animate="animate"
                          exit="exit"
                          className="relative z-10 w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal transition-transform duration-300 ease-out group-hover:scale-105 drop-shadow-[0_14px_24px_rgba(15,23,42,0.16)] dark:drop-shadow-[0_16px_28px_rgba(0,0,0,0.55)]"
                        />
                      </AnimatePresence>
                    </Link>
                  </Tilt3DCard>
                </div>
              </div>
            </div>

            {/* Interactive Flagship Dock Switcher */}
            {showcaseItems.length > 1 && (
              <div className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--surface-0)]/80 px-3 py-2.5 sm:px-5 sm:py-3">
                <div
                  role="tablist"
                  aria-label={t("home.stage.dockAria", "Chọn sản phẩm nổi bật")}
                  className="grid grid-cols-2 lg:grid-cols-4 gap-2"
                >
                  {showcaseItems.map((item, idx) => {
                    const isSelected = idx === safeIndex;
                    const price = calculateFinalPrice(item);
                    return (
                      <button
                        key={item.id || idx}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveIndex(idx)}
                        className={`group flex items-center gap-2.5 p-2 rounded-lg border text-left transition-all cursor-pointer min-w-0 ${
                          isSelected
                            ? "bg-[var(--surface-1)] border-[var(--accent-primary)] shadow-xs"
                            : "bg-transparent border-transparent hover:bg-[var(--surface-1)] hover:border-[var(--border-subtle)]"
                        }`}
                      >
                        <div className="size-11 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)] p-1 flex items-center justify-center shrink-0">
                          <img
                            src={item.image || "/images/no-image.png"}
                            alt=""
                            aria-hidden="true"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs font-semibold truncate ${
                              isSelected
                                ? "text-[var(--text-primary)]"
                                : "text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                            }`}
                          >
                            {item.name}
                          </p>
                          {price > 0 && (
                            <p className="text-[11px] font-mono tabular-nums font-bold text-[var(--accent-primary)] truncate mt-0.5">
                              {formatCurrency(price)}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quick Category Pill Rail + Instant Actions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none min-w-0">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0 hidden sm:inline">
              {t("home.bento.categoriesTitle")}:
            </span>
            {loading
              ? [1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-8 w-24 rounded-md shrink-0" />
                ))
              : featuredCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.slug || cat.id)}`}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap transition-colors shrink-0"
                  >
                    <Tag className="size-3 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </Link>
                ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/flash-sale"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/50 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors"
            >
              <Zap className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{t("home.bento.promoTitle")}</span>
            </Link>
            <Link
              to="/warranty-lookup"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-emerald-500/50 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t("home.bento.warrantyCta")}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
