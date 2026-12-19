import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Award, Plus, Trash2, RefreshCw, X } from "lucide-react";
import {
  listLoyaltyRewardsApi,
  createLoyaltyRewardApi,
  deleteLoyaltyRewardApi,
} from "../../../features/loyalty/loyaltyApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";

const PAGE_SIZE = 9;

const LoyaltyManage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", pointsCost: 100, stock: 50, isActive: true });
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-loyalty-rewards"],
    queryFn: async () => {
      const res = await listLoyaltyRewardsApi({ all: true });
      return res?.data ?? res ?? [];
    },
  });

  const rewards = Array.isArray(data) ? data : [];
  const totalPages = Math.max(1, Math.ceil(rewards.length / PAGE_SIZE));
  const pagedRewards = rewards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const createMutation = useMutation({
    mutationFn: () => createLoyaltyRewardApi({ ...form, pointsCost: Number(form.pointsCost), stock: Number(form.stock) }),
    onSuccess: () => {
      showSuccessToast(t("loyalty.createSuccess", "Đã tạo quà đổi điểm."));
      setModalOpen(false);
      setForm({ title: "", description: "", pointsCost: 100, stock: 50, isActive: true });
      queryClient.invalidateQueries({ queryKey: ["admin-loyalty-rewards"] });
    },
    onError: () => showErrorToast(t("loyalty.createError", "Không thể tạo quà đổi điểm.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteLoyaltyRewardApi(id),
    onSuccess: () => {
      showSuccessToast(t("loyalty.deleteSuccess", "Đã xóa quà đổi điểm."));
      queryClient.invalidateQueries({ queryKey: ["admin-loyalty-rewards"] });
    },
    onError: () => showErrorToast(t("loyalty.deleteError", "Không thể xóa quà đổi điểm.")),
  });

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="size-6 text-amber-500" />
            {t("loyalty.title", "Quản lý đổi thưởng Loyalty")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t("loyalty.subtitle", "Cấu hình danh mục voucher và quà tặng cho thành viên.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => refetch()} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
            <RefreshCw className="size-4" />
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer">
            <Plus className="size-4" />
            {t("loyalty.addBtn", "Thêm quà")}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{[1, 2, 3].map((i) => <div key={i} className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <p className="text-sm text-rose-500">{t("loyalty.loadError", "Không thể tải danh mục đổi thưởng.")}</p>
          <button type="button" onClick={() => refetch()} className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer">{t("attributes.retry", "Thử lại")}</button>
        </div>
      ) : rewards.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <Award className="size-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-500">{t("loyalty.empty", "Chưa có phần thưởng nào.")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pagedRewards.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold text-slate-900 dark:text-white">{r.title}</h2>
                <button type="button" onClick={() => deleteMutation.mutate(r.id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 cursor-pointer">
                  <Trash2 className="size-4" />
                </button>
              </div>
              {r.description && <p className="text-xs text-slate-500">{r.description}</p>}
              <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">{r.pointsCost} pts</span>
                <span className="text-xs text-slate-500 tabular-nums">Stock: {r.stock}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <AppPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        loading={isLoading}
        className="flex items-center justify-center gap-2 mt-4"
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">{t("loyalty.addBtn", "Thêm quà")}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(); }} className="space-y-3">
              <input required placeholder={t("loyalty.namePlaceholder", "Tên phần thưởng")} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <textarea rows={2} placeholder={t("loyalty.descPlaceholder", "Mô tả")} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <div className="grid grid-cols-2 gap-3">
                <input required type="number" min="1" value={form.pointsCost} onChange={(e) => setForm({ ...form, pointsCost: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                <input required type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 cursor-pointer">{t("attributes.cancel", "Hủy")}</button>
                <button type="submit" disabled={createMutation.isPending} className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white cursor-pointer">{t("attributes.save", "Lưu")}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyManage;
