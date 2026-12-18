import { Zap as FiZap, Clock as FiClock } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { getFlashSaleProductsApi } from "../../api/productApi";
import ProductCard from "../../components/ProductCard/ProductCard";
import { ProductCardSkeleton as SkeletonCard } from "../Loading";
import LoadMoreButton from "../LoadMoreButton/LoadMoreButton";
import { Flame } from "lucide-react";

const FlashSale = ({ products: propProducts, parentLoading = false }) => {
  const { t, i18n } = useTranslation("catalog");
  const [timeLeft, setTimeLeft] = useState(0);
  const [products, setProducts] = useState(propProducts || []);
  const [upcomingProducts, setUpcomingProducts] = useState([]);
  const [nextFlashSaleStart, setNextFlashSaleStart] = useState(null);
  const [isUpcoming, setIsUpcoming] = useState(false);
  const [loading, setLoading] = useState(parentLoading || !propProducts);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Countdown
  useEffect(() => {
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTimeParts = (t) => {
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = t % 60;
    return {
      h: String(h).padStart(2, "0"),
      m: String(m).padStart(2, "0"),
      s: String(s).padStart(2, "0"),
    };
  };

  const { h, m, s } = formatTimeParts(timeLeft);

  const fetchFlashSale = async (page = 1, append = false) => {
    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const res = await getFlashSaleProductsApi(page, 12);
      if (res?.errCode === 0) {
        const hasActive = res.products?.length > 0;
        setProducts((prev) =>
          append ? [...prev, ...res.products] : res.products,
        );
        setUpcomingProducts(res.upcomingProducts || []);
        setNextFlashSaleStart(res.nextFlashSaleStart || null);
        setIsUpcoming(!hasActive && Boolean(res.nextFlashSaleStart));

        if (hasActive) {
          const firstProduct = res.products[0];
          const diffSec = Math.max(
            0,
            Math.floor(
              (new Date(firstProduct.flashSaleEnd) - new Date()) / 1000,
            ),
          );
          setTimeLeft(diffSec);
          setIsUpcoming(false);
        } else if (res.nextFlashSaleStart) {
          const diffSec = Math.max(
            0,
            Math.floor((new Date(res.nextFlashSaleStart) - new Date()) / 1000),
          );
          setTimeLeft(diffSec);
          setIsUpcoming(true);
        } else {
          setTimeLeft(0);
          setIsUpcoming(false);
        }

        setCurrentPage(res.currentPage);
        setTotalPages(res.totalPages);
      } else {
        if (!append) {
          setProducts([]);
          setUpcomingProducts([]);
          setNextFlashSaleStart(null);
          setIsUpcoming(false);
          setTimeLeft(0);
        }
      }
    } catch (error) {
      console.error("Lỗi tải Flash Sale:", error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (parentLoading) {
      setLoading(true);
      return;
    }
    if (Array.isArray(propProducts)) {
      setProducts(propProducts);
      setLoading(false);
      if (propProducts[0]?.flashSaleEnd) {
        const diffSec = Math.max(
          0,
          Math.floor((new Date(propProducts[0].flashSaleEnd) - new Date()) / 1000),
        );
        setTimeLeft(diffSec);
      }
    } else {
      fetchFlashSale(1);
    }
  }, [propProducts, parentLoading]);

  const handleLoadMore = () => {
    if (currentPage < totalPages) {
      fetchFlashSale(currentPage + 1, true);
    }
  };

  return (
    <section
      id="flash-sale-section"
      className="py-8 md:py-12 bg-gradient-to-b from-red-50/60 via-white to-slate-50/50 dark:from-red-950/20 dark:via-dark-bg dark:to-dark-bg border-y border-red-200/60 dark:border-red-900/30 transition-colors duration-300 relative overflow-hidden"
    >
      {/* Ambient Red/Orange cyber glow */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[200px] bg-red-600/10 blur-[130px] rounded-full pointer-events-none"></div>

      <div className="container-custom relative z-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6 bg-white/90 dark:bg-slate-900/80 p-5 md:p-6 rounded-3xl border border-red-500/20 dark:border-red-500/30 shadow-lg shadow-red-500/5 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <div className="size-13 bg-gradient-to-tr from-red-600 via-rose-600 to-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-red-600/30 shrink-0">
              <FiZap className="size-6 fill-current animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  CYBER FLASH SALE
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-red-600 to-amber-600 text-white font-black text-[10px] uppercase font-mono tracking-wider shadow-xs">
                  <span>{t("flashSale.badge")}</span>
                  <Flame className="size-3 fill-current" aria-hidden="true" />
                </span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold mt-1">
                {products.length > 0
                  ? t("flashSale.activeSubtitle")
                  : isUpcoming
                    ? t("flashSale.upcomingSubtitle")
                    : t("flashSale.updatingSubtitle")}
              </p>
            </div>
          </div>

          {(products.length > 0 || isUpcoming) && (
            <div className="flex items-center gap-3.5 bg-white dark:bg-slate-950 p-3 px-5 rounded-2xl shadow-sm dark:shadow-xl border border-red-200 dark:border-red-500/30 shadow-red-500/5 dark:shadow-red-950/20 transition-colors">
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider hidden sm:block font-mono">
                {products.length > 0
                  ? t("flashSale.endsIn")
                  : isUpcoming
                    ? t("flashSale.startsIn")
                    : ""}
              </span>
              <div className="flex items-center gap-2 font-mono">
                {[
                  { val: h, label: t("flashSale.hours") },
                  { val: m, label: t("flashSale.minutes") },
                  { val: s, label: t("flashSale.seconds") },
                ].map((item, idx) => (
                  <React.Fragment key={item.label}>
                    <div className="flex flex-col items-center">
                      <div className="min-w-[40px] h-10 px-2.5 bg-gradient-to-b from-red-600 via-rose-600 to-red-700 rounded-xl flex items-center justify-center text-white font-black text-base shadow-[0_0_12px_rgba(220,38,38,0.4)] border border-red-400/40">
                        {item.val}
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                        {item.label}
                      </span>
                    </div>
                    {idx < 2 && (
                      <span className="text-xl font-black text-red-500 self-start mt-1.5 animate-pulse">
                        :
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Product Grid */}
        {loading && !loadingMore ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
              {products.map((product, index) => (
                <Motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: (index % 6) * 0.05 }}
                >
                  <ProductCard product={product} />
                </Motion.div>
              ))}
            </div>

            {currentPage < totalPages && (
              <div className="flex justify-center pt-2">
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
          <div className="space-y-6">
            <div className="py-6 px-6 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 rounded-2xl text-center">
              <FiClock className="mx-auto size-6 text-blue-600 mb-2" />
              <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-400">
                {t("flashSale.startingSoonTitle")}
              </h3>
              <p className="text-sm text-blue-600/70 dark:text-blue-400/70">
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
          <div className="py-12 bg-slate-50 dark:bg-gray-900/50 rounded-3xl flex flex-col items-center justify-center text-center px-6 border-2 border-dashed border-slate-200 dark:border-gray-800">
            <FiZap className="size-8 text-slate-300 dark:text-gray-700 mb-3" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t("flashSale.emptyTitle")}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs uppercase tracking-widest font-bold">
              {t("flashSale.emptyDesc")}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default FlashSale;
