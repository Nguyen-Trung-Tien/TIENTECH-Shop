import React from "react";
import { Check } from "lucide-react";

/**
 * Horizontal scrollable Brand Logo Pill Strip (CellphoneS / TGDĐ style).
 * When a brand logo image exists, renders ONLY the centered logo (no duplicate wordmark text).
 */
const BrandPillStrip = ({
  brands = [],
  isValueSelected,
  onToggleBrand,
}) => {
  if (!Array.isArray(brands) || brands.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Brands"
      className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-1 px-1"
    >
      {brands.map((brand) => {
        const selected = isValueSelected("brand", brand);
        const logoSrc = brand.logo || brand.image;
        return (
          <button
            key={brand.id}
            type="button"
            aria-pressed={selected}
            aria-label={brand.name}
            title={brand.name}
            onClick={() => onToggleBrand("brand", String(brand.id), brand.slug)}
            className={`relative inline-flex items-center justify-center h-10 min-w-[84px] px-4 rounded-xl border text-xs font-semibold transition-all shrink-0 cursor-pointer whitespace-nowrap ${
              selected
                ? "bg-blue-50 dark:bg-blue-500/15 border-blue-500 text-blue-700 dark:text-blue-300 shadow-xs ring-1 ring-blue-500/30"
                : "bg-white dark:bg-[#111c33] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400"
            }`}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={brand.name}
                loading="lazy"
                className="h-5 w-auto max-w-[78px] object-contain shrink-0 dark:brightness-110"
              />
            ) : (
              <span>{brand.name}</span>
            )}
            {selected && (
              <span
                aria-hidden="true"
                className="absolute -top-1.5 -right-1.5 size-4 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs"
              >
                <Check className="size-2.5" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default BrandPillStrip;
