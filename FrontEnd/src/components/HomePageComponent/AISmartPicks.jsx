import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Cpu,
  CheckCircle2,
  Sparkles,
  Zap,
  Palette,
  Headphones,
  Gamepad2,
} from "lucide-react";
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
    <section className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200">
      <div className="container-custom">
        <div className="rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-5">
          {/* Header with Clean Technical AI Badge */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                  <Cpu className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>AI VECTOR ENGINE</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold">
                  <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
                  <span>{t("aiSmartPicks.personalizedBadge")}</span>
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight">
                {title || t("home.personalizedTitle")}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {t("aiSmartPicks.subtitle")}
              </p>
            </div>

            {/* Intent Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 max-w-full scrollbar-none">
              {AI_FILTER_CHIPS.map((chip) => {
                const ChipIcon = chip.icon;
                const active = selectedFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setSelectedFilter(chip.id)}
                    className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                      active
                        ? "bg-[var(--text-primary)] text-[var(--surface-0)] border-[var(--text-primary)]"
                        : "bg-[var(--surface-0)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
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
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
            >
              {(filteredProducts.length > 0 ? filteredProducts : products)
                .slice(0, 6)
                .map((product) => {
                  const badgeLabel =
                    typeof product.similarity === "number" &&
                    product.similarity > 0
                      ? t("aiSmartPicks.similarityLabel", {
                          percent: Math.round(product.similarity * 100),
                        })
                      : product.reason || t("aiSmartPicks.recommendedLabel");
                  return (
                    <div key={product.id} className="flex flex-col gap-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-secondary)] truncate">
                        <Cpu className="size-3 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                        <span className="truncate">{badgeLabel}</span>
                      </span>
                      <ProductCard product={product} />
                    </div>
                  );
                })}
            </Motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

export default AISmartPicks;
