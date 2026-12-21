import { useTranslation } from "react-i18next";
import { AlertBanner } from "../../components/ui";
import HeroSection from "../../components/HomePageComponent/HeroSection";
import BrandSection from "../../components/BrandSection/BrandSection";
import FlashSale from "../../components/FlashSale/FlashSale";
import ShopByNeedSection from "../../components/HomePageComponent/ShopByNeedSection";
import ProductSection from "../../components/HomePageComponent/ProductSection";
import EcosystemBentoSection from "../../components/HomePageComponent/EcosystemBentoSection";
import AISmartPicks from "../../components/HomePageComponent/AISmartPicks";
import CategorySection from "../../components/HomePageComponent/CategorySection";
import TechHubEditorialSection from "../../components/HomePageComponent/TechHubEditorialSection";
import RecentlyViewedSection from "../../components/HomePageComponent/RecentlyViewedSection";
import TechTrustBanner from "../../components/HomePageComponent/TechTrustBanner";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";
import {
  useHomeDataQuery,
  usePersonalizedRecsQuery,
} from "../../features/shared/queries/catalogQueries";

const HomePage = () => {
  const { t } = useTranslation(["catalog", "features"]);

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
    ? homeQueryError.message ||
      t("home.loadError", "Không thể tải dữ liệu trang chủ. Vui lòng thử lại.")
    : null;

  return (
    <div className="bg-[var(--surface-0)] transition-colors duration-200 flex-1 overflow-x-clip">
      <div className="min-w-0">
        {homeError && (
          <div className="container-custom pt-4">
            <AlertBanner
              variant="error"
              message={homeError}
              onRetry={fetchHomeData}
            />
          </div>
        )}

        {/* 1. Interactive Flagship Stage + Dock Switcher + Quick Category Rail */}
        <HeroSection homeData={homeData} loading={homeLoading} />

        {/* 2. Minimalist Partner Logo Ribbon */}
        <BrandSection brands={homeData?.brands} parentLoading={homeLoading} />

        {/* 3. Editorial Flash Sale with Isolated Countdown */}
        <FlashSale products={homeData?.flashSale} parentLoading={homeLoading} />

        {/* 4. Curated Shop-by-Need Collections */}
        <ShopByNeedSection />

        {/* 5. Featured Products & Refined Filter Console */}
        <ProductSection
          products={homeData?.products}
          categories={homeData?.categories}
          brands={homeData?.brands}
          parentLoading={homeLoading}
        />

        {/* 6. Asymmetric Ecosystem Bento Showcase */}
        <EcosystemBentoSection />

        {/* 7. Clean Technical AI Recommendations */}
        {personalizedRecs.length > 0 && (
          <AISmartPicks
            products={personalizedRecs}
            title={t("home.personalizedTitle")}
          />
        )}

        {/* 8. Visual Category Strip */}
        <CategorySection
          categories={homeData?.categories}
          parentLoading={homeLoading}
        />

        {/* 9. Tech Hub Editorial Magazine Strip */}
        <TechHubEditorialSection />

        {/* 10. Conditional Recently Viewed Strip */}
        <RecentlyViewedSection />

        {/* 11. Crisp 4-Pillar Tech Assurance Strip */}
        <TechTrustBanner />
      </div>
    </div>
  );
};

export default HomePage;
