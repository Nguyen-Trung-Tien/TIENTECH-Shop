import { Zap as FiZap, ChevronRight as FiChevronRight } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProductCard from "../../../components/ProductCard/ProductCard";

const SmartRecommendations = ({ smartRecs }) => {
  const { t } = useTranslation("catalog");
  if (!smartRecs || smartRecs.length === 0) return null;

  return (
    <section className="mt-8 space-y-4" aria-label={t("smartRecommendations.title")}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary flex items-center justify-center text-white shrink-0">
              <FiZap className="size-4 fill-current" aria-hidden="true" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
              {t("smartRecommendations.title")}
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {t("smartRecommendations.subtitle")}
          </p>
        </div>
        <Link
          to="/products"
          className="text-xs font-black uppercase tracking-wider text-primary dark:text-primary-light hover:underline transition-colors flex items-center gap-1.5 group shrink-0"
        >
          <span>{t("smartRecommendations.exploreAll")}</span>
          <FiChevronRight className="size-4 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {smartRecs.map((rec) => (
          <ProductCard key={rec.id} product={rec} />
        ))}
      </div>
    </section>
  );
};

export default React.memo(SmartRecommendations);
