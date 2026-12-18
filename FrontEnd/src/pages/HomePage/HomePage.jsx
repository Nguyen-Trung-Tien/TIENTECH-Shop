import { ArrowRight as FiArrowRight, LayoutGrid as FiGrid, SlidersHorizontal as FiSliders } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertBanner } from "../../components/ui";
import HeroSection from "../../components/HomePageComponent/HeroSection";
import CategorySection from "../../components/HomePageComponent/CategorySection";
import ProductSection from "../../components/HomePageComponent/ProductSection";
import TechTrustBanner from "../../components/HomePageComponent/TechTrustBanner";
import FlashSale from "../../components/FlashSale/FlashSale";
import BrandSection from "../../components/BrandSection/BrandSection";
import AISmartPicks from "../../components/HomePageComponent/AISmartPicks";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";
import {
  useHomeDataQuery,
  usePersonalizedRecsQuery,
} from "../../features/shared/queries/catalogQueries";

const HomePage = () => {
  const { t } = useTranslation("catalog");

  useDocumentMeta({
    title: t("home.metaTitle"),
    description: t("home.metaDescription"),
    canonicalPath: "/",
  });

  const {
    data: homeData,
    isLoading: homeLoading,
    error: homeQueryError,
    refetch: fetchHomeData,
  } = useHomeDataQuery();
  const { data: personalizedRecs = [] } = usePersonalizedRecsQuery(6);

  const homeError = homeQueryError
    ? homeQueryError.message || t("home.loadError", "Không thể tải dữ liệu trang chủ. Vui lòng thử lại.")
    : null;

  return (
    <div className="bg-slate-50 dark:bg-dark-bg transition-colors duration-300 flex-1 overflow-x-clip">
      {/* Bento Hero Grid */}
      <HeroSection homeData={homeData} loading={homeLoading} />

      <div className="min-w-0">
        {homeError && (
          <div className="container-custom pt-4">
            <AlertBanner variant="error" message={homeError} onRetry={fetchHomeData} />
          </div>
        )}

        {/* Quick Categories */}
        <CategorySection
          categories={homeData?.categories}
          parentLoading={homeLoading}
        />

        {/* Featured & Newest Products Grid */}
        <ProductSection
          products={homeData?.products}
          categories={homeData?.categories}
          parentLoading={homeLoading}
        />

        {/* Flash Sale Countdown */}
        <FlashSale products={homeData?.flashSale} parentLoading={homeLoading} />

        {/* Brand Showcase */}
        <BrandSection brands={homeData?.brands} parentLoading={homeLoading} />

        {/* AI Smart Recommendations */}
        {personalizedRecs.length > 0 && (
          <AISmartPicks
            products={personalizedRecs}
            title={t("home.personalizedTitle")}
          />
        )}

        {/* Catalog & Tools Gateway */}
        <section className="container-custom py-8">
          <div className="rounded-3xl bg-gradient-to-br from-surface-900 via-primary-dark to-surface-950 text-white p-6 sm:p-10 shadow-xl border border-surface-800/80 overflow-hidden relative">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl min-w-0">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight break-words">
                  {t("home.gateway.title")}
                </h2>
                <p className="text-sm text-surface-300 leading-relaxed">
                  {t("home.gateway.subtitle")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-primary-light text-white text-sm font-bold shadow-lg shadow-primary/30 transition-all"
                >
                  <FiGrid className="w-4 h-4" aria-hidden="true" />
                  {t("home.gateway.viewCatalog")}
                  <FiArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/15 backdrop-blur-sm transition-all"
                >
                  <FiSliders className="w-4 h-4" aria-hidden="true" />
                  {t("home.gateway.compareSpecs")}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Tech Trust & Assurance Guarantee Pillars */}
        <TechTrustBanner />
      </div>
    </div>
  );
};

export default HomePage;
