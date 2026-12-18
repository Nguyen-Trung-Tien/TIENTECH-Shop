import { Search as FiSearch, Trash2 as FiTrash2, RefreshCw as FiRefreshCw, Zap as FiZap, Tag as FiTag, Box as FiBox } from "lucide-react";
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
    <div className="bg-white dark:bg-dark-surface rounded-3xl shadow-lg shadow-slate-200/50 dark:shadow-none border border-slate-200/80 dark:border-dark-border relative z-20">
      <div className="p-3.5 sm:p-6 bg-slate-50/50 dark:bg-dark-bg/50 border-b border-slate-100 dark:border-dark-border space-y-3 sm:space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          {/* Search Input */}
          <div className="relative flex-1">
            <FiSearch className="size-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-dark-text-secondary" />
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm theo Tên, SKU..."
              className="input-modern h-11 pl-11 bg-white dark:bg-dark-bg border-slate-200 dark:border-dark-border focus:ring-primary font-medium w-full text-slate-900 dark:text-dark-text-primary text-xs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={clearFilters}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 h-11 rounded-2xl bg-white dark:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-500 hover:text-rose-500 font-bold text-xs transition-all hover:border-rose-200 cursor-pointer"
            >
              <FiTrash2 className="size-3.5 shrink-0" /> Xóa bộ lọc
            </button>
            <button
              type="button"
              onClick={() => fetchProducts(1)}
              className="size-11 shrink-0 bg-primary text-white rounded-2xl flex items-center justify-center hover:bg-primary-hover transition-all shadow-md shadow-primary/20 dark:shadow-none cursor-pointer"
              title="Làm mới dữ liệu"
            >
              <FiRefreshCw className={`size-4 ${loadingTable ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Filter Dropdowns & Flash Sale Toggle */}
        <div className="flex flex-wrap gap-3 pt-1">
          <MultiSelectDropdown
            label="Danh mục"
            options={categories}
            selected={filterCategories}
            onToggle={onToggleCategory}
            icon={<FiTag className="text-primary dark:text-blue-400" />}
          />

          <MultiSelectDropdown
            label="Thương hiệu"
            options={brands}
            selected={filterBrands}
            onToggle={onToggleBrand}
            icon={<FiBox className="text-primary dark:text-blue-400" />}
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
              className="h-10 px-3.5 bg-white dark:bg-dark-bg rounded-2xl border border-slate-200 dark:border-dark-border text-xs font-bold text-slate-700 dark:text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer"
            >
              <option value="all">{t("products.statusAll")}</option>
              <option value="active">{t("products.statusActive")}</option>
              <option value="inactive">{t("products.statusInactive")}</option>
            </select>
          )}

          <label className="flex items-center gap-2 px-4 h-10 bg-white dark:bg-dark-bg rounded-2xl border border-slate-200 dark:border-dark-border cursor-pointer hover:bg-orange-50 dark:hover:bg-orange-950/20 transition-all group shrink-0">
            <input
              type="checkbox"
              checked={flashSaleOnly}
              onChange={(e) => setFlashSaleOnly(e.target.checked)}
              className="form-checkbox size-4 text-orange-500 rounded border-slate-300 dark:border-dark-border"
            />
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-dark-text-secondary group-hover:text-orange-600 flex items-center gap-1.5">
              <FiZap className={`size-4 shrink-0 ${flashSaleOnly ? "text-orange-500 fill-orange-500" : "text-slate-400"}`} />
              Flash Sale
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};

export default ProductFilterBar;
