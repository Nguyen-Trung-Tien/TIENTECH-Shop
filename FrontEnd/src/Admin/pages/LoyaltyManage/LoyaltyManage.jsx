import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { Award, Plus, Pencil, Trash2, RefreshCw, SlidersHorizontal, Ticket } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import { voucherApi } from "../../../api/voucherApi";
import { getAllUsersApi } from "../../../api/userApi";
import { useDialog } from "../../../context/useDialog";
import {
  listLoyaltyRewardsApi,
  createLoyaltyRewardApi,
  updateLoyaltyRewardApi,
  deleteLoyaltyRewardApi,
  adjustLoyaltyPointsApi,
} from "../../../features/loyalty/loyaltyApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";

const PAGE_SIZE = 9;
const EMPTY_REWARD_FORM = {
  title: "",
  description: "",
  pointsCost: 100,
  stock: 50,
  voucherId: "",
  isActive: true,
};

const LoyaltyManage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_REWARD_FORM);
  const [page, setPage] = useState(1);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ userId: "", points: "", reason: "" });

  const { data: voucherOptions = [], isLoading: loadingVouchers } = useQuery({
    queryKey: ["admin-loyalty-voucher-options"],
    enabled: modalOpen,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await voucherApi.getAll(1, 100);
      const payload = res?.data ?? res;
      if (Array.isArray(payload)) return payload;
      if (Array.isArray(payload?.vouchers)) return payload.vouchers;
      if (Array.isArray(payload?.items)) return payload.items;
      return [];
    },
  });

  const { data: userOptions = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["admin-loyalty-user-options"],
    enabled: adjustOpen,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await getAllUsersApi(1, 100);
      const payload = res?.data ?? res;
      return Array.isArray(payload) ? payload : [];
    },
  });

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-loyalty-rewards"],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await listLoyaltyRewardsApi({ all: true });
      return res?.data ?? res ?? [];
    },
  });

  const rewards = Array.isArray(data) ? data : [];
  const totalPages = Math.max(1, Math.ceil(rewards.length / PAGE_SIZE));
  const pagedRewards = rewards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        pointsCost: Number(form.pointsCost),
        stock: Number(form.stock),
        voucherId: form.voucherId ? Number(form.voucherId) : null,
        isActive: Boolean(form.isActive),
      };
      return editingId ? updateLoyaltyRewardApi(editingId, payload) : createLoyaltyRewardApi(payload);
    },
    onSuccess: (res) => {
      const saved = res?.data ?? res;
      showSuccessToast(
        editingId
          ? "Đã cập nhật phần thưởng Loyalty."
          : t("loyalty.createSuccess", "Đã tạo quà đổi điểm."),
      );
      if (saved && typeof saved === "object" && saved.id) {
        queryClient.setQueryData(["admin-loyalty-rewards"], (old) => {
          const list = Array.isArray(old) ? old : [];
          return editingId
            ? list.map((r) => (r.id === saved.id ? { ...r, ...saved } : r))
            : [saved, ...list];
        });
      }
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_REWARD_FORM);
    },
    onError: (err) =>
      showErrorToast(err, t("loyalty.createError", "Không thể lưu quà đổi điểm.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteLoyaltyRewardApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("loyalty.deleteSuccess", "Đã xóa quà đổi điểm."));
      queryClient.setQueryData(["admin-loyalty-rewards"], (old) =>
        Array.isArray(old) ? old.filter((r) => r.id !== id) : old,
      );
    },
    onError: (err) =>
      showErrorToast(err, t("loyalty.deleteError", "Không thể xóa quà đổi điểm.")),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      adjustLoyaltyPointsApi({
        userId: Number(adjustForm.userId),
        points: Number(adjustForm.points),
        reason: adjustForm.reason.trim() || undefined,
      }),
    onSuccess: () => {
      showSuccessToast("Đã điều chỉnh điểm thành viên thành công.");
      setAdjustOpen(false);
      setAdjustForm({ userId: "", points: "", reason: "" });
    },
    onError: (err) => showErrorToast(err, "Không thể điều chỉnh điểm thành viên."),
  });

  const handleDeleteReward = async (reward) => {
    await confirm({
      title: "Xóa phần thưởng Loyalty?",
      message: `Xác nhận xóa phần thưởng "${reward.title}".`,
      confirmText: "Xóa",
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(reward.id),
    });
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_REWARD_FORM);
    setModalOpen(true);
  };

  const openEdit = (r) => {
    setEditingId(r.id);
    setForm({
      title: r.title || "",
      description: r.description || "",
      pointsCost: r.pointsCost ?? 100,
      stock: r.stock ?? 0,
      voucherId: r.voucherId ?? "",
      isActive: r.isActive !== false,
    });
    setModalOpen(true);
  };

  return (
    <AdminPageShell
      title={t("loyalty.title", "Quản lý đổi thưởng Loyalty")}
      subtitle={t("loyalty.subtitle", "Cấu hình danh mục voucher, quà tặng thành viên và điều chỉnh điểm tích lũy thủ công (có ghi Audit Log).")}
      actions={
        <>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("commonActions.loading") : t("commonActions.refresh")}
          </button>
          <button
            type="button"
            onClick={() => setAdjustOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
          >
            <SlidersHorizontal className="size-4" />
            Điều chỉnh điểm
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("loyalty.addBtn", "Thêm quà")}
          </button>
        </>
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)] animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-[var(--adm-surface-1)] p-8 text-center space-y-3">
          <p className="text-sm text-rose-500">{t("loyalty.loadError", "Không thể tải danh mục đổi thưởng.")}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
          >
            {t("attributes.retry", "Thử lại")}
          </button>
        </div>
      ) : rewards.length === 0 ? (
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-12 text-center space-y-2">
          <Award className="size-10 mx-auto text-[var(--adm-text-3)]" />
          <p className="text-sm text-[var(--adm-text-2)]">{t("loyalty.empty", "Chưa có phần thưởng nào.")}</p>
        </div>
      ) : (
        <Motion.div
          variants={FADE_UP_VARIANTS}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {pagedRewards.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-bold text-[var(--adm-text-1)] truncate">{r.title}</h2>
                    <span
                      className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        r.isActive !== false
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-slate-500/15 text-slate-500"
                      }`}
                    >
                      {r.isActive !== false ? "Đang mở đổi" : "Đang ẩn"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      aria-label="Chỉnh sửa phần thưởng"
                      className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] text-blue-600 cursor-pointer"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => handleDeleteReward(r)}
                      aria-label="Xóa phần thưởng"
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
                {r.description && (
                  <p className="text-xs text-[var(--adm-text-2)] leading-relaxed break-words">{r.description}</p>
                )}
                {(r.voucher?.code || r.voucherId) && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--adm-accent)]">
                    <Ticket className="size-3" />
                    Voucher: {r.voucher?.code || `#${r.voucherId}`}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between text-sm pt-3 border-t border-[var(--adm-border)]">
                <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {Number(r.pointsCost).toLocaleString("vi-VN")} điểm
                </span>
                <span className="text-xs text-[var(--adm-text-3)] tabular-nums">
                  Còn lại: {r.stock} lượt
                </span>
              </div>
            </div>
          ))}
        </Motion.div>
      )}

      <AppPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        loading={isLoading}
        className="flex items-center justify-center gap-2 mt-4"
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Chỉnh sửa phần thưởng" : t("loyalty.addBtn", "Thêm quà")}
        subtitle="Thiết lập quà đổi điểm Loyalty và tùy chọn gắn mã voucher tự động."
        size="md"
        loading={saveMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t("attributes.cancel", "Hủy")}
            </Button>
            <Button type="submit" form="loyalty-reward-form" loading={saveMutation.isPending}>
              {t("attributes.save", "Lưu")}
            </Button>
          </>
        }
      >
        <form
          id="loyalty-reward-form"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3"
        >
          <ModalGuideBanner>
            Nếu liên kết với một <strong>Voucher</strong>, hệ thống sẽ tự sinh mã voucher cá nhân dùng 1 lần khi thành viên đổi thưởng.
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Tên phần thưởng <span className="text-rose-500">*</span>
            </label>
            <input
              required
              minLength={3}
              maxLength={120}
              placeholder="Ví dụ: Voucher giảm 100.000đ"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="3–120 ký tự." value={form.title} minLength={3} maxLength={120} />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Mô tả chi tiết
            </label>
            <textarea
              rows={2}
              maxLength={500}
              placeholder="Điều kiện áp dụng, hạn sử dụng..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta value={form.description} maxLength={500} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                Số điểm đổi <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="number"
                min={1}
                max={1000000}
                value={form.pointsCost}
                onChange={(e) => setForm({ ...form, pointsCost: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
              <FieldMeta helperText="Số nguyên ≥ 1." />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                Số lượng tồn <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="number"
                min={0}
                max={100000}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
              <FieldMeta helperText="0 = tạm hết quà." />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Voucher liên kết (tùy chọn)
            </label>
            <select
              value={form.voucherId}
              onChange={(e) => setForm({ ...form, voucherId: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
            >
              <option value="">
                {loadingVouchers ? "Đang tải voucher..." : "Không liên kết voucher (quà tặng vật lý)"}
              </option>
              {voucherOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.code} — {v.name} (#{v.id})
                </option>
              ))}
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--adm-text-2)] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.isActive)}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Hiển thị và cho phép thành viên đổi thưởng
          </label>
        </form>
      </Modal>

      <Modal
        isOpen={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Điều chỉnh điểm thành viên"
        subtitle="Cộng hoặc trừ điểm Loyalty thủ công có lưu vết giao dịch."
        size="md"
        loading={adjustMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
              {t("attributes.cancel", "Hủy")}
            </Button>
            <Button type="submit" form="loyalty-adjust-form" loading={adjustMutation.isPending}>
              Áp dụng
            </Button>
          </>
        }
      >
        <form
          id="loyalty-adjust-form"
          onSubmit={(e) => {
            e.preventDefault();
            adjustMutation.mutate();
          }}
          className="space-y-3"
        >
          <ModalGuideBanner>
            Nhập số <strong>dương</strong> để cộng điểm (VD: <code>200</code>), số <strong>âm</strong> để trừ điểm (VD: <code>-50</code>). Hạng thành viên sẽ tự tính lại.
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Thành viên <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={adjustForm.userId}
              onChange={(e) => setAdjustForm((s) => ({ ...s, userId: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
            >
              <option value="">
                {loadingUsers ? "Đang tải danh sách thành viên..." : "-- Chọn thành viên --"}
              </option>
              {userOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  #{u.id} — {u.username} ({u.email}) · {u.points ?? 0} điểm
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Số điểm cộng / trừ <span className="text-rose-500">*</span>
            </label>
            <input
              required
              type="number"
              placeholder="Ví dụ: 200 hoặc -50"
              value={adjustForm.points}
              onChange={(e) => setAdjustForm((s) => ({ ...s, points: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Lý do điều chỉnh
            </label>
            <textarea
              rows={2}
              maxLength={300}
              placeholder="Ví dụ: Bồi hoàn sự cố đơn hàng #ORD..."
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm((s) => ({ ...s, reason: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="Tối đa 300 ký tự." value={adjustForm.reason} maxLength={300} />
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default LoyaltyManage;
