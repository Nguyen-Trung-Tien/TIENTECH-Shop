import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { Zap, Clock, Flame, ArrowRight } from "lucide-react";
import { getFlashSaleProductsApi } from "../../api/productApi";
import ProductCard from "../../components/ProductCard/ProductCard";
import { ProductCardSkeleton as SkeletonCard } from "../Loading";
import { ErrorState } from "../shared";
import LoadMoreButton from "../LoadMoreButton/LoadMoreButton";
import FlashSaleCountdown from "./FlashSaleCountdown";

const FlashSale = ({ products: propProducts, parentLoading = false }) => {
  const { t, i18n } = useTranslation("catalog");
  const [page, setPage] = useState(1);
  const [extraProducts, setExtraProducts] = useState([]);
  const [loadingMore, setLoadingMore] = useState(false);

  const shouldFetch = !parentLoading && !Array.isArray(propProducts);

  const {
    data: flashSaleData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["products", "flash-sale", 1, 12],
    queryFn: async () => {
      const res = await getFlashSaleProductsApi(1, 12);
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "FLASH_SALE_FETCH_FAILED");
      }
      return res;
    },
    enabled: shouldFetch,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const products = useMemo(() => {
    if (Array.isArray(propProducts)) return propProducts;
    const base = flashSaleData?.products || [];
    return extraProducts.length > 0 ? [...base, ...extraProducts] : base;
  }, [propProducts, flashSaleData?.products, extraProducts]);

  const upcomingProducts = flashSaleData?.upcomingProducts || [];
  const nextFlashSaleStart = flashSaleData?.nextFlashSaleStart || null;
  const isUpcoming = products.length === 0 && Boolean(nextFlashSaleStart);
  const totalPages = flashSaleData?.totalPages || 1;
  const currentPage = page;
  const loading = parentLoading || (shouldFetch && isLoading);

  const handleLoadMore = async () => {
    if (currentPage >= totalPages || loadingMore) return;
    setLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      const res = await getFlashSaleProductsApi(nextPage, 12);
      if (res?.errCode === 0 && Array.isArray(res.products)) {
        setExtraProducts((prev) => [...prev, ...res.products]);
        setPage(nextPage);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const countdownTarget =
    products.length > 0
      ? products[0]?.flashSaleEnd || null
      : isUpcoming
        ? nextFlashSaleStart
        : null;

  const countdownLabel =
    products.length > 0
      ? t("flashSale.endsIn")
      : isUpcoming
        ? t("flashSale.startsIn")
        : "";

  return (
    <section
      id="flash-sale-section"
      className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200"
    >
      <div className="container-custom">
        <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-5">
          {/* Editorial Flash Sale Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="size-10 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Zap className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight">
                    FLASH SALE
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-mono font-bold text-[10px] uppercase tracking-wider">
                    <Flame className="size-3 shrink-0" aria-hidden="true" />
                    <span>{t("flashSale.badge")}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                  {products.length > 0
                    ? t("flashSale.activeSubtitle")
                    : isUpcoming
                      ? t("flashSale.upcomingSubtitle")
                      : t("flashSale.updatingSubtitle")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {countdownTarget && (
                <FlashSaleCountdown
                  targetDate={countdownTarget}
                  label={countdownLabel}
                />
              )}
              <Link
                to="/flash-sale"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-0)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] transition-colors"
              >
                <span>{t("home.bento.viewAll")}</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Product Grid */}
          {loading && !loadingMore ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : isError && products.length === 0 ? (
            <ErrorState
              compact
              onRetry={() => refetch()}
            />
          ) : products.length > 0 ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {products.map((product, index) => (
                  <Motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 8 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: (index % 6) * 0.04 }}
                    className="min-w-0"
                  >
                    <ProductCard product={product} />
                  </Motion.div>
                ))}
              </div>

              {currentPage < totalPages && (
                <div className="flex justify-center pt-1">
                  <LoadMoreButton
                    page={currentPage}
                    totalPages={totalPages}
                    loadingMore={loadingMore}
                    onLoadMore={handleLoadMore}
                  />
                </div>
              )}
            </div>
          ) : upcomingProducts.length > 0 ? (
            <div className="space-y-4">
              <div className="py-4 px-5 bg-[var(--accent-primary-subtle)] border border-blue-200/60 dark:border-blue-800/50 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 text-[var(--accent-primary)]">
                  <Clock className="size-5 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-bold">
                    {t("flashSale.startingSoonTitle")}
                  </h3>
                </div>
                <p className="text-xs text-[var(--text-secondary)] font-mono">
                  {nextFlashSaleStart
                    ? t("flashSale.startingAt", {
                        time: new Date(nextFlashSaleStart).toLocaleString(
                          i18n.language === "en" ? "en-US" : "vi-VN",
                        ),
                      })
                    : t("flashSale.startingSoonDesc")}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {upcomingProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 bg-[var(--surface-0)] rounded-lg flex flex-col items-center justify-center text-center px-6 border border-dashed border-[var(--border-strong)]">
              <Zap className="size-7 text-[var(--text-muted)] mb-2" aria-hidden="true" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                {t("flashSale.emptyTitle")}
              </h3>
              <p className="text-[var(--text-muted)] text-xs mt-1">
                {t("flashSale.emptyDesc")}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FlashSale;
