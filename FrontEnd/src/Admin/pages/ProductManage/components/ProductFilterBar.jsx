import {
  Search as FiSearch,
  Trash2 as FiTrash2,
  RefreshCw as FiRefreshCw,
  Zap as FiZap,
  Tag as FiTag,
  Box as FiBox,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import MultiSelectDropdown from "./MultiSelectDropdown";

const ProductFilterBar = ({
  searchTerm,
  setSearchTerm,
  filterCategories,
  onToggleCategory,
  filterBrands,
  onToggleBrand,
  statusFilter = "all",
  onStatusChange,
  categories,
  brands,
  attributes,
  attrFilters,
  onToggleAttrFilter,
  flashSaleOnly,
  setFlashSaleOnly,
  clearFilters,
  fetchProducts,
  loadingTable,
  getAttrIcon,
}) => {
  const { t } = useTranslation("admin");
  return (
    <div className="adm-panel relative z-20 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-0">
          <FiSearch className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
          <input
            type="text"
            placeholder={t("products.filterSearchPlaceholder")}
            className="h-9 pl-9 pr-3 bg-[var(--adm-surface-2)] border border-[var(--adm-border)] focus:border-[var(--adm-accent)] rounded-md font-medium w-full text-[var(--adm-text-1)] placeholder:text-[var(--adm-text-3)] text-xs outline-none transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={clearFilters}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 h-9 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:text-[var(--adm-rose)] hover:border-[var(--adm-rose)]/30 font-medium text-xs transition-colors cursor-pointer"
          >
            <FiTrash2 className="size-3.5 shrink-0" />
            <span>{t("products.clearFilters")}</span>
          </button>
          <button
            type="button"
            onClick={() => fetchProducts(1)}
            className="size-9 shrink-0 bg-[var(--adm-accent-solid)] hover:bg-[var(--adm-accent-hover)] text-white rounded-md flex items-center justify-center transition-colors cursor-pointer"
            title={t("products.refreshTooltip")}
          >
            <FiRefreshCw className={`size-3.5 ${loadingTable ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <MultiSelectDropdown
          label={t("products.filterCategory")}
          options={categories}
          selected={filterCategories}
          onToggle={onToggleCategory}
          icon={<FiTag className="text-[var(--adm-accent)]" />}
        />

        <MultiSelectDropdown
          label={t("products.filterBrand")}
          options={brands}
          selected={filterBrands}
          onToggle={onToggleBrand}
          icon={<FiBox className="text-[var(--adm-accent)]" />}
        />

        {attributes.slice(0, 3).map((attr) => (
          <MultiSelectDropdown
            key={attr.id}
            label={attr.name}
            options={attr.values || []}
            selected={attrFilters[attr.code] || []}
            onToggle={(val) => onToggleAttrFilter(attr.code, val)}
            icon={getAttrIcon(attr.code)}
          />
        ))}

        {typeof onStatusChange === "function" && (
          <select
            aria-label={t("products.statusFilter")}
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            className="h-9 px-3 bg-[var(--adm-surface-2)] rounded-md border border-[var(--adm-border)] text-xs font-medium text-[var(--adm-text-1)] focus:outline-none focus:border-[var(--adm-accent)] cursor-pointer dark:[color-scheme:dark]"
          >
            <option value="all">{t("products.statusAll")}</option>
            <option value="active">{t("products.statusActive")}</option>
            <option value="inactive">{t("products.statusInactive")}</option>
          </select>
        )}

        <label className="flex items-center gap-2 px-3 h-9 bg-[var(--adm-surface-2)] rounded-md border border-[var(--adm-border)] cursor-pointer hover:border-[var(--adm-amber)]/40 transition-colors shrink-0">
          <input
            type="checkbox"
            checked={flashSaleOnly}
            onChange={(e) => setFlashSaleOnly(e.target.checked)}
            className="size-3.5 text-[var(--adm-amber)] rounded border-[var(--adm-border-strong)]"
          />
          <span className="text-[11px] font-semibold text-[var(--adm-text-2)] flex items-center gap-1">
            <FiZap
              className={`size-3.5 shrink-0 ${
                flashSaleOnly ? "text-[var(--adm-amber)] fill-current" : "text-[var(--adm-text-3)]"
              }`}
            />
            Flash Sale
          </span>
        </label>
      </div>
    </div>
  );
};

export default ProductFilterBar;
