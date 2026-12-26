import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import {
  Award,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  SlidersHorizontal,
  Ticket,
  Users,
  BookOpen,
  Search,
  Tag,
  Gift,
  Sparkles,
  TrendingUp,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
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
  getAdminLoyaltyOverviewApi,
  getAdminLoyaltyTransactionsApi,
} from "../../../features/loyalty/loyaltyApi";
import { calculateRankFromPoints } from "../../../utils/loyaltyHelper";
import { formatCurrency } from "../../../utils/format";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";

const PAGE_SIZE = 9;
const MEMBER_PAGE_SIZE = 10;
const LEDGER_PAGE_SIZE = 12;

const EMPTY_REWARD_FORM = {
  title: "",
  description: "",
  pointsCost: 200,
  stock: 50,
  voucherMode: "quick", // "quick" | "existing" | "none"
  voucherId: "",
  voucherType: "fixed", // "fixed" | "percentage"
  voucherValue: 50000,
  voucherMinOrder: 300000,
  voucherMaxDiscount: 200000,
  voucherValidDays: 90,
  isActive: true,
};

const LEDGER_FILTERS = [
  { id: "all", labelKey: "loyalty.filterAll" },
  { id: "earn", labelKey: "loyalty.filterEarn" },
  { id: "redeem", labelKey: "loyalty.filterRedeem" },
  { id: "adjust", labelKey: "loyalty.filterAdjust" },
  { id: "expire", labelKey: "loyalty.filterExpire" },
];

const QUICK_POINT_DELTAS = [100, 500, 1000, -100, -500];

const LoyaltyManage = () => {
  const { t, i18n } = useTranslation("admin");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const queryClient = useQueryClient();
  const { confirm } = useDialog();

  const [activeTab, setActiveTab] = useState("rewards");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_REWARD_FORM);
  const [page, setPage] = useState(1);

  const [memberSearch, setMemberSearch] = useState("");
  const [memberPage, setMemberPage] = useState(1);

  const [ledgerType, setLedgerType] = useState("all");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerPage, setLedgerPage] = useState(1);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ userId: "", points: "", reason: "" });

  const overviewQuery = useQuery({
    queryKey: ["admin-loyalty-overview"],
    queryFn: async () => {
      const res = await getAdminLoyaltyOverviewApi();
      return res?.data ?? res ?? {};
    },
  });

  const { data: voucherOptions = [], isLoading: loadingVouchers } = useQuery({
    queryKey: ["admin-loyalty-voucher-options"],
    enabled: modalOpen && form.voucherMode === "existing",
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

  const membersQuery = useQuery({
    queryKey: ["admin-loyalty-members", memberPage, memberSearch],
    enabled: activeTab === "members" || (adjustOpen && !selectedMember),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAllUsersApi(memberPage, MEMBER_PAGE_SIZE, memberSearch.trim());
      const items = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.items)
          ? res.data.items
          : Array.isArray(res)
            ? res
            : [];
      const pagination = res?.meta?.pagination ?? res?.pagination ?? {
        totalPages: 1,
        total: items.length,
      };
      return { items, pagination };
    },
  });

  const ledgerQuery = useQuery({
    queryKey: ["admin-loyalty-ledger", ledgerPage, ledgerType, ledgerSearch],
    enabled: activeTab === "ledger",
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = { page: ledgerPage, limit: LEDGER_PAGE_SIZE };
      if (ledgerType !== "all") params.type = ledgerType;
      if (ledgerSearch.trim()) params.search = ledgerSearch.trim();
      const res = await getAdminLoyaltyTransactionsApi(params);
      return {
        items: res?.data?.items ?? res?.items ?? [],
        pagination: res?.data?.pagination ?? res?.pagination ?? { totalPages: 1 },
      };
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
  const overview = overviewQuery.data || {};
  const members = membersQuery.data?.items || [];
  const memberTotalPages = Math.max(
    1,
    Number(membersQuery.data?.pagination?.totalPages) || 1,
  );
  const ledgerItems = ledgerQuery.data?.items || [];
  const ledgerTotalPages = Math.max(
    1,
    Number(ledgerQuery.data?.pagination?.totalPages) || 1,
  );

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-loyalty-rewards"] });
    queryClient.invalidateQueries({ queryKey: ["admin-loyalty-overview"] });
    queryClient.invalidateQueries({ queryKey: ["admin-loyalty-members"] });
    queryClient.invalidateQueries({ queryKey: ["admin-loyalty-ledger"] });
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        pointsCost: Number(form.pointsCost),
        stock: Number(form.stock),
        isActive: Boolean(form.isActive),
      };

      if (form.voucherMode === "quick") {
        payload.voucherId = null;
        payload.voucherConfig = {
          type: form.voucherType,
          value: Number(form.voucherValue),
          minOrderValue: Number(form.voucherMinOrder || 0),
          maxDiscount:
            form.voucherType === "percentage" && form.voucherMaxDiscount
              ? Number(form.voucherMaxDiscount)
              : null,
          validDays: Number(form.voucherValidDays || 90),
        };
      } else if (form.voucherMode === "existing") {
        payload.voucherId = form.voucherId ? Number(form.voucherId) : null;
      } else {
        payload.voucherId = null;
      }

      return editingId
        ? updateLoyaltyRewardApi(editingId, payload)
        : createLoyaltyRewardApi(payload);
    },
    onSuccess: (res) => {
      const saved = res?.data ?? res;
      showSuccessToast(editingId ? t("loyalty.updateSuccess") : t("loyalty.createSuccess"));
      if (saved && typeof saved === "object" && saved.id) {
        queryClient.setQueryData(["admin-loyalty-rewards"], (old) => {
          const list = Array.isArray(old) ? old : [];
          return editingId
            ? list.map((r) => (r.id === saved.id ? { ...r, ...saved } : r))
            : [saved, ...list];
        });
      }
      invalidateAll();
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_REWARD_FORM);
    },
    onError: (err) => showErrorToast(err, t("loyalty.createError")),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }) => updateLoyaltyRewardApi(id, { isActive }),
    onSuccess: () => {
      showSuccessToast(t("loyalty.updateSuccess"));
      invalidateAll();
    },
    onError: (err) => showErrorToast(err, t("loyalty.createError")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteLoyaltyRewardApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("loyalty.deleteSuccess"));
      queryClient.setQueryData(["admin-loyalty-rewards"], (old) =>
        Array.isArray(old) ? old.filter((r) => r.id !== id) : old,
      );
      invalidateAll();
    },
    onError: (err) => showErrorToast(err, t("loyalty.deleteError")),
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
      setSelectedMember(null);
      setAdjustForm({ userId: "", points: "", reason: "" });
      invalidateAll();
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
      voucherMode: r.voucherId ? "existing" : "none",
      voucherId: r.voucherId ?? "",
      voucherType: r.voucher?.type || "fixed",
      voucherValue: Number(r.voucher?.value || 50000),
      voucherMinOrder: Number(r.voucher?.minOrderValue || 0),
      voucherMaxDiscount: Number(r.voucher?.maxDiscount || 200000),
      voucherValidDays: 90,
      isActive: r.isActive !== false,
    });
    setModalOpen(true);
  };

  const openAdjustForMember = (member = null) => {
    setSelectedMember(member);
    setAdjustForm({
      userId: member ? String(member.id) : "",
      points: "",
      reason: "",
    });
    setAdjustOpen(true);
  };

  const formatVoucherSummary = (v) => {
    if (!v) return null;
    const val = Number(v.value || 0);
    if (v.type === "percentage") {
      return t("loyalty.discountPercentLabel", { value: val });
    }
    return t("loyalty.discountFixedLabel", { value: formatCurrency(val) });
  };

  // Preview calculation for Adjust Points Modal
  const resolvedAdjustUser =
    selectedMember ||
    members.find((m) => String(m.id) === String(adjustForm.userId)) ||
    null;
  const currentPts = Number(resolvedAdjustUser?.points ?? 0);
  const deltaPts = Number(adjustForm.points || 0);
  const previewNextPts = Math.max(0, currentPts + (Number.isFinite(deltaPts) ? deltaPts : 0));
  const currentRank = resolvedAdjustUser?.rank || calculateRankFromPoints(currentPts);
  const previewNextRank = calculateRankFromPoints(previewNextPts);

  // Live Preview calculation for Reward Modal
  const selectedExistingVoucher =
    form.voucherMode === "existing"
      ? voucherOptions.find((v) => String(v.id) === String(form.voucherId))
      : null;
  const previewVoucherBadge =
    form.voucherMode === "quick"
      ? form.voucherType === "percentage"
        ? t("loyalty.discountPercentLabel", { value: Number(form.voucherValue || 0) })
        : t("loyalty.discountFixedLabel", { value: formatCurrency(Number(form.voucherValue || 0)) })
      : form.voucherMode === "existing" && selectedExistingVoucher
        ? formatVoucherSummary(selectedExistingVoucher)
        : null;
  const previewMinOrder =
    form.voucherMode === "quick"
      ? Number(form.voucherMinOrder || 0)
      : Number(selectedExistingVoucher?.minOrderValue || 0);

  const txTypeMeta = (type) => {
    switch (type) {
      case "earn":
        return {
          label: t("loyalty.filterEarn"),
          cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
        };
      case "redeem":
        return {
          label: t("loyalty.filterRedeem"),
          cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
        };
      case "adjust":
        return {
          label: t("loyalty.filterAdjust"),
          cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
        };
      case "expire":
        return {
          label: t("loyalty.filterExpire"),
          cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
        };
      default:
        return {
          label: type,
          cls: "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]",
        };
    }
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
            onClick={() => {
              refetch();
              overviewQuery.refetch();
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("commonActions.loading") : t("commonActions.refresh")}
          </button>
          <button
            type="button"
            onClick={() => openAdjustForMember(null)}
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
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("loyalty.kpiActiveRewards")}</span>
            <Gift className="size-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
            {Number(overview.activeRewardsCount ?? 0).toLocaleString(numLocale)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("loyalty.kpiOutOfStock")}</span>
            <AlertCircle className="size-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
            {Number(overview.outOfStockRewardsCount ?? 0).toLocaleString(numLocale)}
            {Number(overview.lowStockRewardsCount ?? 0) > 0 && (
              <span className="ml-2 text-xs font-semibold text-amber-500">
                (+{overview.lowStockRewardsCount} {t("loyalty.kpiLowStockSuffix")})
              </span>
            )}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("loyalty.kpiTotalRedemptions")}</span>
            <Ticket className="size-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
            {Number(overview.totalRedemptions ?? 0).toLocaleString(numLocale)}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
            <span>{t("loyalty.kpiPointsFlow")}</span>
            <TrendingUp className="size-4 text-[var(--adm-accent)]" />
          </div>
          <p className="text-sm font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{Number(overview.totalPointsEarned ?? 0).toLocaleString(numLocale)}
          </p>
          <p className="text-xs font-mono font-semibold tabular-nums text-rose-500">
            -{Number(overview.totalPointsRedeemed ?? 0).toLocaleString(numLocale)}
          </p>
        </div>
      </div>

      {/* 3-Tab Navigation */}
      <div
        role="tablist"
        aria-label={t("loyalty.title")}
        className="flex items-center gap-1.5 p-1.5 mb-5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] overflow-x-auto"
      >
        {[
          { id: "rewards", icon: Gift, label: t("loyalty.tabRewards"), badge: rewards.length },
          { id: "members", icon: Users, label: t("loyalty.tabMembers"), badge: null },
          { id: "ledger", icon: BookOpen, label: t("loyalty.tabLedger"), badge: null },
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
                    isActive ? "bg-white/20 text-white" : "bg-[var(--adm-surface-2)]"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: REWARDS CATALOG */}
      {activeTab === "rewards" && (
        <>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-40 rounded-2xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)] animate-pulse"
                />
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
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-12 text-center space-y-3">
              <Award className="size-10 mx-auto text-[var(--adm-text-3)]" />
              <p className="text-sm text-[var(--adm-text-2)]">{t("loyalty.empty")}</p>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
              >
                <Plus className="size-4" />
                {t("loyalty.addBtn")}
              </button>
            </div>
          ) : (
            <Motion.div
              variants={FADE_UP_VARIANTS}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {pagedRewards.map((r) => {
                const vSummary = formatVoucherSummary(r.voucher);
                const isActive = r.isActive !== false;
                return (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <h2 className="font-bold text-[var(--adm-text-1)] truncate">
                            {r.title}
                          </h2>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                isActive
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-slate-500/15 text-slate-500"
                              }`}
                            >
                              {isActive ? t("loyalty.activeBadge") : t("loyalty.hiddenBadge")}
                            </span>
                            {vSummary && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                <Tag className="size-2.5" />
                                {vSummary}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={toggleActiveMutation.isPending}
                            onClick={() =>
                              toggleActiveMutation.mutate({ id: r.id, isActive: !isActive })
                            }
                            aria-label={isActive ? t("loyalty.hideAria") : t("loyalty.showAria")}
                            title={isActive ? t("loyalty.hideAria") : t("loyalty.showAria")}
                            className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] cursor-pointer"
                          >
                            {isActive ? (
                              <Eye className="size-4" />
                            ) : (
                              <EyeOff className="size-4" />
                            )}
                          </button>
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
                        <p className="text-xs text-[var(--adm-text-2)] leading-relaxed break-words line-clamp-2">
                          {r.description}
                        </p>
                      )}
                      {(r.voucher?.code || r.voucherId) && (
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--adm-text-3)]">
                          <span className="inline-flex items-center gap-1 text-[var(--adm-accent)]">
                            <Ticket className="size-3" />
                            {r.voucher?.code || `#${r.voucherId}`}
                          </span>
                          {Number(r.voucher?.minOrderValue || 0) > 0 && (
                            <span>
                              · {t("loyalty.minOrderShort", {
                                amount: formatCurrency(r.voucher.minOrderValue),
                              })}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm pt-3 border-t border-[var(--adm-border)]">
                      <span className="font-bold font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                        {Number(r.pointsCost).toLocaleString(numLocale)} {t("loyalty.pointsSuffix")}
                      </span>
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          Number(r.stock) <= 0
                            ? "text-rose-500 font-bold"
                            : "text-[var(--adm-text-3)]"
                        }`}
                      >
                        {t("loyalty.stockRemaining", { count: r.stock })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </Motion.div>
          )}

          <AppPagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </>
      )}

      {/* TAB 2: MEMBERS & POINTS ADJUSTMENT */}
      {activeTab === "members" && (
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] overflow-hidden">
          <div className="p-4 border-b border-[var(--adm-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="size-4 text-[var(--adm-text-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => {
                  setMemberSearch(e.target.value);
                  setMemberPage(1);
                }}
                placeholder={t("loyalty.memberSearchPlaceholder")}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
            <p className="text-xs text-[var(--adm-text-3)]">
              {t("loyalty.memberTabHint")}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--adm-surface-2)] text-[11px] uppercase tracking-wider text-[var(--adm-text-3)]">
                <tr>
                  <th className="px-4 py-3">{t("loyalty.colMember")}</th>
                  <th className="px-4 py-3">{t("loyalty.colRank")}</th>
                  <th className="px-4 py-3 text-right">{t("loyalty.colPoints")}</th>
                  <th className="px-4 py-3 text-right">{t("loyalty.colAction")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {membersQuery.isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[var(--adm-text-3)]">
                      {t("loyalty.loadingUsers")}
                    </td>
                  </tr>
                ) : members.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[var(--adm-text-3)]">
                      {t("loyalty.membersEmpty")}
                    </td>
                  </tr>
                ) : (
                  members.map((u) => {
                    const rank = u.rank || calculateRankFromPoints(u.points || 0);
                    return (
                      <tr key={u.id} className="hover:bg-[var(--adm-surface-2)]/50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[var(--adm-text-1)]">
                            {u.username || `#${u.id}`}
                          </p>
                          <p className="text-xs text-[var(--adm-text-3)]">{u.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            {rank}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-[var(--adm-text-1)]">
                          {Number(u.points || 0).toLocaleString(numLocale)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openAdjustForMember(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
                          >
                            <SlidersHorizontal className="size-3.5" />
                            {t("loyalty.adjustBtn")}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-[var(--adm-border)]">
            <AppPagination
              page={memberPage}
              totalPages={memberTotalPages}
              onPageChange={setMemberPage}
              loading={membersQuery.isLoading}
              className="flex items-center justify-center gap-2"
            />
          </div>
        </div>
      )}

      {/* TAB 3: TRANSACTIONS LEDGER */}
      {activeTab === "ledger" && (
        <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] overflow-hidden">
          <div className="p-4 border-b border-[var(--adm-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {LEDGER_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setLedgerType(f.id);
                    setLedgerPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    ledgerType === f.id
                      ? "bg-[var(--adm-accent-solid)] text-white"
                      : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                  }`}
                >
                  {t(f.labelKey)}
                </button>
              ))}
            </div>
            <div className="relative w-full lg:w-72">
              <Search className="size-4 text-[var(--adm-text-3)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={ledgerSearch}
                onChange={(e) => {
                  setLedgerSearch(e.target.value);
                  setLedgerPage(1);
                }}
                placeholder={t("loyalty.ledgerSearchPlaceholder")}
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--adm-surface-2)] text-[11px] uppercase tracking-wider text-[var(--adm-text-3)]">
                <tr>
                  <th className="px-4 py-3">{t("loyalty.colTime")}</th>
                  <th className="px-4 py-3">{t("loyalty.colMember")}</th>
                  <th className="px-4 py-3">{t("loyalty.colType")}</th>
                  <th className="px-4 py-3">{t("loyalty.colDescription")}</th>
                  <th className="px-4 py-3 text-right">{t("loyalty.colDelta")}</th>
                  <th className="px-4 py-3 text-right">{t("loyalty.colBalanceAfter")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {ledgerQuery.isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--adm-text-3)]">
                      {t("commonActions.loading")}
                    </td>
                  </tr>
                ) : ledgerItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--adm-text-3)]">
                      {t("loyalty.ledgerEmpty")}
                    </td>
                  </tr>
                ) : (
                  ledgerItems.map((tx) => {
                    const meta = txTypeMeta(tx.type);
                    const pts = Number(tx.points || 0);
                    return (
                      <tr key={tx.id} className="hover:bg-[var(--adm-surface-2)]/50">
                        <td className="px-4 py-3 text-xs font-mono text-[var(--adm-text-3)] whitespace-nowrap">
                          {new Date(tx.createdAt).toLocaleString(numLocale)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[var(--adm-text-1)]">
                            {tx.user?.username || `#${tx.userId}`}
                          </p>
                          {tx.user?.email && (
                            <p className="text-xs text-[var(--adm-text-3)]">{tx.user.email}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--adm-text-2)] max-w-xs truncate">
                          {tx.description || "—"}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-bold tabular-nums ${
                            pts >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {pts >= 0 ? `+${pts.toLocaleString(numLocale)}` : pts.toLocaleString(numLocale)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--adm-text-2)]">
                          {Number(tx.balanceAfter ?? 0).toLocaleString(numLocale)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-[var(--adm-border)]">
            <AppPagination
              page={ledgerPage}
              totalPages={ledgerTotalPages}
              onPageChange={setLedgerPage}
              loading={ledgerQuery.isLoading}
              className="flex items-center justify-center gap-2"
            />
          </div>
        </div>
      )}

      {/* CREATE / EDIT REWARD MODAL (2-Column with Live Customer Preview) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? t("loyalty.editModalTitle") : t("loyalty.addBtn")}
        subtitle={t("loyalty.modalSubtitle")}
        size="xl"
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
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <form
            id="loyalty-reward-form"
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="lg:col-span-3 space-y-3.5"
          >
            <ModalGuideBanner>
              {t("loyalty.quickVoucherGuide")}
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
              <FieldMeta
                helperText={t("loyalty.titleHelper")}
                value={form.title}
                minLength={3}
                maxLength={120}
              />
            </div>

            <Textarea
              label={t("loyalty.descriptionLabel")}
              rows={3}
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
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] font-mono"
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
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] font-mono"
                />
                <FieldMeta helperText={t("loyalty.stockHelper")} />
              </div>
            </div>

            {/* Voucher Link Mode Selector */}
            <div className="space-y-2.5 pt-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                {t("loyalty.voucherModeLabel")}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "quick", label: t("loyalty.modeQuick") },
                  { id: "existing", label: t("loyalty.modeExisting") },
                  { id: "none", label: t("loyalty.modeNone") },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setForm({ ...form, voucherMode: m.id })}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      form.voucherMode === m.id
                        ? "border-[var(--adm-accent-solid)] bg-[var(--adm-accent-solid)]/10 text-[var(--adm-accent)]"
                        : "border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {form.voucherMode === "quick" && (
                <div className="p-3.5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                        {t("loyalty.voucherTypeLabel")}
                      </label>
                      <select
                        value={form.voucherType}
                        onChange={(e) => setForm({ ...form, voucherType: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
                      >
                        <option value="fixed">{t("loyalty.voucherTypeFixed")}</option>
                        <option value="percentage">{t("loyalty.voucherTypePercent")}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                        {form.voucherType === "percentage"
                          ? t("loyalty.voucherValuePercentLabel")
                          : t("loyalty.voucherValueFixedLabel")}
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        max={form.voucherType === "percentage" ? 100 : 50000000}
                        value={form.voucherValue}
                        onChange={(e) => setForm({ ...form, voucherValue: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                        {t("loyalty.voucherMinOrderLabel")}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={form.voucherMinOrder}
                        onChange={(e) => setForm({ ...form, voucherMinOrder: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                        {t("loyalty.voucherValidDaysLabel")}
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        max={3650}
                        value={form.voucherValidDays}
                        onChange={(e) => setForm({ ...form, voucherValidDays: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] font-mono"
                      />
                    </div>
                  </div>
                  {form.voucherType === "percentage" && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                        {t("loyalty.voucherMaxDiscountLabel")}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={50000}
                        value={form.voucherMaxDiscount}
                        onChange={(e) => setForm({ ...form, voucherMaxDiscount: e.target.value })}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] font-mono"
                      />
                    </div>
                  )}
                </div>
              )}

              {form.voucherMode === "existing" && (
                <div>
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
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--adm-text-2)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={Boolean(form.isActive)}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              {t("loyalty.isActiveLabel")}
            </label>
          </form>

          {/* Live Customer Preview Column */}
          <div className="lg:col-span-2 flex flex-col justify-between rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/50 p-4 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--adm-text-3)]">
                <Sparkles className="size-3.5 text-[var(--adm-accent)]" />
                <span>{t("loyalty.livePreviewTitle")}</span>
              </div>

              <div className="rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)] p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  {previewVoucherBadge ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold font-mono">
                      <Tag className="size-3" />
                      {previewVoucherBadge}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold">
                      <Gift className="size-3" />
                      {t("loyalty.previewGiftTag")}
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-[var(--adm-text-3)]">
                    {t("loyalty.stockRemaining", { count: Number(form.stock || 0) })}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-bold text-[var(--adm-text-1)]">
                    {form.title.trim() || t("loyalty.titlePlaceholder")}
                  </p>
                  <p className="text-xs text-[var(--adm-text-2)] mt-1 line-clamp-2">
                    {form.description.trim() || t("loyalty.descriptionPlaceholder")}
                  </p>
                </div>

                {previewMinOrder > 0 && (
                  <p className="text-[11px] font-mono text-[var(--adm-text-3)]">
                    {t("loyalty.minOrderShort", { amount: formatCurrency(previewMinOrder) })}
                  </p>
                )}

                <div className="pt-3 border-t border-[var(--adm-border)] flex items-center justify-between">
                  <span className="text-base font-extrabold font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                    {Number(form.pointsCost || 0).toLocaleString(numLocale)}{" "}
                    <span className="text-xs">{t("loyalty.pointsSuffix")}</span>
                  </span>
                  <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white">
                    {t("loyalty.previewRedeemBtn")}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[var(--adm-text-3)] leading-relaxed">
              {t("loyalty.livePreviewNote")}
            </p>
          </div>
        </div>
      </Modal>

      {/* ADJUST POINTS MODAL (with Quick Deltas + Live Rank Preview) */}
      <Modal
        isOpen={adjustOpen}
        onClose={() => {
          setAdjustOpen(false);
          setSelectedMember(null);
        }}
        title={t("loyalty.adjustModalTitle")}
        subtitle={t("loyalty.adjustModalSubtitle")}
        size="md"
        loading={adjustMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setAdjustOpen(false);
                setSelectedMember(null);
              }}
            >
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
          className="space-y-3.5"
        >
          <ModalGuideBanner>
            {t("loyalty.adjustGuidePrefix")}{" "}
            <strong>{t("loyalty.adjustGuidePos")}</strong> {t("loyalty.adjustGuidePosEx")}{" "}
            <strong>{t("loyalty.adjustGuideNeg")}</strong> {t("loyalty.adjustGuideNegEx")}
          </ModalGuideBanner>

          {selectedMember ? (
            <div className="p-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[var(--adm-text-1)]">
                  {selectedMember.username} (#{selectedMember.id})
                </p>
                <p className="text-xs text-[var(--adm-text-3)]">{selectedMember.email}</p>
              </div>
              <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                {Number(selectedMember.points || 0).toLocaleString(numLocale)}{" "}
                {t("loyalty.pointsSuffix")}
              </span>
            </div>
          ) : (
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
                  {membersQuery.isLoading ? t("loyalty.loadingUsers") : t("loyalty.selectMemberOpt")}
                </option>
                {members.map((u) => (
                  <option key={u.id} value={u.id}>
                    #{u.id} — {u.username} ({u.email}) · {u.points ?? 0} {t("loyalty.pointsSuffix")}
                  </option>
                ))}
              </select>
            </div>
          )}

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
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] font-mono"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {QUICK_POINT_DELTAS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setAdjustForm((s) => ({ ...s, points: String(d) }))}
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

          {resolvedAdjustUser && adjustForm.points !== "" && (
            <div className="p-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--adm-text-3)]">{t("loyalty.previewPointsFlow")}</span>
                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--adm-text-1)]">
                  <span>{currentPts.toLocaleString(numLocale)}</span>
                  <ArrowRight className="size-3.5 text-[var(--adm-accent)]" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {previewNextPts.toLocaleString(numLocale)}
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--adm-text-3)]">{t("loyalty.previewRankFlow")}</span>
                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-600 dark:text-amber-400">
                  <span>{currentRank}</span>
                  <ArrowRight className="size-3.5 text-[var(--adm-accent)]" />
                  <span>{previewNextRank}</span>
                </span>
              </div>
            </div>
          )}

          <Textarea
            label={t("loyalty.adjustReasonLabel")}
            rows={3}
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
