import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { Award, Plus, Pencil, Trash2, RefreshCw, SlidersHorizontal, Ticket } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button, Textarea } from "../../../components/ui";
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
  const { t, i18n } = useTranslation("admin");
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
          ? t("loyalty.updateSuccess")
          : t("loyalty.createSuccess"),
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
      showErrorToast(err, t("loyalty.createError")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteLoyaltyRewardApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("loyalty.deleteSuccess"));
      queryClient.setQueryData(["admin-loyalty-rewards"], (old) =>
        Array.isArray(old) ? old.filter((r) => r.id !== id) : old,
      );
    },
    onError: (err) =>
      showErrorToast(err, t("loyalty.deleteError")),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      adjustLoyaltyPointsApi({
        userId: Number(adjustForm.userId),
        points: Number(adjustForm.points),
        reason: adjustForm.reason.trim() || undefined,
      }),
    onSuccess: () => {
      showSuccessToast(t("loyalty.adjustSuccess"));
      setAdjustOpen(false);
      setAdjustForm({ userId: "", points: "", reason: "" });
    },
    onError: (err) => showErrorToast(err, t("loyalty.adjustError")),
  });

  const handleDeleteReward = async (reward) => {
    await confirm({
      title: t("loyalty.deleteTitle"),
      message: t("loyalty.deleteMessage", { title: reward.title }),
      confirmText: t("loyalty.deleteConfirm"),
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
      title={t("loyalty.title")}
      subtitle={t("loyalty.subtitle")}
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
            {t("loyalty.adjustBtn")}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("loyalty.addBtn")}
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
          <p className="text-sm text-rose-500">{t("loyalty.loadError")}</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
          >
            {t("loyalty.retry")}
          </button>
        </div>
      ) : rewards.length === 0 ? (
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-12 text-center space-y-2">
          <Award className="size-10 mx-auto text-[var(--adm-text-3)]" />
          <p className="text-sm text-[var(--adm-text-2)]">{t("loyalty.empty")}</p>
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
                      {r.isActive !== false ? t("loyalty.activeBadge") : t("loyalty.hiddenBadge")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(r)}
                      aria-label={t("loyalty.editAria")}
                      className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] text-blue-600 cursor-pointer"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deleteMutation.isPending}
                      onClick={() => handleDeleteReward(r)}
                      aria-label={t("loyalty.deleteAria")}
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
                    {t("loyalty.voucherPrefix")} {r.voucher?.code || `#${r.voucherId}`}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between text-sm pt-3 border-t border-[var(--adm-border)]">
                <span className="font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {Number(r.pointsCost).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN")} {t("loyalty.pointsSuffix")}
                </span>
                <span className="text-xs text-[var(--adm-text-3)] tabular-nums">
                  {t("loyalty.stockRemaining", { count: r.stock })}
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
        title={editingId ? t("loyalty.editModalTitle") : t("loyalty.addBtn")}
        subtitle={t("loyalty.modalSubtitle")}
        size="md"
        loading={saveMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t("loyalty.cancel")}
            </Button>
            <Button type="submit" form="loyalty-reward-form" loading={saveMutation.isPending}>
              {t("loyalty.save")}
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
            {t("loyalty.rewardGuidePrefix")} <strong>Voucher</strong>{t("loyalty.rewardGuideSuffix")}
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("loyalty.titleLabel")} <span className="text-rose-500">*</span>
            </label>
            <input
              required
              minLength={3}
              maxLength={120}
              placeholder={t("loyalty.titlePlaceholder")}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText={t("loyalty.titleHelper")} value={form.title} minLength={3} maxLength={120} />
          </div>
          <Textarea
            label={t("loyalty.descriptionLabel")}
            rows={4}
            maxLength={500}
            showCount
            placeholder={t("loyalty.descriptionPlaceholder")}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                {t("loyalty.pointsCostLabel")} <span className="text-rose-500">*</span>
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
              <FieldMeta helperText={t("loyalty.pointsCostHelper")} />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                {t("loyalty.stockLabel")} <span className="text-rose-500">*</span>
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
              <FieldMeta helperText={t("loyalty.stockHelper")} />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("loyalty.voucherSelectLabel")}
            </label>
            <select
              value={form.voucherId}
              onChange={(e) => setForm({ ...form, voucherId: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
            >
              <option value="">
                {loadingVouchers ? t("loyalty.loadingVouchers") : t("loyalty.noVoucherOpt")}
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
            {t("loyalty.isActiveLabel")}
          </label>
        </form>
      </Modal>

      <Modal
        isOpen={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title={t("loyalty.adjustModalTitle")}
        subtitle={t("loyalty.adjustModalSubtitle")}
        size="md"
        loading={adjustMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
              {t("loyalty.cancel")}
            </Button>
            <Button type="submit" form="loyalty-adjust-form" loading={adjustMutation.isPending}>
              {t("loyalty.apply")}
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
            {t("loyalty.adjustGuidePrefix")} <strong>{t("loyalty.adjustGuidePos")}</strong> {t("loyalty.adjustGuidePosEx")} <strong>{t("loyalty.adjustGuideNeg")}</strong> {t("loyalty.adjustGuideNegEx")}
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("loyalty.memberLabel")} <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={adjustForm.userId}
              onChange={(e) => setAdjustForm((s) => ({ ...s, userId: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
            >
              <option value="">
                {loadingUsers ? t("loyalty.loadingUsers") : t("loyalty.selectMemberOpt")}
              </option>
              {userOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  #{u.id} — {u.username} ({u.email}) · {u.points ?? 0} {t("loyalty.pointsSuffix")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("loyalty.adjustPointsLabel")} <span className="text-rose-500">*</span>
            </label>
            <input
              required
              type="number"
              placeholder={t("loyalty.adjustPointsPlaceholder")}
              value={adjustForm.points}
              onChange={(e) => setAdjustForm((s) => ({ ...s, points: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
          <Textarea
            label={t("loyalty.adjustReasonLabel")}
            rows={4}
            maxLength={300}
            showCount
            placeholder={t("loyalty.adjustReasonPlaceholder")}
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm((s) => ({ ...s, reason: e.target.value }))}
            suggestionsLabel={t("textareaSuggestions.label")}
            suggestions={t("textareaSuggestions.loyaltyReason", { returnObjects: true })}
            onSelectSuggestion={(val) => setAdjustForm((s) => ({ ...s, reason: val }))}
          />
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default LoyaltyManage;
