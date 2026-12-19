import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, Search, Boxes, Plus, X, AlertTriangle } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import {
  getAdminInventoryLogsApi,
  adjustAdminInventoryStockApi,
} from "../../../api/phase1AdminApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const REASON_LABELS = {
  order_created: "Tạo đơn hàng",
  order_cancelled: "Hủy đơn hàng",
  order_returned: "Hoàn trả hàng",
  manual_adjustment: "Điều chỉnh thủ công",
};

const InventoryManage = () => {
  const queryClient = useQueryClient();
  const [reasonFilter, setReasonFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [form, setForm] = useState({ productId: "", variantId: "", changeAmount: "", note: "" });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-inventory-logs", reasonFilter, search, page],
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

  const adjustMutation = useMutation({
    mutationFn: adjustAdminInventoryStockApi,
    onSuccess: () => {
      showSuccessToast("Đã điều chỉnh tồn kho và ghi nhận lịch sử.");
      queryClient.invalidateQueries({ queryKey: ["admin-inventory-logs"] });
      queryClient.invalidateQueries({ queryKey: ["admin-counters"] });
      setAdjustOpen(false);
      setForm({ productId: "", variantId: "", changeAmount: "", note: "" });
    },
    onError: (err) => {
      showErrorToast(err?.response?.data?.errMessage || "Không thể điều chỉnh tồn kho.");
    },
  });

  return (
    <AdminPageShell
      title="Kho hàng & Biến động tồn kho"
      subtitle="Theo dõi lịch sử nhập/xuất/hoàn kho và thực hiện điều chỉnh thủ công có kiểm soát."
      badge={
        lowStockProducts > 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-3.5" />
            {lowStockProducts} SP sắp hết
          </span>
        ) : null
      }
      actions={
        <>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            <RefreshCw className="size-4" />
            Làm mới
          </button>
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            Điều chỉnh kho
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
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--adm-border)] text-xs text-[var(--adm-text-2)]">
            <span>
              Trang {pagination.page} / {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded border border-[var(--adm-border)] disabled:opacity-40 cursor-pointer">Trước</button>
              <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 rounded border border-[var(--adm-border)] disabled:opacity-40 cursor-pointer">Sau</button>
            </div>
          </div>
        )}
      </div>

      {adjustOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--adm-text-1)]">Điều chỉnh tồn kho thủ công</h2>
              <button type="button" onClick={() => setAdjustOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <form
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
              <input type="number" required min={1} placeholder="ID Sản phẩm (productId)" value={form.productId} onChange={(e) => setForm((s) => ({ ...s, productId: e.target.value }))} className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]" />
              <input type="number" min={1} placeholder="ID Biến thể (tùy chọn)" value={form.variantId} onChange={(e) => setForm((s) => ({ ...s, variantId: e.target.value }))} className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]" />
              <input type="number" required placeholder="Số lượng thay đổi (VD: 10 hoặc -2)" value={form.changeAmount} onChange={(e) => setForm((s) => ({ ...s, changeAmount: e.target.value }))} className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]" />
              <textarea rows={2} required minLength={2} placeholder="Lý do điều chỉnh kho..." value={form.note} onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))} className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setAdjustOpen(false)} className="px-4 py-2 rounded-lg text-sm border border-[var(--adm-border)] cursor-pointer">Hủy</button>
                <button type="submit" disabled={adjustMutation.isPending} className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer">
                  {adjustMutation.isPending ? "Đang lưu..." : "Xác nhận"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
};

export default InventoryManage;
