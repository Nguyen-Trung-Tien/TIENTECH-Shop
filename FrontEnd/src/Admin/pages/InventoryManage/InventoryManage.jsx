import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  RefreshCw,
  Search,
  Boxes,
  Plus,
  AlertTriangle,
  Package,
  TrendingUp,
  AlertOctagon,
  History,
  Download,
  Layers,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button, Textarea } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import AppPagination from "../../../components/Pagination/Pagination";
import {
  getAdminInventoryLogsApi,
  getAdminInventoryOverviewApi,
  getAdminInventoryStockApi,
  adjustAdminInventoryStockApi,
  batchAdjustAdminInventoryStockApi,
} from "../../../api/phase1AdminApi";
import { getAllProductApi } from "../../../api/productApi";
import { getVariantsByProduct } from "../../../api/variantApi";
import { formatCurrency } from "../../../utils/format";
import {
  buildStockCsv,
  buildInventoryLogsCsv,
  downloadCsvFile,
} from "../../../utils/inventoryCsv";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const REASON_KEYS = ["order_created", "order_cancelled", "order_returned", "manual_adjustment"];
const QUICK_DELTAS = [5, 10, 20, 50, -1, -5];

const stockStatusBadge = (qty, t) => {
  const n = Number(qty || 0);
  if (n <= 0) {
    return {
      label: t("admin:inventory.statusOut"),
      cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    };
  }
  if (n <= 5) {
    return {
      label: t("admin:inventory.statusLow"),
      cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    };
  }
  return {
    label: t("admin:inventory.statusInStock"),
    cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  };
};

const formatVariantAttrs = (attrs) => {
  if (!attrs || typeof attrs !== "object") return "";
  return Object.entries(attrs)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
};

const InventoryManage = () => {
  const { t, i18n } = useTranslation(["features", "admin", "common"]);
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("stock"); // "stock" | "alerts" | "logs"

  // Stock tab state
  const [stockStatus, setStockStatus] = useState("all");
  const [stockSort, setStockSort] = useState("stock_asc");
  const [stockSearch, setStockSearch] = useState("");
  const [stockPage, setStockPage] = useState(1);
  const [expandedProductIds, setExpandedProductIds] = useState({});

  // Alerts tab state
  const [alertsPage, setAlertsPage] = useState(1);

  // Logs tab state
  const [reasonFilter, setReasonFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);

  // Single adjust modal
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustContext, setAdjustContext] = useState(null); // { productName, variantSku, currentStock }
  const [form, setForm] = useState({ productId: "", variantId: "", changeAmount: "", note: "" });

  // Batch restock modal
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchRows, setBatchRows] = useState([
    { productId: "", variantId: "", label: "", changeAmount: "10" },
  ]);
  const [batchNote, setBatchNote] = useState("");

  useEffect(() => {
    if (searchParams.get("action") === "restock") {
      const productId = searchParams.get("productId") || "";
      setForm((prev) => ({ ...prev, productId }));
      setAdjustContext(null);
      setAdjustOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const overviewQuery = useQuery({
    queryKey: ["admin-inventory-overview"],
    queryFn: async () => {
      const res = await getAdminInventoryOverviewApi();
      return res?.data ?? res ?? {};
    },
  });

  const stockQuery = useQuery({
    queryKey: ["admin-inventory-stock", stockStatus, stockSort, stockSearch, stockPage],
    enabled: activeTab === "stock",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminInventoryStockApi({
        page: stockPage,
        limit: 12,
        status: stockStatus,
        sortBy: stockSort,
        search: stockSearch.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const alertsQuery = useQuery({
    queryKey: ["admin-inventory-alerts", alertsPage],
    enabled: activeTab === "alerts",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminInventoryStockApi({
        page: alertsPage,
        limit: 15,
        status: "alert",
        sortBy: "stock_asc",
      });
      return res?.data ?? res;
    },
  });

  const logsQuery = useQuery({
    queryKey: ["admin-inventory-logs", reasonFilter, logSearch, logPage],
    enabled: activeTab === "logs",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminInventoryLogsApi({
        page: logPage,
        limit: 20,
        reason: reasonFilter === "all" ? undefined : reasonFilter,
        search: logSearch.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const { data: productOptions = [], isLoading: loadingProducts } = useQuery({
    queryKey: ["admin-inventory-products"],
    enabled: adjustOpen || batchOpen,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await getAllProductApi(1, 100);
      const payload = res?.data ?? res;
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.products)) return payload.products;
      if (Array.isArray(payload?.items)) return payload.items;
      return [];
    },
  });

  const { data: variantOptions = [], isLoading: loadingVariants } = useQuery({
    queryKey: ["admin-inventory-variants", form.productId],
    enabled: Boolean(adjustOpen && form.productId),
    staleTime: 30_000,
    queryFn: async () => {
      const res = await getVariantsByProduct(Number(form.productId));
      const payload = res?.data ?? res;
      return Array.isArray(payload) ? payload : [];
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-inventory-overview"] });
    queryClient.invalidateQueries({ queryKey: ["admin-inventory-stock"] });
    queryClient.invalidateQueries({ queryKey: ["admin-inventory-alerts"] });
    queryClient.invalidateQueries({ queryKey: ["admin-inventory-logs"] });
    queryClient.invalidateQueries({ queryKey: ["admin-counters"] });
  };

  const adjustMutation = useMutation({
    mutationFn: adjustAdminInventoryStockApi,
    onSuccess: () => {
      showSuccessToast(t("features:adminInventory.toasts.createSuccess"));
      invalidateAll();
      setAdjustOpen(false);
      setAdjustContext(null);
      setForm({ productId: "", variantId: "", changeAmount: "", note: "" });
    },
    onError: (err) => {
      showErrorToast(
        err?.response?.data?.errMessage || t("features:adminInventory.toasts.createError"),
      );
    },
  });

  const batchMutation = useMutation({
    mutationFn: batchAdjustAdminInventoryStockApi,
    onSuccess: (res) => {
      const count = res?.data?.count ?? batchRows.length;
      showSuccessToast(t("admin:inventory.batchSuccess", { count }));
      invalidateAll();
      setBatchOpen(false);
      setBatchRows([{ productId: "", variantId: "", label: "", changeAmount: "10" }]);
      setBatchNote("");
    },
    onError: (err) => {
      showErrorToast(
        err?.response?.data?.errMessage || t("admin:inventory.batchError"),
      );
    },
  });

  const overview = overviewQuery.data || {};
  const stockItems = stockQuery.data?.items || [];
  const stockPagination = stockQuery.data?.pagination || { page: 1, totalPages: 1 };
  const alertItems = alertsQuery.data?.items || [];
  const alertPagination = alertsQuery.data?.pagination || { page: 1, totalPages: 1 };
  const logItems = logsQuery.data?.items || [];
  const logPagination = logsQuery.data?.pagination || { page: 1, totalPages: 1 };

  const totalAlerts =
    Number(overview.outOfStockProducts || 0) + Number(overview.lowStockProducts || 0);

  const openQuickAdjust = ({
    productId = "",
    variantId = "",
    productName = "",
    variantSku = "",
    currentStock = null,
    defaultDelta = "",
  } = {}) => {
    setForm({
      productId: productId ? String(productId) : "",
      variantId: variantId ? String(variantId) : "",
      changeAmount: defaultDelta ? String(defaultDelta) : "",
      note: "",
    });
    setAdjustContext(
      productId ? { productName, variantSku, currentStock } : null,
    );
    setAdjustOpen(true);
  };

  const openBatchFromAlerts = () => {
    const rows = [];
    for (const prod of alertItems) {
      const variants = Array.isArray(prod.variants) ? prod.variants : [];
      const lowVariants = variants.filter((v) => Number(v.stock || 0) <= 5);
      if (lowVariants.length > 0) {
        for (const v of lowVariants) {
          rows.push({
            productId: String(prod.id),
            variantId: String(v.id),
            label: `${prod.name} (${v.sku || `#${v.id}`}) · ${t("admin:inventory.stockLabel")}: ${v.stock ?? 0}`,
            changeAmount: "10",
          });
        }
      } else {
        rows.push({
          productId: String(prod.id),
          variantId: "",
          label: `${prod.name} · ${t("admin:inventory.stockLabel")}: ${prod.totalStock ?? 0}`,
          changeAmount: "10",
        });
      }
    }
    setBatchRows(
      rows.length > 0
        ? rows.slice(0, 30)
        : [{ productId: "", variantId: "", label: "", changeAmount: "10" }],
    );
    setBatchNote(t("admin:inventory.batchDefaultNote"));
    setBatchOpen(true);
  };

  const handleExportCsv = () => {
    const dateTag = new Date().toISOString().slice(0, 10);
    if (activeTab === "logs") {
      if (logItems.length === 0) {
        showErrorToast(t("admin:inventory.exportEmpty"));
        return;
      }
      downloadCsvFile(`inventory-logs-${dateTag}.csv`, buildInventoryLogsCsv(logItems));
      showSuccessToast(t("admin:inventory.exportSuccess"));
      return;
    }
    const source = activeTab === "alerts" ? alertItems : stockItems;
    if (source.length === 0) {
      showErrorToast(t("admin:inventory.exportEmpty"));
      return;
    }
    downloadCsvFile(`inventory-stock-${dateTag}.csv`, buildStockCsv(source));
    showSuccessToast(t("admin:inventory.exportSuccess"));
  };

  // Compute live preview for Single Adjust Modal
  const selectedProductOpt = productOptions.find(
    (p) => String(p.id) === String(form.productId),
  );
  const selectedVariantOpt = variantOptions.find(
    (v) => String(v.id) === String(form.variantId),
  );
  const resolvedCurrentStock =
    adjustContext?.currentStock != null
      ? Number(adjustContext.currentStock)
      : form.variantId && selectedVariantOpt
        ? Number(selectedVariantOpt.stock ?? 0)
        : selectedProductOpt
          ? Number(selectedProductOpt.totalStock ?? 0)
          : null;
  const parsedDelta = Number(form.changeAmount);
  const projectedStock =
    resolvedCurrentStock !== null && form.changeAmount !== "" && Number.isFinite(parsedDelta)
      ? resolvedCurrentStock + parsedDelta
      : null;

  const totalBatchUnits = batchRows.reduce(
    (acc, r) => acc + (Number.isFinite(Number(r.changeAmount)) ? Number(r.changeAmount) : 0),
    0,
  );

  const isAnyFetching =
    overviewQuery.isFetching ||
    stockQuery.isFetching ||
    alertsQuery.isFetching ||
    logsQuery.isFetching;

  return (
    <AdminPageShell
      title={t("features:adminInventory.title")}
      subtitle={t("features:adminInventory.subtitle")}
      badge={
        totalAlerts > 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-3.5" />
            {totalAlerts}
          </span>
        ) : null
      }
      actions={
        <>
          <button
            type="button"
            disabled={isAnyFetching}
            onClick={() => invalidateAll()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isAnyFetching ? "animate-spin" : ""}`} />
            {isAnyFetching
              ? t("admin:commonActions.loading")
              : t("features:adminInventory.refresh")}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            <Download className="size-4" />
            <span>{t("admin:inventory.exportCsvBtn")}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setBatchRows([{ productId: "", variantId: "", label: "", changeAmount: "10" }]);
              setBatchNote("");
              setBatchOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:border-[var(--adm-accent)] cursor-pointer"
          >
            <Layers className="size-4" />
            <span>{t("admin:inventory.batchRestockBtn")}</span>
          </button>
          <button
            type="button"
            onClick={() => openQuickAdjust()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("features:adminInventory.createLog")}
          </button>
        </>
      }
    >
      {/* KPI Strip (4 Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("admin:inventory.kpiTotalProducts")}</span>
            <Package className="size-4 text-[var(--adm-accent)]" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
            {Number(overview.totalProducts ?? 0).toLocaleString(numLocale)}
          </p>
          <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
            {Number(overview.totalSkus ?? 0).toLocaleString(numLocale)} SKUs
          </p>
        </div>

        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("admin:inventory.kpiInventoryValue")}</span>
            <TrendingUp className="size-4 text-emerald-500" />
          </div>
          <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)] truncate">
            {formatCurrency(Number(overview.estimatedInventoryValue ?? 0))}
          </p>
          <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
            {t("admin:inventory.kpiTotalUnits", {
              count: Number(overview.totalUnitsInStock ?? 0).toLocaleString(numLocale),
            })}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("alerts")}
          className="text-left rounded-xl border border-[var(--adm-border)] hover:border-amber-500/60 bg-[var(--adm-surface-1)] p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("admin:inventory.kpiLowStock")}</span>
            <AlertTriangle className="size-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {Number(overview.lowStockProducts ?? 0).toLocaleString(numLocale)}
          </p>
          <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
            {Number(overview.lowStockSkus ?? 0).toLocaleString(numLocale)} SKUs (1–5)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("alerts")}
          className="text-left rounded-xl border border-[var(--adm-border)] hover:border-rose-500/60 bg-[var(--adm-surface-1)] p-4 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("admin:inventory.kpiOutOfStock")}</span>
            <AlertOctagon className="size-4 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {Number(overview.outOfStockProducts ?? 0).toLocaleString(numLocale)}
          </p>
          <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
            {Number(overview.outOfStockSkus ?? 0).toLocaleString(numLocale)} SKUs (= 0)
          </p>
        </button>
      </div>

      {/* 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label={t("features:adminInventory.title")}
        className="flex items-center gap-1.5 p-1.5 mb-5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] overflow-x-auto"
      >
        {[
          { id: "stock", icon: Boxes, label: t("admin:inventory.tabStock"), badge: null },
          {
            id: "alerts",
            icon: AlertTriangle,
            label: t("admin:inventory.tabAlerts"),
            badge: totalAlerts > 0 ? totalAlerts : null,
          },
          { id: "logs", icon: History, label: t("admin:inventory.tabLogs"), badge: null },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "bg-[var(--adm-accent-solid)] text-white"
                  : "text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-2)] hover:text-[var(--adm-text-1)]"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.badge !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIVE STOCK SNAPSHOT */}
      {activeTab === "stock" && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: t("admin:inventory.all") },
                { id: "in_stock", label: t("admin:inventory.statusInStock") },
                { id: "low_stock", label: t("admin:inventory.statusLow") },
                { id: "out_of_stock", label: t("admin:inventory.statusOut") },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setStockStatus(f.id);
                    setStockPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    stockStatus === f.id
                      ? "bg-[var(--adm-accent-solid)] text-white"
                      : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={stockSort}
                onChange={(e) => {
                  setStockSort(e.target.value);
                  setStockPage(1);
                }}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
              >
                <option value="stock_asc">{t("admin:inventory.sortStockAsc")}</option>
                <option value="stock_desc">{t("admin:inventory.sortStockDesc")}</option>
                <option value="updated_desc">{t("admin:inventory.sortUpdatedDesc")}</option>
              </select>

              <div className="relative w-full sm:w-64">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
                <input
                  type="text"
                  value={stockSearch}
                  onChange={(e) => {
                    setStockSearch(e.target.value);
                    setStockPage(1);
                  }}
                  placeholder={t("admin:inventory.searchStockPlaceholder")}
                  className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
                />
              </div>
            </div>
          </div>

          <div className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip">
            {stockQuery.isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-14 rounded-lg bg-[var(--adm-surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : stockItems.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Boxes className="size-9 mx-auto text-[var(--adm-text-3)]" />
                <p className="text-sm text-[var(--adm-text-2)]">
                  {t("admin:inventory.stockEmpty")}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                      <th className="py-3 px-4">{t("admin:inventory.colProduct")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colVariants")}</th>
                      <th className="py-3 px-4 text-right">{t("admin:inventory.colStock")}</th>
                      <th className="py-3 px-4 text-right">{t("admin:inventory.colValue")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colStatus")}</th>
                      <th className="py-3 px-4 text-right">{t("admin:inventory.colActions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {stockItems.map((prod) => {
                      const variants = Array.isArray(prod.variants) ? prod.variants : [];
                      const isExpanded = Boolean(expandedProductIds[prod.id]);
                      const badge = stockStatusBadge(prod.totalStock, t);
                      return (
                        <React.Fragment key={prod.id}>
                          <tr className="hover:bg-[var(--adm-surface-2)]/40">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2 min-w-[220px]">
                                {variants.length > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedProductIds((prev) => ({
                                        ...prev,
                                        [prod.id]: !prev[prod.id],
                                      }))
                                    }
                                    aria-label="Toggle variants"
                                    className="p-1 rounded hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-3)] cursor-pointer"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="size-4" />
                                    ) : (
                                      <ChevronRight className="size-4" />
                                    )}
                                  </button>
                                ) : (
                                  <span className="size-6 inline-block" />
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-[var(--adm-text-1)] line-clamp-1">
                                    {prod.name}
                                  </p>
                                  <p className="text-[11px] font-mono text-[var(--adm-text-3)]">
                                    #{prod.id} · {formatCurrency(Number(prod.basePrice || 0))}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs font-mono text-[var(--adm-text-2)]">
                              {variants.length > 0
                                ? `${variants.length} SKUs`
                                : t("admin:inventory.noVariantsTag")}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-extrabold tabular-nums text-[var(--adm-text-1)]">
                              {Number(prod.totalStock || 0).toLocaleString(numLocale)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[var(--adm-text-2)]">
                              {formatCurrency(Number(prod.estimatedValue || 0))}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  openQuickAdjust({
                                    productId: prod.id,
                                    productName: prod.name,
                                    currentStock: prod.totalStock,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] hover:border-[var(--adm-accent)] cursor-pointer"
                              >
                                <SlidersHorizontal className="size-3.5" />
                                {t("admin:inventory.adjustQuickBtn")}
                              </button>
                            </td>
                          </tr>

                          {/* Expanded SKU Variants */}
                          {isExpanded && variants.length > 0 && (
                            <tr className="bg-[var(--adm-surface-2)]/30">
                              <td colSpan={6} className="px-6 py-3">
                                <div className="space-y-2">
                                  {variants.map((v) => {
                                    const vBadge = stockStatusBadge(v.stock, t);
                                    const attrText = formatVariantAttrs(v.attributeValues);
                                    return (
                                      <div
                                        key={v.id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-xs"
                                      >
                                        <div className="min-w-0">
                                          <p className="font-mono font-bold text-[var(--adm-text-1)]">
                                            {v.sku || `SKU #${v.id}`}
                                          </p>
                                          {attrText && (
                                            <p className="text-[11px] text-[var(--adm-text-3)]">
                                              {attrText}
                                            </p>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <span className="font-mono text-[var(--adm-text-2)]">
                                            {formatCurrency(Number(v.salePrice ?? v.price ?? 0))}
                                          </span>
                                          <span
                                            className={`px-2 py-0.5 rounded-full font-mono font-bold ${vBadge.cls}`}
                                          >
                                            {t("admin:inventory.stockLabel")}: {v.stock ?? 0}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openQuickAdjust({
                                                productId: prod.id,
                                                variantId: v.id,
                                                productName: prod.name,
                                                variantSku: v.sku || `#${v.id}`,
                                                currentStock: v.stock ?? 0,
                                              })
                                            }
                                            className="px-2.5 py-1 rounded-md font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
                                          >
                                            {t("admin:inventory.restockBtn")}
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="pb-4">
              <AppPagination
                page={stockPagination.page}
                totalPages={stockPagination.totalPages}
                onPageChange={setStockPage}
                loading={stockQuery.isLoading}
                className="flex items-center justify-center gap-2 mt-4"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LOW STOCK & OUT OF STOCK ALERTS */}
      {activeTab === "alerts" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle className="size-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{t("admin:inventory.alertBannerTitle")}</p>
                <p className="text-xs opacity-90">{t("admin:inventory.alertBannerDesc")}</p>
              </div>
            </div>
            {alertItems.length > 0 && (
              <button
                type="button"
                onClick={openBatchFromAlerts}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 shrink-0 cursor-pointer"
              >
                <Layers className="size-4" />
                {t("admin:inventory.batchFromAlertsBtn")}
              </button>
            )}
          </div>

          <div className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip">
            {alertsQuery.isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-14 rounded-lg bg-[var(--adm-surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : alertItems.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Package className="size-10 mx-auto text-emerald-500" />
                <p className="text-sm font-semibold text-[var(--adm-text-1)]">
                  {t("admin:inventory.alertsHealthy")}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--adm-border)]">
                {alertItems.map((prod) => {
                  const badge = stockStatusBadge(prod.totalStock, t);
                  const variants = Array.isArray(prod.variants) ? prod.variants : [];
                  const firstLowVariant = variants.find((v) => Number(v.stock || 0) <= 5) || null;
                  return (
                    <div
                      key={prod.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--adm-surface-2)]/40"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <p className="font-bold text-sm text-[var(--adm-text-1)] truncate">
                            {prod.name}
                          </p>
                        </div>
                        <p className="text-xs font-mono text-[var(--adm-text-3)]">
                          {t("admin:inventory.stockLabel")}:{" "}
                          <strong className="text-[var(--adm-text-1)]">
                            {prod.totalStock ?? 0}
                          </strong>
                          {firstLowVariant?.sku && ` · SKU: ${firstLowVariant.sku} (${firstLowVariant.stock ?? 0})`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openQuickAdjust({
                              productId: prod.id,
                              variantId: firstLowVariant?.id || "",
                              productName: prod.name,
                              variantSku: firstLowVariant?.sku || "",
                              currentStock: firstLowVariant
                                ? firstLowVariant.stock ?? 0
                                : prod.totalStock ?? 0,
                              defaultDelta: 10,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          +10 {t("admin:inventory.restockBtn")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openQuickAdjust({
                              productId: prod.id,
                              variantId: firstLowVariant?.id || "",
                              productName: prod.name,
                              variantSku: firstLowVariant?.sku || "",
                              currentStock: firstLowVariant
                                ? firstLowVariant.stock ?? 0
                                : prod.totalStock ?? 0,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] hover:border-[var(--adm-accent)] cursor-pointer"
                        >
                          {t("admin:inventory.adjustQuickBtn")}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="pb-4">
              <AppPagination
                page={alertPagination.page}
                totalPages={alertPagination.totalPages}
                onPageChange={setAlertsPage}
                loading={alertsQuery.isLoading}
                className="flex items-center justify-center gap-2 mt-4"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: INVENTORY LOGS */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
            <div className="flex flex-wrap gap-1.5">
              {["all", ...REASON_KEYS].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setReasonFilter(k);
                    setLogPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    reasonFilter === k
                      ? "bg-[var(--adm-accent-solid)] text-white"
                      : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                  }`}
                >
                  {k === "all" ? t("admin:inventory.all") : t(`admin:inventory.reasons.${k}`)}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                placeholder={t("admin:inventory.searchPlaceholder")}
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          </div>

          <div className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip">
            {logsQuery.isLoading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : logsQuery.isError ? (
              <div className="p-10 text-center text-sm text-rose-500">
                {t("admin:inventory.loadError")}
              </div>
            ) : logItems.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Boxes className="size-9 mx-auto text-[var(--adm-text-3)]" />
                <p className="text-sm text-[var(--adm-text-2)]">{t("admin:inventory.empty")}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                      <th className="py-3 px-4">{t("admin:inventory.colTime")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colProduct")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colChange")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colBeforeAfter")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colReason")}</th>
                      <th className="py-3 px-4">{t("admin:inventory.colNote")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {logItems.map((log) => (
                      <tr key={log.id} className="hover:bg-[var(--adm-surface-2)]/40">
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] whitespace-nowrap font-mono">
                          {new Date(log.createdAt).toLocaleString(numLocale)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[var(--adm-text-1)]">
                            {log.product?.name || `#${log.productId}`}
                          </div>
                          {log.variant?.sku && (
                            <div className="text-xs font-mono text-[var(--adm-text-3)]">
                              {log.variant.sku}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">
                          <span
                            className={
                              log.changeAmount >= 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }
                          >
                            {log.changeAmount >= 0
                              ? `+${log.changeAmount}`
                              : log.changeAmount}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-[var(--adm-text-2)]">
                          {log.stockBefore} → {log.stockAfter}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                          {REASON_KEYS.includes(log.reason)
                            ? t(`admin:inventory.reasons.${log.reason}`)
                            : log.reason}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] max-w-xs truncate">
                          {log.note ||
                            (log.order?.orderCode
                              ? t("admin:inventory.orderNote", { code: log.order.orderCode })
                              : "—")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="pb-4">
              <AppPagination
                page={logPagination.page}
                totalPages={logPagination.totalPages}
                onPageChange={setLogPage}
                loading={logsQuery.isLoading}
                className="flex items-center justify-center gap-2 mt-4"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: SINGLE SKU STOCK ADJUSTMENT (WITH LIVE PREVIEW) */}
      <Modal
        isOpen={adjustOpen}
        onClose={() => {
          setAdjustOpen(false);
          setAdjustContext(null);
        }}
        title={t("admin:inventory.adjustModalTitle")}
        subtitle={t("admin:inventory.adjustModalSubtitle")}
        size="md"
        loading={adjustMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAdjustOpen(false);
                setAdjustContext(null);
              }}
            >
              {t("admin:inventory.cancel")}
            </Button>
            <Button
              type="submit"
              form="inventory-adjust-form"
              loading={adjustMutation.isPending}
              disabled={projectedStock !== null && projectedStock < 0}
            >
              {t("admin:inventory.confirm")}
            </Button>
          </>
        }
      >
        <form
          id="inventory-adjust-form"
          onSubmit={(e) => {
            e.preventDefault();
            adjustMutation.mutate({
              productId: Number(form.productId),
              variantId: form.variantId ? Number(form.variantId) : null,
              changeAmount: Number(form.changeAmount),
              note: form.note.trim(),
            });
          }}
          className="space-y-3.5"
        >
          <ModalGuideBanner>
            {t("admin:inventory.adjustGuidePrefix")}{" "}
            <strong>{t("admin:inventory.adjustGuidePos")}</strong>{" "}
            {t("admin:inventory.adjustGuidePosEx")}{" "}
            <strong>{t("admin:inventory.adjustGuideNeg")}</strong>{" "}
            {t("admin:inventory.adjustGuideNegEx")}
          </ModalGuideBanner>

          {adjustContext?.productName ? (
            <div className="p-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--adm-text-1)] truncate">
                  {adjustContext.productName}
                </p>
                {adjustContext.variantSku && (
                  <p className="text-xs font-mono text-[var(--adm-text-3)]">
                    SKU: {adjustContext.variantSku}
                  </p>
                )}
              </div>
              <span className="text-xs font-mono font-bold text-[var(--adm-accent)] shrink-0">
                {t("admin:inventory.stockLabel")}: {adjustContext.currentStock ?? 0}
              </span>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                  {t("admin:inventory.productLabel")} <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={form.productId}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, productId: e.target.value, variantId: "" }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
                >
                  <option value="">
                    {loadingProducts
                      ? t("admin:inventory.loadingProducts")
                      : t("admin:inventory.selectProductOpt")}
                  </option>
                  {productOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} — {p.name} ({t("admin:inventory.stockLabel")}: {p.totalStock ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              {form.productId && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                    {t("admin:inventory.variantLabel")}
                  </label>
                  <select
                    value={form.variantId}
                    onChange={(e) => setForm((s) => ({ ...s, variantId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
                  >
                    <option value="">
                      {loadingVariants
                        ? t("admin:inventory.loadingVariants")
                        : t("admin:inventory.mainProductOpt")}
                    </option>
                    {variantOptions.map((v) => (
                      <option key={v.id} value={v.id}>
                        #{v.id} — {v.sku || v.name || "SKU"} ({t("admin:inventory.stockLabel")}:{" "}
                        {v.stock ?? 0})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("admin:inventory.changeAmountLabel")} <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              placeholder={t("admin:inventory.changeAmountPlaceholder")}
              value={form.changeAmount}
              onChange={(e) => setForm((s) => ({ ...s, changeAmount: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_DELTAS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setForm((s) => ({ ...s, changeAmount: String(d) }))}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border cursor-pointer ${
                    d > 0
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {d > 0 ? `+${d}` : d}
                </button>
              ))}
            </div>
          </div>

          {projectedStock !== null && (
            <div
              className={`p-3 rounded-lg border flex items-center justify-between text-xs ${
                projectedStock < 0
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  : "border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 text-[var(--adm-text-1)]"
              }`}
            >
              <span>{t("admin:inventory.previewStockFlow")}</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-bold">
                <span>{resolvedCurrentStock}</span>
                <ArrowRight className="size-3.5" />
                <span className={projectedStock < 0 ? "text-rose-500" : "text-emerald-500"}>
                  {projectedStock}
                </span>
              </span>
            </div>
          )}

          <div>
            <Textarea
              label={t("admin:inventory.adjustReasonLabel")}
              required
              rows={3}
              minLength={2}
              maxLength={500}
              showCount
              placeholder={t("admin:inventory.adjustReasonPlaceholder")}
              value={form.note}
              onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
              suggestionsLabel={t("admin:textareaSuggestions.label")}
              suggestions={t("admin:textareaSuggestions.inventoryNote", { returnObjects: true })}
              onSelectSuggestion={(val) => setForm((s) => ({ ...s, note: val }))}
            />
            <FieldMeta
              helperText={t("admin:inventory.adjustReasonHelper")}
              value={form.note}
              minLength={2}
            />
          </div>
        </form>
      </Modal>

      {/* MODAL 2: BATCH RESTOCK RECEIPT */}
      <Modal
        isOpen={batchOpen}
        onClose={() => setBatchOpen(false)}
        title={t("admin:inventory.batchModalTitle")}
        subtitle={t("admin:inventory.batchModalSubtitle")}
        size="xl"
        loading={batchMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setBatchOpen(false)}>
              {t("admin:inventory.cancel")}
            </Button>
            <Button
              type="submit"
              form="inventory-batch-form"
              loading={batchMutation.isPending}
            >
              {t("admin:inventory.batchConfirmBtn", { count: batchRows.length })}
            </Button>
          </>
        }
      >
        <form
          id="inventory-batch-form"
          onSubmit={(e) => {
            e.preventDefault();
            const validItems = batchRows
              .filter((r) => r.productId && Number(r.changeAmount) !== 0)
              .map((r) => ({
                productId: Number(r.productId),
                variantId: r.variantId ? Number(r.variantId) : null,
                changeAmount: Number(r.changeAmount),
              }));
            if (validItems.length === 0) {
              showErrorToast(t("admin:inventory.batchEmptyErr"));
              return;
            }
            batchMutation.mutate({ items: validItems, note: batchNote.trim() });
          }}
          className="space-y-4"
        >
          <ModalGuideBanner>{t("admin:inventory.batchGuide")}</ModalGuideBanner>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {batchRows.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/50"
              >
                <div className="sm:col-span-8 min-w-0">
                  {row.label ? (
                    <p className="text-xs font-semibold text-[var(--adm-text-1)] truncate px-1">
                      {row.label}
                    </p>
                  ) : (
                    <select
                      required
                      value={row.productId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBatchRows((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, productId: val, variantId: "" } : item,
                          ),
                        );
                      }}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
                    >
                      <option value="">
                        {loadingProducts
                          ? t("admin:inventory.loadingProducts")
                          : t("admin:inventory.selectProductOpt")}
                      </option>
                      {productOptions.map((p) => (
                        <option key={p.id} value={p.id}>
                          #{p.id} — {p.name} ({t("admin:inventory.stockLabel")}: {p.totalStock ?? 0})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <input
                    type="number"
                    required
                    value={row.changeAmount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBatchRows((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, changeAmount: val } : item,
                        ),
                      );
                    }}
                    placeholder="+10"
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)]"
                  />
                </div>

                <div className="sm:col-span-1 text-right">
                  <button
                    type="button"
                    disabled={batchRows.length <= 1}
                    onClick={() =>
                      setBatchRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label="Remove row"
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() =>
                setBatchRows((prev) => [
                  ...prev,
                  { productId: "", variantId: "", label: "", changeAmount: "10" },
                ])
              }
              className="inline-flex items-center gap-1 font-semibold text-[var(--adm-accent)] hover:underline cursor-pointer"
            >
              <Plus className="size-3.5" />
              {t("admin:inventory.batchAddRowBtn")}
            </button>
            <span className="font-mono font-bold text-[var(--adm-text-2)]">
              {t("admin:inventory.batchSummary", {
                rows: batchRows.length,
                units: totalBatchUnits >= 0 ? `+${totalBatchUnits}` : totalBatchUnits,
              })}
            </span>
          </div>

          <Textarea
            label={t("admin:inventory.batchNoteLabel")}
            required
            rows={2}
            minLength={2}
            maxLength={500}
            showCount
            placeholder={t("admin:inventory.batchNotePlaceholder")}
            value={batchNote}
            onChange={(e) => setBatchNote(e.target.value)}
          />
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default InventoryManage;
