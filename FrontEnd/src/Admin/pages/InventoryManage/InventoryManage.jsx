import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { RefreshCw, Search, Boxes, Plus, AlertTriangle } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button, Textarea } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import AppPagination from "../../../components/Pagination/Pagination";
import {
  getAdminInventoryLogsApi,
  adjustAdminInventoryStockApi,
} from "../../../api/phase1AdminApi";
import { getAllProductApi } from "../../../api/productApi";
import { getVariantsByProduct } from "../../../api/variantApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const REASON_KEYS = ["order_created", "order_cancelled", "order_returned", "manual_adjustment"];

const InventoryManage = () => {
  const { t, i18n } = useTranslation(["features", "admin", "common"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [reasonFilter, setReasonFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [form, setForm] = useState({ productId: "", variantId: "", changeAmount: "", note: "" });

  useEffect(() => {
    if (searchParams.get("action") === "restock") {
      const productId = searchParams.get("productId") || "";
      setForm((prev) => ({ ...prev, productId }));
      setAdjustOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-inventory-logs", reasonFilter, search, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminInventoryLogsApi({
        page,
        limit: 20,
        reason: reasonFilter === "all" ? undefined : reasonFilter,
        search: search.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const items = data?.items || [];
  const lowStockProducts = data?.summary?.lowStockProducts ?? 0;
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  const { data: productOptions = [], isLoading: loadingProducts } = useQuery({
    queryKey: ["admin-inventory-products"],
    enabled: adjustOpen,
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

  const adjustMutation = useMutation({
    mutationFn: adjustAdminInventoryStockApi,
    onSuccess: () => {
      showSuccessToast(t("features:adminInventory.toasts.createSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-inventory-logs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-counters"] });
      setAdjustOpen(false);
      setForm({ productId: "", variantId: "", changeAmount: "", note: "" });
    },
    onError: (err) => {
      showErrorToast(err?.response?.data?.errMessage || t("features:adminInventory.toasts.createError"));
    },
  });

  return (
    <AdminPageShell
      title={t("features:adminInventory.title")}
      subtitle={t("features:adminInventory.subtitle")}
      badge={
        lowStockProducts > 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-3.5" />
            {lowStockProducts}
          </span>
        ) : null
      }
      actions={
        <>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("admin:commonActions.loading") : t("features:adminInventory.refresh")}
          </button>
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("features:adminInventory.createLog")}
          </button>
        </>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          <div className="flex flex-wrap gap-1.5">
            {["all", ...REASON_KEYS].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setReasonFilter(k);
                  setPage(1);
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
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("admin:inventory.searchPlaceholder")}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
        </div>
      }
    >
      <div className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip">
        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-10 text-center text-sm text-rose-500">{t("admin:inventory.loadError")}</div>
        ) : items.length === 0 ? (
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
                {items.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--adm-surface-2)]/40">
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN")}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[var(--adm-text-1)]">{log.product?.name || `#${log.productId}`}</div>
                      {log.variant?.sku && <div className="text-xs font-mono text-[var(--adm-text-3)]">{log.variant.sku}</div>}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">
                      <span className={log.changeAmount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
                        {log.changeAmount >= 0 ? `+${log.changeAmount}` : log.changeAmount}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[var(--adm-text-2)]">
                      {log.stockBefore} → {log.stockAfter}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                      {REASON_KEYS.includes(log.reason) ? t(`admin:inventory.reasons.${log.reason}`) : log.reason}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] max-w-xs truncate">
                      {log.note || (log.order?.orderCode ? t("admin:inventory.orderNote", { code: log.order.orderCode }) : "—")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="pb-4">
          <AppPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </div>
      </div>

      <Modal
        isOpen={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title={t("admin:inventory.adjustModalTitle")}
        subtitle={t("admin:inventory.adjustModalSubtitle")}
        size="md"
        loading={adjustMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
              {t("admin:inventory.cancel")}
            </Button>
            <Button
              type="submit"
              form="inventory-adjust-form"
              loading={adjustMutation.isPending}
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
          className="space-y-3"
        >
          <ModalGuideBanner>
            {t("admin:inventory.adjustGuidePrefix")} <strong>{t("admin:inventory.adjustGuidePos")}</strong> {t("admin:inventory.adjustGuidePosEx")} <strong>{t("admin:inventory.adjustGuideNeg")}</strong> {t("admin:inventory.adjustGuideNegEx")}
          </ModalGuideBanner>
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
                {loadingProducts ? t("admin:inventory.loadingProducts") : t("admin:inventory.selectProductOpt")}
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
                    #{v.id} — {v.sku || v.name || "SKU"} ({t("admin:inventory.stockLabel")}: {v.stock ?? 0})
                  </option>
                ))}
              </select>
            </div>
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
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>

          <div>
            <Textarea
              label={t("admin:inventory.adjustReasonLabel")}
              required
              rows={4}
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
            <FieldMeta helperText={t("admin:inventory.adjustReasonHelper")} value={form.note} minLength={2} />
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default InventoryManage;
