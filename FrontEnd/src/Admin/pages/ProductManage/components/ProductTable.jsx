import {
  Pencil as FiEdit2,
  Trash2 as FiTrash2,
  Cpu as FiCpu,
  Tag as FiTag,
  Zap as FiZap,
  Layers as FiLayers,
  Package,
} from "lucide-react";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import DataTable from "../../../../components/shared/DataTable";

const ProductTable = ({
  products = [],
  loadingTable,
  isError = false,
  onRetry,
  page = 1,
  totalPages = 1,
  onPageChange,
  handleShowModal,
  setConfirmModal,
}) => {
  const { t, i18n } = useTranslation(["admin", "common"]);

  const columns = useMemo(
    () => [
      {
        key: "product",
        header: t("admin:products.entity"),
        render: (p) => (
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-12 rounded-2xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg p-1.5 shadow-xs overflow-hidden shrink-0">
              {p.image ? (
                <img
                  src={p.image}
                  alt={p.name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-600">
                  <Package className="size-5" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-slate-900 dark:text-white truncate max-w-[190px] sm:max-w-[240px]">
                {p.name}
              </p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[10px] font-mono text-slate-400 dark:text-dark-text-secondary">
                  SKU: {p.sku || "-"}
                </span>
                {p.embedding && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-[8px] font-black uppercase tracking-tighter inline-flex items-center gap-0.5">
                    <FiCpu className="size-2.5" /> AI READY
                  </span>
                )}
              </div>
            </div>
          </div>
        ),
      },
      {
        key: "categoryBrand",
        header: t("admin:products.category"),
        render: (p) => (
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-dark-text-secondary truncate">
              <FiTag className="size-3 text-indigo-400 shrink-0" />
              <span className="truncate">{p.brand?.name || "-"}</span>
            </div>
            <div className="px-2 py-0.5 bg-slate-100 dark:bg-dark-bg text-[9px] font-black uppercase text-slate-500 dark:text-dark-text-secondary rounded w-fit">
              {p.category?.name || "-"}
            </div>
          </div>
        ),
      },
      {
        key: "price",
        header: t("admin:products.basePrice"),
        headerClassName: "text-right",
        className: "text-right",
        render: (p) => (
          <div className="text-right">
            <p className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
              {new Intl.NumberFormat(i18n.language === "en" ? "en-US" : "vi-VN", {
                style: "currency",
                currency: "VND",
                maximumFractionDigits: 0,
              }).format(Number(p.basePrice || p.price || 0))}
            </p>
            <div className="flex items-center justify-end gap-1.5 mt-1">
              {p.discount > 0 && (
                <span className="px-1.5 py-0.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-[9px] font-black rounded">
                  -{p.discount}%
                </span>
              )}
              {p.isFlashSale && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-[9px] font-black rounded uppercase">
                  <FiZap className="size-2.5" /> FS
                </span>
              )}
            </div>
          </div>
        ),
      },
      {
        key: "stock",
        header: t("admin:products.stock"),
        headerClassName: "text-center",
        className: "text-center",
        render: (p) => {
          const stockVal = p.totalStock ?? p.stock ?? 0;
          return (
            <div className="flex flex-col items-center gap-1">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-xl border text-xs font-black ${
                  stockVal <= 5
                    ? "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/40 text-rose-600 dark:text-rose-400"
                    : "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {stockVal}
              </span>
              <span className="text-[9px] font-bold uppercase text-slate-400">
                {p.sold || 0}
              </span>
            </div>
          );
        },
      },
      {
        key: "status",
        header: t("admin:products.statusFilter"),
        headerClassName: "text-center",
        className: "text-center",
        render: (p) => (
          <div className="flex flex-col items-center gap-1">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                p.isActive
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40"
                  : "bg-slate-100 dark:bg-dark-bg text-slate-500 dark:text-slate-400 border-slate-200 dark:border-dark-border"
              }`}
            >
              {p.isActive ? t("admin:products.statusActive") : t("admin:products.statusInactive")}
            </span>
            {p.hasVariants && (
              <span className="text-[9px] font-black text-indigo-500 uppercase inline-flex items-center gap-0.5">
                <FiLayers className="size-2.5" /> SKU
              </span>
            )}
          </div>
        ),
      },
    ],
    [i18n.language, t],
  );

  return (
    <DataTable
      columns={columns}
      data={products}
      isLoading={loadingTable}
      isError={isError}
      onRetry={onRetry}
      page={page}
      totalPages={totalPages}
      onPageChange={onPageChange}
      ariaLabel={t("admin:products.title")}
      renderActions={(p) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleShowModal(p)}
            className="size-10 sm:size-9 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-primary/10 hover:text-primary transition-all flex items-center justify-center cursor-pointer active:scale-95"
            title={t("admin:products.editProduct")}
            aria-label={t("admin:products.editProduct")}
          >
            <FiEdit2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmModal({
                show: true,
                productId: p.id,
                name: p.name,
              })
            }
            className="size-10 sm:size-9 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-500 transition-all flex items-center justify-center cursor-pointer active:scale-95"
            title={t("admin:products.deleteConfirmTitle")}
            aria-label={t("admin:products.deleteConfirmTitle")}
          >
            <FiTrash2 className="size-4" />
          </button>
        </div>
      )}
    />
  );
};

export default ProductTable;
