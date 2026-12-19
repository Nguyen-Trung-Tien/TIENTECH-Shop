import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Drawer, Button } from "../ui";
import FilterSections from "./filter/FilterSections";

const SPEC_KEYS = ["ram", "rom", "os", "screen", "battery", "refresh_rate", "cpu"];

/**
 * Mobile Filter Slide Drawer with STAGED DRAFT STATE (TGDĐ / Shopee / CellphoneS UX).
 * Users can pick multiple filters without triggering API calls on every tap,
 * then tap "Xem kết quả" once to apply all changes.
 */
const FilterSlideDrawer = ({
  isOpen,
  onClose,
  filters,
  totalItems,
  categories = [],
  brands = [],
  attributes = [],
  onUpdateFilters,
  onClearFilters,
}) => {
  const { t } = useTranslation("catalog");
  const [draft, setDraft] = useState(filters || {});

  useEffect(() => {
    if (isOpen) {
      setDraft({ ...(filters || {}) });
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

  const draftActiveCount = useMemo(() => {
    let count = 0;
    if (draft.category) count += String(draft.category).split(",").filter(Boolean).length;
    if (draft.brand) count += String(draft.brand).split(",").filter(Boolean).length;
    if (draft.minPrice || draft.maxPrice) count += 1;
    if (draft.inStock === "true") count += 1;
    if (draft.isFlashSale === "true" || draft.flashSaleOnly) count += 1;
    SPEC_KEYS.forEach((k) => {
      if (draft[k]) count += String(draft[k]).split(",").filter(Boolean).length;
    });
    return count;
  }, [draft]);

  const handleResetDraft = () => {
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
    if (draftActiveCount === 0 && !draft.q) {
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

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      side="right"
      size="sm"
      title={t("products.filterTitle")}
      subtitle={
        draftActiveCount > 0
          ? t("products.activeCriteria", { count: draftActiveCount })
          : undefined
      }
      footer={
        <div className="flex items-center gap-2.5 w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetDraft}
            className="flex-1 h-10 rounded-xl"
          >
            <RotateCcw className="size-3.5 mr-1.5" aria-hidden="true" />
            {t("products.resetFilters")}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleApply}
            className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700"
          >
            {typeof totalItems === "number" && draftActiveCount === 0
              ? `${t("products.applyFilters")} (${totalItems})`
              : draftActiveCount > 0
                ? `${t("products.applyFilters")} (${draftActiveCount})`
                : t("products.applyFilters")}
          </Button>
        </div>
      }
    >
      <FilterSections
        filters={draft}
        categories={categories}
        brands={brands}
        attributes={attributes}
        onUpdateFilters={handleDraftUpdate}
        onToggleMultiValue={handleDraftToggleMulti}
        isValueSelected={isDraftValueSelected}
      />
    </Drawer>
  );
};

export default FilterSlideDrawer;
