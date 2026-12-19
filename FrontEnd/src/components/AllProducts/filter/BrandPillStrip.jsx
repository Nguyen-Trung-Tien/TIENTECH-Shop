import React from "react";
import { Check } from "lucide-react";

/**
 * Horizontal scrollable Brand Logo Pill Strip (CellphoneS / The Gioi Di Dong style).
 * Zero horizontal overflow on 360px mobile.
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
            onClick={() => onToggleBrand("brand", String(brand.id), brand.slug)}
            className={`group inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border text-xs font-semibold transition-all shrink-0 cursor-pointer whitespace-nowrap ${
              selected
                ? "bg-blue-50 dark:bg-blue-500/15 border-blue-500 text-blue-700 dark:text-blue-300 shadow-xs"
                : "bg-white dark:bg-[#111c33] border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400"
            }`}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt=""
                loading="lazy"
                className="h-4 w-auto max-w-[48px] object-contain shrink-0 dark:brightness-110"
              />
            ) : null}
            <span>{brand.name}</span>
            {selected && <Check className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />}
          </button>
        );
      })}
    </div>
  );
};

export default BrandPillStrip;
