import {
  ArrowRight as FiArrowRight,
  LayoutGrid as FiGrid,
  SlidersHorizontal as FiSliders,
  Zap,
  Cpu,
  ArrowLeftRight,
  ShieldCheck,
  Award,
  BookOpen,
} from "lucide-react";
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
    ? homeQueryError.message || t("home.loadError", "Không thể tải dữ liệu trang chủ. Vui lòng thử lại.")
    : null;

  return (
    <div className="bg-slate-50 dark:bg-dark-bg transition-colors duration-300 flex-1 overflow-x-clip">
      <div className="min-w-0">
        {homeError && (
          <div className="container-custom pt-4">
            <AlertBanner variant="error" message={homeError} onRetry={fetchHomeData} />
          </div>
        )}

        {/* Bento Hero Grid */}
        <HeroSection homeData={homeData} loading={homeLoading} />

        {/* Quick Feature Discovery Hub (Bento) */}
        <section className="container-custom pt-4 pb-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
            {[
              { to: "/flash-sale", label: t("catalog:home.quickHub.flashSaleTitle", "Flash Sale"), sub: t("catalog:home.quickHub.flashSaleSub", "Giảm sốc mỗi ngày"), icon: Zap, tone: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
              { to: "/pc-builder", label: t("catalog:home.quickHub.pcBuilderTitle", "Build PC"), sub: t("catalog:home.quickHub.pcBuilderSub", "Tự chọn cấu hình"), icon: Cpu, tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
              { to: "/trade-in", label: t("catalog:home.quickHub.tradeInTitle", "Thu cũ AI"), sub: t("catalog:home.quickHub.tradeInSub", "Định giá nhanh"), icon: ArrowLeftRight, tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
              { to: "/warranty-lookup", label: t("catalog:home.quickHub.warrantyTitle", "Bảo hành"), sub: t("catalog:home.quickHub.warrantySub", "Tra cứu IMEI"), icon: ShieldCheck, tone: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" },
              { to: "/loyalty", label: t("catalog:home.quickHub.loyaltyTitle", "Loyalty"), sub: t("catalog:home.quickHub.loyaltySub", "Đổi điểm nhận quà"), icon: Award, tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
              { to: "/tech-hub", label: t("catalog:home.quickHub.techHubTitle", "Tech Hub"), sub: t("catalog:home.quickHub.techHubSub", "Tin tức & tư vấn"), icon: BookOpen, tone: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group p-3 sm:p-3.5 rounded-2xl bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border hover:border-primary/50 hover:shadow-sm transition-all flex items-center gap-3 min-w-0"
                >
                  <span className={`size-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-primary transition-colors">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.sub}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Brand Showcase */}
        <BrandSection brands={homeData?.brands} parentLoading={homeLoading} />

        {/* Quick Categories */}
        <CategorySection
          categories={homeData?.categories}
          parentLoading={homeLoading}
        />

        {/* Flash Sale Countdown */}
        <FlashSale products={homeData?.flashSale} parentLoading={homeLoading} />

        {/* Product Filter & Grid */}
        <ProductSection
          products={homeData?.products}
          categories={homeData?.categories}
          brands={homeData?.brands}
          parentLoading={homeLoading}
        />

        {/* AI Smart Recommendations */}
        {personalizedRecs.length > 0 && (
          <AISmartPicks
            products={personalizedRecs}
            title={t("home.personalizedTitle")}
          />
        )}

        {/* Catalog & Tools Gateway */}
        <section className="container-custom py-5">
          <div className="rounded-lg bg-gradient-to-br from-surface-900 via-primary-dark to-surface-950 text-white p-5 sm:p-6 border border-surface-800/80 overflow-hidden relative">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl min-w-0">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight break-words">
                  {t("home.gateway.title")}
                </h2>
                <p className="text-xs sm:text-sm text-surface-300 leading-relaxed">
                  {t("home.gateway.subtitle")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-primary hover:bg-primary-light text-white text-xs font-semibold transition-colors"
                >
                  <FiGrid className="size-3.5" aria-hidden="true" />
                  {t("home.gateway.viewCatalog")}
                  <FiArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-colors"
                >
                  <FiSliders className="size-3.5" aria-hidden="true" />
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
