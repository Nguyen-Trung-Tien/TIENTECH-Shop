import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Check } from "lucide-react";
import { DualRangeSlider } from "../ui";
import {
  PRICE_SLIDER_MIN,
  PRICE_SLIDER_MAX,
  PRICE_SLIDER_STEP,
  UNIFIED_PRICE_PRESETS,
} from "./filter/productFilterConstants";

const formatShortVnd = (val) => {
  const num = Number(val) || 0;
  if (num <= 0) return "0₫";
  if (num >= 1000000) {
    const m = num / 1000000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}tr`;
  }
  return `${Math.round(num / 1000)}k`;
};

/**
 * Clean Retail Tech Dual-Mode Price Filter:
 * - Quick preset pills (Dưới 5tr, 5–10tr, 10–20tr, 20–30tr, Trên 30tr)
 * - Real Radix DualRangeSlider (drag commits on release to prevent API spam)
 * - Synced Min / Max numeric inputs
 */
const PriceFilterPanel = ({
  filters,
  onFilterChange,
  onApplyRange,
  onClosePopover,
}) => {
  const { t } = useTranslation("catalog");
  const isPriceActive = Boolean(filters.minPrice || filters.maxPrice);

  const [sliderVal, setSliderVal] = useState([
    filters.minPrice ? Math.max(PRICE_SLIDER_MIN, Number(filters.minPrice)) : PRICE_SLIDER_MIN,
    filters.maxPrice ? Math.min(PRICE_SLIDER_MAX, Number(filters.maxPrice)) : PRICE_SLIDER_MAX,
  ]);
  const [minInput, setMinInput] = useState(filters.minPrice || "");
  const [maxInput, setMaxInput] = useState(filters.maxPrice || "");

  useEffect(() => {
    const lo = filters.minPrice ? Math.max(PRICE_SLIDER_MIN, Number(filters.minPrice)) : PRICE_SLIDER_MIN;
    const hi = filters.maxPrice ? Math.min(PRICE_SLIDER_MAX, Number(filters.maxPrice)) : PRICE_SLIDER_MAX;
    setSliderVal([lo, hi]);
    setMinInput(filters.minPrice || "");
    setMaxInput(filters.maxPrice || "");
  }, [filters.minPrice, filters.maxPrice]);

  const commitRange = (minStr, maxStr) => {
    if (typeof onApplyRange === "function") {
      onApplyRange({ minPrice: minStr, maxPrice: maxStr });
    } else if (typeof onFilterChange === "function") {
      onFilterChange("minPrice", minStr);
      onFilterChange("maxPrice", maxStr);
    }
  };

  const handleSliderChange = (nextVal) => {
    setSliderVal(nextVal);
    setMinInput(nextVal[0] > PRICE_SLIDER_MIN ? String(nextVal[0]) : "");
    setMaxInput(nextVal[1] < PRICE_SLIDER_MAX ? String(nextVal[1]) : "");
  };

  const handleSliderCommit = (nextVal) => {
    commitRange(
      nextVal[0] > PRICE_SLIDER_MIN ? String(nextVal[0]) : "",
      nextVal[1] < PRICE_SLIDER_MAX ? String(nextVal[1]) : "",
    );
  };

  const handleSubmitInputs = (e) => {
    e.preventDefault();
    commitRange(minInput.trim(), maxInput.trim());
    onClosePopover?.();
  };

  return (
    <div className="space-y-3.5">
      {/* Quick Presets */}
      <div className="flex flex-wrap gap-1.5">
        {UNIFIED_PRICE_PRESETS.map((preset) => {
          const active =
            String(filters.minPrice || "") === preset.minPrice &&
            String(filters.maxPrice || "") === preset.maxPrice;
          return (
            <button
              key={preset.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                if (active) commitRange("", "");
                else commitRange(preset.minPrice, preset.maxPrice);
                onClosePopover?.();
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? "bg-blue-600 border-blue-600 text-white font-semibold"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Real Dual Range Slider */}
      <div className="pt-1 px-0.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold font-mono tabular-nums text-slate-600 dark:text-slate-300">
          <span>{formatShortVnd(sliderVal[0])}</span>
          <span>
            {sliderVal[1] >= PRICE_SLIDER_MAX
              ? `${formatShortVnd(PRICE_SLIDER_MAX)}+`
              : formatShortVnd(sliderVal[1])}
          </span>
        </div>
        <DualRangeSlider
          min={PRICE_SLIDER_MIN}
          max={PRICE_SLIDER_MAX}
          step={PRICE_SLIDER_STEP}
          value={sliderVal}
          onValueChange={handleSliderChange}
          onValueCommit={handleSliderCommit}
        />
      </div>

      {/* Synced Min / Max Inputs */}
      <form onSubmit={handleSubmitInputs} className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            aria-label={t("priceFilter.minPriceAria")}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder={t("priceFilter.fromPlaceholder")}
            className="w-full h-9 px-2.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-blue-500"
          />
          <span className="text-slate-400 text-xs shrink-0">–</span>
          <input
            type="number"
            min={0}
            aria-label={t("priceFilter.maxPriceAria")}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder={t("priceFilter.toPlaceholder")}
            className="w-full h-9 px-2.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          {isPriceActive ? (
            <button
              type="button"
              onClick={() => {
                commitRange("", "");
                onClosePopover?.();
              }}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              {t("priceFilter.clearPrice")}
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Check className="size-3.5" />
            <span>{t("priceFilter.apply")}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default PriceFilterPanel;
