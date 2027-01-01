import { Box as FiBox, Plus as FiPlus, Cpu as FiCpu, Layers as FiLayers, Zap as FiZap, Monitor as FiMonitor, Battery as FiBattery, Settings as FiSettings, Tag as FiTag } from "lucide-react";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteProductApi, getOneProductApi } from "../../../api/productApi";
import { usePaginatedFilters } from "../../../features/shared/hooks/usePaginatedFilters";
import { useModalState } from "../../../features/shared/hooks/useModalState";
import { useFilteredProductsQuery } from "../../../features/shared/queries/productQueries";
import {
  catalogQueryKeys,
  useBrandsQuery,
  useCategoriesQuery,
  useAttributesQuery,
} from "../../../features/shared/queries/catalogQueries";
import {
  syncEmbeddings,
  getVectorStatusApi,
  reloadVectorIndexApi,
} from "../../../api/adminApi";
import { getSocket } from "../../../utils/socket";

import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "../../../components/shared";
import { useUnsavedChangesGuard } from "../../../hooks/useUnsavedChangesGuard";

import { useProductForm } from "./hooks/useProductForm";
import ProductFilterBar from "./components/ProductFilterBar";
import ProductTable from "./components/ProductTable";
import ProductFormModal from "./components/ProductFormModal";
import AdminPageShell from "../../components/AdminPageShell";

const INITIAL_PRODUCT_FILTERS = {
  categories: [],
  brands: [],
  status: "all",
  flashSaleOnly: false,
  attrs: { ram: [], rom: [], os: [], refresh_rate: [] },
};

const ProductManage = () => {
  const { t } = useTranslation(["admin", "common"]);
  const { id: editId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const limit = 10;

  const {
    filters,
    page,
    setPage,
    searchInput: searchTerm,
    setSearchInput: setSearchTerm,
    debouncedSearch,
    setFilter,
    setFilters,
    resetFilters: clearFilters,
  } = usePaginatedFilters({ initialFilters: INITIAL_PRODUCT_FILTERS, debounceMs: 350 });

  const filterCategories = filters.categories;
  const filterBrands = filters.brands;
  const flashSaleOnly = filters.flashSaleOnly;
  const attrFilters = filters.attrs;
  const setFlashSaleOnly = useCallback((val) => setFilter("flashSaleOnly", val), [setFilter]);

  const modal = useModalState();
  const showModal = modal.isOpen("form");
  const editProduct = modal.isOpen("form") ? modal.payload : null;
  const confirmModal = modal.isOpen("delete")
    ? { show: true, ...modal.payload }
    : { show: false, productId: null, name: "" };
  const setConfirmModal = useCallback(
    (next) => {
      if (next?.show) modal.open("delete", { productId: next.productId, name: next.name });
      else modal.close();
    },
    [modal]
  );

  const [isSyncingAI, setIsSyncingAI] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: categories = [] } = useCategoriesQuery();
  const { data: brands = [] } = useBrandsQuery();
  const { data: attributes = [] } = useAttributesQuery();

  const productFilterParams = useMemo(
    () => ({
      page,
      limit,
      search: debouncedSearch,
      categoryId: filterCategories.join(","),
      brandId: filterBrands.join(","),
      status: filters.status !== "all" ? filters.status : undefined,
      isFlashSale: flashSaleOnly,
      isAdmin: true,
      ...Object.fromEntries(Object.entries(attrFilters).map(([k, v]) => [k, v.join(",")])),
    }),
    [page, limit, debouncedSearch, filterCategories, filterBrands, filters.status, flashSaleOnly, attrFilters]
  );

  const { data: productsRes, isLoading, isFetching, isError, refetch } = useFilteredProductsQuery(productFilterParams);
  const products = productsRes?.data || productsRes?.products || [];
  const totalPages = productsRes?.pagination?.totalPages || 1;
  const loadingTable = isLoading;

  const fetchProducts = useCallback(
    (targetPage) => {
      if (typeof targetPage === "number" && targetPage !== page) {
        setPage(targetPage);
      } else {
        queryClient.invalidateQueries({ queryKey: ["product", "filter"] });
        refetch();
      }
    },
    [page, setPage, queryClient, refetch]
  );

  const formHook = useProductForm({
    editProduct,
    editId,
    onSuccess: () => {
      if (!editProduct) clearFilters();
      queryClient.invalidateQueries({ queryKey: catalogQueryKeys.attributes });
      queryClient.invalidateQueries({ queryKey: ["admin-attributes"] });
      fetchProducts(editProduct ? page : 1);
    },
    onClose: () => handleCloseModal(),
  });

  const { initFormWithProduct, resetForm, isDirty } = formHook;
  useUnsavedChangesGuard(showModal && Boolean(isDirty));

  const handleShowModal = useCallback(
    async (product = null) => {
      queryClient.invalidateQueries({ queryKey: catalogQueryKeys.attributes });
      let resolved = null;
      if (product?.id) {
        try {
          const res = await getOneProductApi(product.id);
          const fetchedProduct = res?.errCode === 0 ? (res.product || res.data) : null;
          resolved = fetchedProduct || product;
        } catch {
          resolved = product;
        }
      }
      initFormWithProduct(resolved);
      modal.open("form", resolved);
    },
    [initFormWithProduct, modal, queryClient]
  );

  const handleCloseModal = useCallback(() => {
    modal.close();
    resetForm?.();
    if (editId) navigate("/admin/products");
  }, [modal, resetForm, editId, navigate]);

  const { data: editProductData } = useQuery({
    queryKey: ["admin", "product-edit", editId],
    enabled: Boolean(editId),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await getOneProductApi(editId);
      return res?.errCode === 0 ? (res.product || res.data) : null;
    },
  });

  useEffect(() => {
    if (editId && editProductData) {
      handleShowModal(editProductData);
    }
  }, [editId, editProductData, handleShowModal]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "create" && !editId) {
      handleShowModal(null);
      params.delete("action");
      const nextQuery = params.toString();
      navigate(nextQuery ? `/admin/products?${nextQuery}` : "/admin/products", { replace: true });
    }
  }, [editId, handleShowModal, navigate]);

  const onToggleCategory = useCallback(
    (val) =>
      setFilters((prev) => ({
        ...prev,
        categories: prev.categories.includes(val)
          ? prev.categories.filter((i) => i !== val)
          : [...prev.categories, val],
      })),
    [setFilters]
  );

  const onToggleBrand = useCallback(
    (val) =>
      setFilters((prev) => ({
        ...prev,
        brands: prev.brands.includes(val)
          ? prev.brands.filter((i) => i !== val)
          : [...prev.brands, val],
      })),
    [setFilters]
  );

  const onToggleAttrFilter = useCallback(
    (code, value) =>
      setFilters((prev) => {
        const current = prev.attrs[code] || [];
        return {
          ...prev,
          attrs: {
            ...prev.attrs,
            [code]: current.includes(value)
              ? current.filter((v) => v !== value)
              : [...current, value],
          },
        };
      }),
    [setFilters]
  );

  // Delete product action
  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      const res = await deleteProductApi(confirmModal.productId);
      if (res?.errCode === 0) {
        showSuccessToast(t("admin:products.deleteSuccess"));
        fetchProducts(page);
      } else {
        showErrorToast(res?.errMessage, t("admin:products.deleteError"));
      }
    } catch (err) {
      console.error(err);
      showErrorToast(err, t("admin:products.deleteNetworkError"));
    } finally {
      setIsDeleting(false);
      setConfirmModal({ show: false, productId: null, name: "" });
    }
  };

  const { data: vectorStatus = null, refetch: refetchVectorStatus } = useQuery({
    queryKey: ["admin", "vector-status"],
    queryFn: async () => {
      try {
        const res = await getVectorStatusApi();
        return res?.errCode === 0 && res.data ? res.data : null;
      } catch {
        // Non-blocking vector status poll
        return null;
      }
    },
    staleTime: 30 * 1000,
    retry: false,
  });

  useEffect(() => {
    if (vectorStatus?.job?.running) {
      setSyncProgress(vectorStatus.job);
      setIsSyncingAI(true);
    }
  }, [vectorStatus]);

  useEffect(() => {
    const sock = getSocket();
    const handleProgress = (payload) => {
      if (!payload) return;
      setSyncProgress(payload);
      setIsSyncingAI(Boolean(payload.running));
      if (!payload.running && payload.finishedAt) {
        refetchVectorStatus();
      }
    };
    sock.on("vector_sync_progress", handleProgress);
    return () => {
      sock.off("vector_sync_progress", handleProgress);
    };
  }, [refetchVectorStatus]);

  // Sync AI Vector Embeddings
  const handleSyncAI = async (mode = "missing") => {
    setIsSyncingAI(true);
    try {
      const res = await syncEmbeddings(mode);
      if (res?.errCode === 0) {
        showSuccessToast(
          res.message,
          t("admin:products.syncSuccess"),
        );
        fetchProducts(page);
        refetchVectorStatus();
      } else {
        showErrorToast(res?.errMessage, t("admin:products.syncError"));
      }
    } catch (error) {
      console.error("Sync AI error:", error);
      showErrorToast(error, t("admin:products.syncException"));
    } finally {
      setIsSyncingAI(false);
    }
  };

  const handleReloadVector = async () => {
    try {
      const res = await reloadVectorIndexApi();
      if (res?.errCode === 0) {
        showSuccessToast(res.errMessage || t("admin:products.reloadSuccess"));
        refetchVectorStatus();
      } else {
        showErrorToast(res?.errMessage || t("admin:products.reloadError"));
      }
    } catch (error) {
      showErrorToast(error, t("admin:products.reloadException"));
    }
  };

  const getAttrIcon = (code) => {
    switch (code) {
      case "cpu":
        return <FiCpu className="size-4" />;
      case "ram":
        return <FiLayers className="size-4" />;
      case "rom":
        return <FiBox className="size-4" />;
      case "os":
        return <FiSettings className="size-4" />;
      case "screen":
        return <FiMonitor className="size-4" />;
      case "refresh_rate":
        return <FiZap className="size-4" />;
      case "battery":
        return <FiBattery className="size-4" />;
      default:
        return <FiTag className="size-4" />;
    }
  };

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg bg-primary text-white flex items-center justify-center shadow-xs shrink-0">
            <FiBox className="size-4.5" />
          </span>
          <span>{t("admin:products.pageTitle")}</span>
        </span>
      }
      subtitle={t("admin:products.pageSubtitle")}
      actions={
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleSyncAI("missing")}
            disabled={isSyncingAI}
            className="flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-white dark:bg-dark-surface hover:bg-slate-50 dark:hover:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:text-primary font-black uppercase tracking-wider text-[11px] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
          >
            <FiCpu className={`size-4 shrink-0 ${isSyncingAI ? "animate-spin text-primary" : ""}`} />
            <span>{isSyncingAI ? t("admin:products.syncing") : t("admin:products.syncMissing")}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSyncAI("all")}
            disabled={isSyncingAI}
            className="flex items-center justify-center gap-2 px-4 h-11 rounded-xl bg-white dark:bg-dark-surface hover:bg-slate-50 dark:hover:bg-dark-bg border border-slate-200 dark:border-dark-border text-slate-600 dark:text-dark-text-secondary hover:text-amber-600 font-black uppercase tracking-wider text-[11px] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
          >
            <FiZap className="size-4 shrink-0" />
            <span>{t("admin:products.rebuildAll")}</span>
          </button>

          <button
            type="button"
            onClick={() => handleShowModal()}
            className="flex items-center justify-center gap-2 px-5 h-11 rounded-xl bg-primary hover:bg-primary-hover text-white font-black uppercase tracking-wider text-xs shadow-md shadow-primary/20 active:scale-95 transition-all cursor-pointer group"
          >
            <FiPlus className="size-4 group-hover:rotate-90 transition-transform duration-300" />
            <span>{t("admin:products.addNewBtn")}</span>
          </button>
        </div>
      }
      className="pb-16"
    >
        {/* AI Vector Ops Status Bar */}
        {vectorStatus && (
          <div className="mb-4 rounded-2xl border border-slate-200/80 dark:border-dark-border bg-white/90 dark:bg-dark-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
                <span className="inline-flex items-center gap-1.5 text-primary">
                  <FiCpu className="size-4 shrink-0" /> AI Vector Index ({vectorStatus.model})
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono">
                  {t("admin:products.vectorDbLabel", {
                    ready: vectorStatus.counts?.ready || 0,
                    total: vectorStatus.totalActiveProducts || 0,
                    pct: vectorStatus.coveragePct || 0,
                  })}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-mono">
                  {t("admin:products.vectorRamLabel", {
                    count: vectorStatus.indexStats?.inMemoryCount || 0,
                    dims: vectorStatus.dimensions || 768,
                  })}
                </span>
                {vectorStatus.counts?.failed > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-[11px] font-mono">
                    {t("admin:products.vectorFailedLabel", { count: vectorStatus.counts.failed })}
                  </span>
                )}
              </div>
              {syncProgress?.running && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words [overflow-wrap:anywhere]">
                  {t("admin:products.syncProgress", {
                    mode: syncProgress.mode,
                    processed: syncProgress.processed,
                    total: syncProgress.total,
                    succeeded: syncProgress.succeeded,
                    skipped: syncProgress.skipped,
                    failed: syncProgress.failed,
                  })}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleReloadVector}
              className="shrink-0 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-dark-border text-xs font-bold text-slate-600 dark:text-dark-text-secondary hover:text-primary hover:bg-slate-50 dark:hover:bg-dark-bg transition cursor-pointer"
            >
              {t("admin:products.reloadRam")}
            </button>
          </div>
        )}

        {/* Filter Toolbar */}
        <ProductFilterBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          filterCategories={filterCategories}
          onToggleCategory={onToggleCategory}
          filterBrands={filterBrands}
          onToggleBrand={onToggleBrand}
          statusFilter={filters.status}
          onStatusChange={(val) => setFilter("status", val)}
          categories={categories}
          brands={brands}
          attributes={attributes}
          attrFilters={attrFilters}
          onToggleAttrFilter={onToggleAttrFilter}
          flashSaleOnly={flashSaleOnly}
          setFlashSaleOnly={setFlashSaleOnly}
          clearFilters={clearFilters}
          fetchProducts={fetchProducts}
          loadingTable={loadingTable}
          getAttrIcon={getAttrIcon}
        />

        {/* Products Data Table */}
        <ProductTable
          products={products}
          loadingTable={loadingTable}
          isError={isError}
          onRetry={() => refetch()}
          page={page}
          totalPages={totalPages}
          onPageChange={(p) => fetchProducts(p)}
          handleShowModal={handleShowModal}
          setConfirmModal={setConfirmModal}
        />

        {/* Product Creation / Edit Modal */}
        <ProductFormModal
          showModal={showModal}
          handleCloseModal={handleCloseModal}
          editProduct={editProduct}
          formHook={formHook}
          categories={categories}
          brands={brands}
          attributes={attributes}
        />

        {/* Soft-Delete Confirmation Dialog */}
        <ConfirmDialog
          isOpen={confirmModal.show}
          onClose={() =>
            setConfirmModal({ show: false, productId: null, name: "" })
          }
          onConfirm={handleConfirmDelete}
          title={t("admin:products.deleteConfirmTitle")}
          message={t("admin:products.deleteConfirmMessage", {
            name: confirmModal.name,
          })}
          confirmText={t("common:actions.delete")}
          cancelText={t("common:actions.cancel")}
          variant="danger"
          loading={isDeleting}
        />
      </AdminPageShell>
  );
};

export default ProductManage;
