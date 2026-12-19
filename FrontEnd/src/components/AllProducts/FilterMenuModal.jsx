import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Tag,
  Layers,
  Banknote,
  PackageCheck,
  SlidersHorizontal,
  Search,
  Check,
  Zap,
  RotateCcw,
} from "lucide-react";
import { Modal, Button } from "../ui";
import PriceFilterPanel from "./PriceFilterPanel";

const SPEC_KEYS = ["ram", "rom", "os", "screen", "battery", "refresh_rate", "cpu"];

/**
 * 2-Column Filter Menu Modal (CellphoneS / TGDĐ style).
 * Left column: Filter group menu with live selection badges.
 * Right column: Spacious interactive options for the selected group.
 * Staged draft state commits once via sticky footer "Đặt lại" / "Xem kết quả".
 */
const FilterMenuModal = ({
  isOpen,
  onClose,
  filters,
  categories = [],
  brands = [],
  attributes = [],
  onUpdateFilters,
  onClearFilters,
}) => {
  const { t } = useTranslation("catalog");
  const [draft, setDraft] = useState(filters || {});
  const [activeSection, setActiveSection] = useState("category");
  const [catQuery, setCatQuery] = useState("");

  useEffect(() => {
    if (isOpen) {
      setDraft({ ...(filters || {}) });
      setCatQuery("");
    }
  }, [isOpen, filters]);

  const handleDraftUpdate = useCallback((patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const isDraftValueSelected = useCallback(
    (type, item) => {
      const raw = draft[type] ? String(draft[type]) : "";
      if (!raw) return false;
      const tokens = raw.split(",").map((s) => s.trim()).filter(Boolean);
      return (
        tokens.includes(String(item.id)) ||
        (item.slug ? tokens.includes(String(item.slug)) : false)
      );
    },
    [draft],
  );

  const handleDraftToggleMulti = useCallback(
    (type, idStr, slugStr) => {
      setDraft((prev) => {
        const raw = prev[type] ? String(prev[type]) : "";
        const tokens = raw.split(",").map((s) => s.trim()).filter(Boolean);
        const sourceList = type === "category" ? categories : brands;
        const normalized = tokens.map((tok) => {
          if (slugStr && tok === slugStr) return idStr;
          const found = sourceList.find((x) => x.slug === tok);
          return found ? String(found.id) : tok;
        });
        const exists = normalized.includes(idStr);
        const next = exists
          ? normalized.filter((v) => v !== idStr)
          : [...normalized, idStr];
        return { ...prev, [type]: next.join(",") };
      });
    },
    [categories, brands],
  );

  const catCount = draft.category ? String(draft.category).split(",").filter(Boolean).length : 0;
  const brandCount = draft.brand ? String(draft.brand).split(",").filter(Boolean).length : 0;
  const priceCount = draft.minPrice || draft.maxPrice ? 1 : 0;
  const availCount =
    (draft.inStock === "true" ? 1 : 0) +
    (draft.isFlashSale === "true" || draft.flashSaleOnly ? 1 : 0);
  const specCount = useMemo(
    () =>
      SPEC_KEYS.reduce(
        (sum, k) => sum + (draft[k] ? String(draft[k]).split(",").filter(Boolean).length : 0),
        0,
      ),
    [draft],
  );
  const totalDraftCount = catCount + brandCount + priceCount + availCount + specCount;

  const sections = useMemo(() => {
    const list = [
      { id: "category", label: t("products.category"), icon: Tag, count: catCount },
      { id: "brand", label: t("products.brand"), icon: Layers, count: brandCount },
      { id: "price", label: t("products.priceRange"), icon: Banknote, count: priceCount },
      { id: "availability", label: t("products.availability"), icon: PackageCheck, count: availCount },
    ];
    if (attributes.length > 0) {
      list.push({
        id: "specs",
        label: t("products.technicalSpecs"),
        icon: SlidersHorizontal,
        count: specCount,
      });
    }
    return list;
  }, [t, catCount, brandCount, priceCount, availCount, specCount, attributes.length]);

  const filteredCategories = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c?.name?.toLowerCase().includes(q));
  }, [categories, catQuery]);

  const handleReset = () => {
    setDraft({
      q: draft.q || "",
      sort: draft.sort || "newest",
      category: "",
      brand: "",
      minPrice: "",
      maxPrice: "",
      inStock: "",
      isFlashSale: "",
      ram: "",
      rom: "",
      os: "",
      screen: "",
      battery: "",
      refresh_rate: "",
      cpu: "",
    });
  };

  const handleApply = () => {
    if (totalDraftCount === 0 && !draft.q) {
      onClearFilters?.();
    } else {
      onUpdateFilters?.({
        category: draft.category || "",
        brand: draft.brand || "",
        minPrice: draft.minPrice || "",
        maxPrice: draft.maxPrice || "",
        inStock: draft.inStock || "",
        isFlashSale: draft.isFlashSale || "",
        ram: draft.ram || "",
        rom: draft.rom || "",
        os: draft.os || "",
        screen: draft.screen || "",
        battery: draft.battery || "",
        refresh_rate: draft.refresh_rate || "",
        cpu: draft.cpu || "",
      });
    }
    onClose?.();
  };

  const isInStock = draft.inStock === "true";
  const isFlashSale = draft.isFlashSale === "true" || draft.flashSaleOnly;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="3xl"
      title={t("products.filterTitle")}
      subtitle={
        totalDraftCount > 0
          ? t("products.activeCriteria", { count: totalDraftCount })
          : undefined
      }
      footer={
        <div className="flex items-center justify-between gap-3 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="h-10 px-4 rounded-xl font-semibold"
          >
            <RotateCcw className="size-3.5 mr-1.5" aria-hidden="true" />
            {t("products.resetFilters")}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleApply}
            className="h-10 px-6 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700"
          >
            {totalDraftCount > 0
              ? `${t("products.applyFilters")} (${totalDraftCount})`
              : t("products.applyFilters")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col md:flex-row gap-4 md:gap-5 min-h-[340px]">
        {/* Mobile Horizontal Tabs */}
        <div className="md:hidden flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-2 border-b border-slate-100 dark:border-slate-800 shrink-0">
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{sec.label}</span>
                {sec.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active ? "bg-white/25 text-white" : "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                    }`}
                  >
                    {sec.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Desktop Left Menu Column */}
        <nav
          aria-label={t("products.filterTitle")}
          className="hidden md:flex flex-col gap-1 w-52 shrink-0 pr-4 border-r border-slate-100 dark:border-slate-800"
        >
          {sections.map((sec) => {
            const Icon = sec.icon;
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSection(sec.id)}
                className={`flex items-center justify-between gap-2 h-10 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer text-left ${
                  active
                    ? "bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`size-4 shrink-0 ${
                      active ? "text-blue-600 dark:text-blue-400" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{sec.label}</span>
                </span>
                {sec.count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tabular-nums shrink-0">
                    {sec.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Options Panel */}
        <div className="flex-1 min-w-0 overflow-y-auto pr-1 space-y-4">
          {activeSection === "category" && (
            <div className="space-y-3">
              {categories.length > 6 && (
                <div className="relative">
                  <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={catQuery}
                    onChange={(e) => setCatQuery(e.target.value)}
                    placeholder="Tìm danh mục..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-blue-500"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {filteredCategories.map((cat) => {
                  const selected = isDraftValueSelected("category", cat);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleDraftToggleMulti("category", String(cat.id), cat.slug)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer text-left ${
                        selected
                          ? "bg-blue-50 dark:bg-blue-500/15 border-blue-500 text-blue-700 dark:text-blue-300"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400"
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                      {selected && <Check className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === "brand" && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {brands.map((brand) => {
                const selected = isDraftValueSelected("brand", brand);
                const logoSrc = brand.logo || brand.image;
                return (
                  <button
                    key={brand.id}
                    type="button"
                    aria-pressed={selected}
                    aria-label={brand.name}
                    title={brand.name}
                    onClick={() => handleDraftToggleMulti("brand", String(brand.id), brand.slug)}
                    className={`relative h-12 px-4 rounded-xl border flex items-center justify-center text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? "bg-blue-50 dark:bg-blue-500/15 border-blue-500 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/30"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400"
                    }`}
                  >
                    {logoSrc ? (
                      <img
                        src={logoSrc}
                        alt={brand.name}
                        loading="lazy"
                        className="h-5 w-auto max-w-[90px] object-contain dark:brightness-110"
                      />
                    ) : (
                      <span className="truncate">{brand.name}</span>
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
          )}

          {activeSection === "price" && (
            <PriceFilterPanel
              filters={draft}
              onApplyRange={(range) => handleDraftUpdate(range)}
            />
          )}

          {activeSection === "availability" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={isInStock}
                onClick={() => handleDraftUpdate({ inStock: isInStock ? "" : "true" })}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                  isInStock
                    ? "bg-emerald-50 dark:bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-400"
                }`}
              >
                <span className="flex items-center gap-2.5 text-sm font-semibold">
                  <PackageCheck className="size-5 shrink-0" />
                  <span>{t("products.inStockChip")}</span>
                </span>
                {isInStock && <Check className="size-4 shrink-0" />}
              </button>

              <button
                type="button"
                aria-pressed={isFlashSale}
                onClick={() => handleDraftUpdate({ isFlashSale: isFlashSale ? "" : "true" })}
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                  isFlashSale
                    ? "bg-amber-50 dark:bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-400"
                }`}
              >
                <span className="flex items-center gap-2.5 text-sm font-semibold">
                  <Zap className="size-5 shrink-0" />
                  <span>{t("products.flashSaleChip")}</span>
                </span>
                {isFlashSale && <Check className="size-4 shrink-0" />}
              </button>
            </div>
          )}

          {activeSection === "specs" && (
            <div className="space-y-5">
              {attributes.map((attr) => {
                const selectedVals = draft[attr.code]
                  ? String(draft[attr.code]).split(",").filter(Boolean)
                  : [];
                return (
                  <div key={attr.id || attr.code} className="space-y-2">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {attr.name}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(attr.values || []).map((valObj) => {
                        const valStr =
                          typeof valObj === "string"
                            ? valObj
                            : valObj.value || valObj.name;
                        const active = selectedVals.includes(valStr);
                        return (
                          <button
                            key={valStr}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              const next = active
                                ? selectedVals.filter((v) => v !== valStr)
                                : [...selectedVals, valStr];
                              handleDraftUpdate({ [attr.code]: next.join(",") });
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              active
                                ? "bg-blue-600 border-blue-600 text-white font-semibold"
                                : "bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400"
                            }`}
                          >
                            {valStr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default FilterMenuModal;
