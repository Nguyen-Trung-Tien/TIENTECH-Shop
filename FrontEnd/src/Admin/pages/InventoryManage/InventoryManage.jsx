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

const REASON_LABELS = {
  order_created: "Tạo đơn hàng",
  order_cancelled: "Hủy đơn hàng",
  order_returned: "Hoàn trả hàng",
  manual_adjustment: "Điều chỉnh thủ công",
};

const InventoryManage = () => {
  const { t } = useTranslation(["features", "common"]);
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
            {isFetching ? t("common:loading", "Đang tải...") : t("features:adminInventory.refresh")}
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
            {["all", ...Object.keys(REASON_LABELS)].map((k) => (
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
                {k === "all" ? "Tất cả" : REASON_LABELS[k]}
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
              placeholder="Tìm tên sản phẩm..."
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
          <div className="p-10 text-center text-sm text-rose-500">Không thể tải lịch sử kho hàng.</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Boxes className="size-9 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">Chưa có biến động tồn kho nào.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">Biến động</th>
                  <th className="py-3 px-4">Trước → Sau</th>
                  <th className="py-3 px-4">Lý do</th>
                  <th className="py-3 px-4">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {items.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--adm-surface-2)]/40">
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("vi-VN")}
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
                      {REASON_LABELS[log.reason] || log.reason}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] max-w-xs truncate">
                      {log.note || (log.order?.orderCode ? `Đơn ${log.order.orderCode}` : "—")}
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
        title="Điều chỉnh tồn kho thủ công"
        subtitle="Ghi nhận phiếu nhập/xuất/kiểm kê kho có lưu vết lịch sử."
        size="md"
        loading={adjustMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
              Hủy
            </Button>
            <Button
              type="submit"
              form="inventory-adjust-form"
              loading={adjustMutation.isPending}
            >
              Xác nhận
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
            Nhập số <strong>dương</strong> (VD: <code>+10</code>) để nhập thêm kho, hoặc số <strong>âm</strong> (VD: <code>-2</code>) để xuất giảm. Tồn kho sau điều chỉnh không được nhỏ hơn 0.
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Sản phẩm <span className="text-rose-500">*</span>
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
                {loadingProducts ? "Đang tải sản phẩm..." : "-- Chọn sản phẩm --"}
              </option>
              {productOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} — {p.name} (Tồn: {p.totalStock ?? 0})
                </option>
              ))}
            </select>
          </div>

          {form.productId && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                Biến thể (tùy chọn)
              </label>
              <select
                value={form.variantId}
                onChange={(e) => setForm((s) => ({ ...s, variantId: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
              >
                <option value="">
                  {loadingVariants
                    ? "Đang tải biến thể..."
                    : "Sản phẩm chính (không chọn biến thể)"}
                </option>
                {variantOptions.map((v) => (
                  <option key={v.id} value={v.id}>
                    #{v.id} — {v.sku || v.name || "SKU"} (Tồn: {v.stock ?? 0})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Số lượng thay đổi <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              required
              placeholder="VD: 10 (nhập kho) hoặc -2 (xuất/giảm)"
              value={form.changeAmount}
              onChange={(e) => setForm((s) => ({ ...s, changeAmount: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>

          <div>
            <Textarea
              label={t("inventory.adjustReasonLabel", "Lý do điều chỉnh kho")}
              required
              rows={4}
              minLength={2}
              maxLength={500}
              showCount
              placeholder={t("inventory.adjustReasonPlaceholder", "VD: Nhập lô hàng mới / Kiểm kê điều chỉnh...")}
              value={form.note}
              onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
              suggestionsLabel={t("textareaSuggestions.label")}
              suggestions={t("textareaSuggestions.inventoryNote", { returnObjects: true })}
              onSelectSuggestion={(val) => setForm((s) => ({ ...s, note: val }))}
            />
            <FieldMeta helperText={t("inventory.adjustReasonHelper", "2–500 ký tự, phục vụ kiểm toán.")} value={form.note} minLength={2} />
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default InventoryManage;
