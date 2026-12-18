import { Cpu as FiCpu, CheckCircle2 as FiCheckCircle } from "lucide-react";
import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Sparkles, Zap, Palette, Headphones, Gamepad2 } from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import ProductCard from "../ProductCard/ProductCard";

const AI_FILTER_CHIPS = [
  { id: "all", labelKey: "aiSmartPicks.chipAll", icon: Sparkles },
  { id: "flagship", labelKey: "aiSmartPicks.chipFlagship", icon: Zap },
  { id: "creative", labelKey: "aiSmartPicks.chipCreative", icon: Palette },
  { id: "sound", labelKey: "aiSmartPicks.chipSound", icon: Headphones },
  { id: "gaming", labelKey: "aiSmartPicks.chipGaming", icon: Gamepad2 },
];

const AISmartPicks = ({ products, title }) => {
  const { t } = useTranslation("catalog");
  const [selectedFilter, setSelectedFilter] = useState("all");

  const filteredProducts = useMemo(() => {
    if (!products || products.length === 0) return [];
    if (selectedFilter === "all") return products;

    return products.filter((p) => {
      const name = (p.name || "").toLowerCase();
      const cat = (p.category?.name || p.categoryName || "").toLowerCase();
      if (selectedFilter === "flagship") {
        return (
          name.includes("pro") ||
          name.includes("ultra") ||
          name.includes("max") ||
          cat.includes("laptop") ||
          cat.includes("phone")
        );
      }
      if (selectedFilter === "creative") {
        return (
          name.includes("macbook") ||
          name.includes("ipad") ||
          name.includes("oled") ||
          name.includes("màn hình")
        );
      }
      if (selectedFilter === "sound") {
        return (
          cat.includes("tai nghe") ||
          cat.includes("âm thanh") ||
          name.includes("buds") ||
          name.includes("airpods")
        );
      }
      if (selectedFilter === "gaming") {
        return (
          name.includes("gaming") ||
          cat.includes("bàn phím") ||
          cat.includes("chuột") ||
          cat.includes("gear")
        );
      }
      return true;
    });
  }, [products, selectedFilter]);

  if (!products || products.length === 0) return null;

  return (
    <section className="py-8 md:py-12 relative overflow-hidden bg-gradient-to-b from-indigo-50/60 via-slate-50/50 to-white dark:from-dark-bg dark:via-indigo-950/20 dark:to-dark-bg border-b border-slate-200/80 dark:border-slate-800/80 transition-colors duration-300">
      {/* Background Neural Glows */}
      <div className="absolute top-1/4 -right-20 w-[450px] h-[300px] bg-indigo-500/10 dark:bg-indigo-600/15 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute -bottom-10 left-10 w-[350px] h-[250px] bg-cyan-500/10 dark:bg-cyan-500/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="container-custom relative z-10">
        {/* Header with AI Badge */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-5">
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              <span>{title || t("home.personalizedTitle")}</span>
              <span className="hidden sm:inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                <FiCheckCircle className="size-3.5 mr-1 shrink-0" /> {t("aiSmartPicks.personalizedBadge")}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1">
              {t("aiSmartPicks.subtitle")}
            </p>
          </div>

          {/* AI Interactive Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full scrollbar-none">
            {AI_FILTER_CHIPS.map((chip) => {
              const ChipIcon = chip.icon;
              return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setSelectedFilter(chip.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  selectedFilter === chip.id
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 scale-102"
                    : "bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500"
                }`}
              >
                <ChipIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{t(chip.labelKey)}</span>
              </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        <AnimatePresence mode="wait">
          <Motion.div
            key={selectedFilter}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5"
          >
            {(filteredProducts.length > 0 ? filteredProducts : products)
              .slice(0, 6)
              .map((product) => {
                const badgeLabel =
                  typeof product.similarity === "number" && product.similarity > 0
                    ? t("aiSmartPicks.similarityLabel", { percent: Math.round(product.similarity * 100) })
                    : product.reason || t("aiSmartPicks.recommendedLabel");
                return (
                  <div key={product.id} className="relative group min-w-0">
                    {/* Real recommendation signal badge */}
                    <div className="absolute -top-2.5 left-3 z-10 pointer-events-none max-w-[calc(100%-1.5rem)]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600 text-[10px] font-black text-white font-mono shadow-xs uppercase tracking-wider truncate max-w-full">
                        <FiCpu className="size-3 shrink-0" /> {badgeLabel}
                      </span>
                    </div>
                    <ProductCard product={product} />
                  </div>
                );
              })}
          </Motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};

export default AISmartPicks;
