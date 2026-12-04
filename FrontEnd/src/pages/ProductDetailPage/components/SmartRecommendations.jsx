import { Zap as FiZap, ChevronRight as FiChevronRight } from "lucide-react";
import React from "react";
import { Link } from "react-router-dom";
import ProductCard from "../../../components/ProductCard/ProductCard";

const SmartRecommendations = ({ smartRecs }) => {
  if (!smartRecs || smartRecs.length === 0) return null;

  return (
    <section className="mt-14 space-y-6" aria-label="Sản phẩm liên quan">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-dark-border pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-2xl bg-gradient-to-tr from-primary to-indigo-600 flex items-center justify-center text-white shadow-md shadow-primary/20 shrink-0">
              <FiZap className="size-4.5 fill-current" />
            </div>
            <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
              Sản Phẩm Liên Quan &amp; Gợi Ý Setup AI
            </h2>
          </div>
          <p className="text-xs font-semibold text-slate-500 dark:text-dark-text-secondary">
            Sản phẩm đồng bộ và gợi ý phù hợp cho nhu cầu công nghệ của bạn
          </p>
        </div>
        <Link
          to="/products"
          className="text-xs font-black uppercase tracking-wider text-primary dark:text-primary-light hover:underline transition-colors flex items-center gap-1.5 group shrink-0"
        >
          <span>Khám phá tất cả</span>
          <FiChevronRight className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {smartRecs.map((rec) => (
          <ProductCard key={rec.id} product={rec} />
        ))}
      </div>
    </section>
  );
};

export default React.memo(SmartRecommendations);
