import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import {
  RefreshCw,
  ShoppingCart,
  CheckCircle2,
  Clock,
  Send,
  BellRing,
  Trash2,
  TicketPercent,
  Search,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  History,
  Gift,
} from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button, Textarea } from "../../../components/ui";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import {
  getAdminLiveAbandonedCartsApi,
  getAdminAbandonedCartsApi,
  runAdminAbandonedCartRemindersApi,
  sendAdminCartReminderApi,
  deleteAdminAbandonedCartLogApi,
} from "../../../api/phase1AdminApi";
import { formatCurrency } from "../../../utils/format";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const IDLE_PRESETS = [
  { hours: 1, labelKey: "admin:abandonedCarts.idle1h" },
  { hours: 2, labelKey: "admin:abandonedCarts.idle2h" },
  { hours: 24, labelKey: "admin:abandonedCarts.idle24h" },
  { hours: 72, labelKey: "admin:abandonedCarts.idle72h" },
];

const VOUCHER_PRESETS = [
  { label: "-5%", type: "percentage", value: 5, minOrderValue: 0, validDays: 3 },
  { label: "-10%", type: "percentage", value: 10, minOrderValue: 500000, validDays: 3 },
  { label: "-50K", type: "fixed", value: 50000, minOrderValue: 300000, validDays: 3 },
  { label: "-100K", type: "fixed", value: 100000, minOrderValue: 1000000, validDays: 3 },
];

const AbandonedCartsPage = () => {
  const { t, i18n } = useTranslation(["features", "admin", "common"]);
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const queryClient = useQueryClient();
  const { confirm } = useDialog();

  const [activeTab, setActiveTab] = useState("live"); // "live" | "logs"
  const [minHours, setMinHours] = useState(1);
  const [liveSearch, setLiveSearch] = useState("");
  const [livePage, setLivePage] = useState(1);
  const [expandedCarts, setExpandedCarts] = useState({});

  const [statusFilter, setStatusFilter] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);

  // Send Reminder + Recovery Voucher Modal
  const [remindTarget, setRemindTarget] = useState(null); // { cartId, user, items?, cartValue? }
  const [customMessage, setCustomMessage] = useState("");
  const [attachVoucher, setAttachVoucher] = useState(true);
  const [voucherForm, setVoucherForm] = useState({
    type: "percentage",
    value: 5,
    minOrderValue: 0,
    validDays: 3,
  });

  const liveQuery = useQuery({
    queryKey: ["admin-abandoned-carts-live", minHours, liveSearch, livePage],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminLiveAbandonedCartsApi({
        page: livePage,
        limit: 12,
        minHours,
        search: liveSearch.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const logsQuery = useQuery({
    queryKey: ["admin-abandoned-carts", statusFilter, logSearch, logPage],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminAbandonedCartsApi({
        page: logPage,
        limit: 20,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: logSearch.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-abandoned-carts-live"] });
    queryClient.invalidateQueries({ queryKey: ["admin-abandoned-carts"] });
  };

  const runRemindersMutation = useMutation({
    mutationFn: () => runAdminAbandonedCartRemindersApi(),
    onSuccess: (res) => {
      const sent = res?.data?.sentCount ?? 0;
      const scanned = res?.data?.scanned ?? 0;
      showSuccessToast(t("admin:abandonedCarts.scanSuccess", { scanned, sent }));
      invalidateAll();
    },
    onError: () => showErrorToast(t("admin:abandonedCarts.scanError")),
  });

  const remindOneMutation = useMutation({
    mutationFn: ({ cartId, payload }) => sendAdminCartReminderApi(cartId, payload),
    onSuccess: (res) => {
      const code = res?.data?.voucherCode;
      showSuccessToast(
        code
          ? t("admin:abandonedCarts.remindSuccessWithVoucher", { code })
          : t("admin:abandonedCarts.remindSuccess"),
      );
      setRemindTarget(null);
      setCustomMessage("");
      invalidateAll();
    },
    onError: (err) => {
      const code =
        err?.response?.data?.error?.code || err?.response?.data?.errMessage;
      if (code === "CART_EMPTY") {
        showErrorToast(t("admin:abandonedCarts.remindCartEmpty"));
        return;
      }
      if (code === "CART_NOT_FOUND") {
        showErrorToast(t("admin:abandonedCarts.remindCartNotFound"));
        return;
      }
      showErrorToast(t("admin:abandonedCarts.remindError"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminAbandonedCartLogApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("admin:abandonedCarts.deleteSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-abandoned-carts"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((row) => row.id !== id) };
      });
      invalidateAll();
    },
    onError: (err) => showErrorToast(err, t("admin:abandonedCarts.deleteError")),
  });

  const handleDelete = async (row) => {
    await confirm({
      title: t("admin:abandonedCarts.deleteTitle"),
      message: t("admin:abandonedCarts.deleteMessage", { cartId: row.cartId }),
      confirmText: t("admin:abandonedCarts.deleteConfirm"),
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(row.id),
    });
  };

  const openRemindModal = (target) => {
    setRemindTarget(target);
    setCustomMessage("");
    setAttachVoucher(true);
    setVoucherForm({ type: "percentage", value: 5, minOrderValue: 0, validDays: 3 });
  };

  const liveItems = liveQuery.data?.items || [];
  const liveSummary = liveQuery.data?.summary || { liveCartsCount: 0, atRiskRevenue: 0 };
  const livePagination = liveQuery.data?.pagination || { page: 1, totalPages: 1 };

  const logItems = logsQuery.data?.items || [];
  const logSummary = logsQuery.data?.summary || {
    totalCount: 0,
    recoveredCount: 0,
    pendingCount: 0,
    recoveryRate: 0,
    recoveredRevenue: 0,
  };
  const logPagination = logsQuery.data?.pagination || { page: 1, totalPages: 1 };

  const isAnyFetching = liveQuery.isFetching || logsQuery.isFetching;

  return (
    <AdminPageShell
      title={t("features:adminAbandonedCarts.title")}
      subtitle={t("features:adminAbandonedCarts.subtitle")}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/vouchers?preset=recovery"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-accent)] hover:bg-[var(--adm-surface-2)] transition-colors"
          >
            <TicketPercent className="size-4" />
            {t("features:adminAbandonedCarts.createRecoveryVoucher")}
          </Link>
          <button
            type="button"
            disabled={runRemindersMutation.isPending}
            onClick={() => runRemindersMutation.mutate()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <BellRing className="size-4" />
            {runRemindersMutation.isPending
              ? t("admin:abandonedCarts.sending")
              : t("features:adminAbandonedCarts.actions.remindAll")}
          </button>
          <button
            type="button"
            disabled={isAnyFetching}
            onClick={() => invalidateAll()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isAnyFetching ? "animate-spin" : ""}`} />
            {isAnyFetching
              ? t("admin:commonActions.loading")
              : t("features:adminAbandonedCarts.refresh")}
          </button>
        </div>
      }
      stats={
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
            <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
              <span>{t("admin:abandonedCarts.kpiAtRiskRevenue")}</span>
              <ShoppingCart className="size-4 text-rose-500" />
            </div>
            <p className="text-lg sm:text-xl font-extrabold font-mono text-rose-600 dark:text-rose-400 tabular-nums truncate">
              {formatCurrency(Number(liveSummary.atRiskRevenue || 0))}
            </p>
            <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
              {t("admin:abandonedCarts.kpiLiveCount", {
                count: liveSummary.liveCartsCount || 0,
              })}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
            <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
              <span>{t("admin:abandonedCarts.filterPending")}</span>
              <Clock className="size-4 text-amber-500" />
            </div>
            <p className="text-2xl font-extrabold font-mono text-[var(--adm-text-1)] tabular-nums">
              {Number(logSummary.pendingCount || 0).toLocaleString(numLocale)}
            </p>
            <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
              {t("features:adminAbandonedCarts.kpi.total")}: {logSummary.totalCount || 0}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
            <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
              <span>{t("features:adminAbandonedCarts.status.recovered")}</span>
              <CheckCircle2 className="size-4 text-emerald-500" />
            </div>
            <p className="text-lg sm:text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums truncate">
              {formatCurrency(Number(logSummary.recoveredRevenue || 0))}
            </p>
            <p className="text-[11px] font-mono text-[var(--adm-text-3)] mt-0.5">
              {logSummary.recoveredCount || 0} {t("admin:abandonedCarts.recoveredOrdersSuffix")}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
            <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
              <span>{t("features:adminAbandonedCarts.kpi.conversion")}</span>
              <TrendingUp className="size-4 text-[var(--adm-accent)]" />
            </div>
            <p className="text-2xl font-extrabold font-mono text-[var(--adm-text-1)] tabular-nums">
              {logSummary.recoveryRate || 0}%
            </p>
          </div>
        </div>
      }
    >
      {/* 2-Tab Navigation */}
      <div
        role="tablist"
        aria-label={t("features:adminAbandonedCarts.title")}
        className="flex items-center gap-1.5 p-1.5 mb-5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] overflow-x-auto"
      >
        {[
          {
            id: "live",
            icon: ShoppingCart,
            label: t("admin:abandonedCarts.tabLive"),
            badge: liveSummary.liveCartsCount || 0,
          },
          {
            id: "logs",
            icon: History,
            label: t("admin:abandonedCarts.tabLogs"),
            badge: logSummary.totalCount || 0,
          },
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
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  isActive ? "bg-white/20 text-white" : "bg-[var(--adm-surface-2)]"
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LIVE ABANDONED CARTS */}
      {activeTab === "live" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
            <div className="flex flex-wrap gap-1.5">
              {IDLE_PRESETS.map((p) => (
                <button
                  key={p.hours}
                  type="button"
                  onClick={() => {
                    setMinHours(p.hours);
                    setLivePage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    minHours === p.hours
                      ? "bg-[var(--adm-accent-solid)] text-white"
                      : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                  }`}
                >
                  {t(p.labelKey)}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
              <input
                type="text"
                value={liveSearch}
                onChange={(e) => {
                  setLiveSearch(e.target.value);
                  setLivePage(1);
                }}
                placeholder={t("admin:abandonedCarts.searchPlaceholder")}
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          </div>

          <Motion.div
            variants={FADE_UP_VARIANTS}
            initial="hidden"
            animate="visible"
            className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip"
          >
            {liveQuery.isLoading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-14 rounded-lg bg-[var(--adm-surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : liveItems.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <ShoppingCart className="size-9 mx-auto text-[var(--adm-text-3)]" />
                <p className="text-sm text-[var(--adm-text-2)]">
                  {t("admin:abandonedCarts.liveEmpty")}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colCustomer")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colItems")}</th>
                      <th className="py-3 px-4 text-right">{t("admin:abandonedCarts.colCartValue")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colIdleTime")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colReminders")}</th>
                      <th className="py-3 px-4 text-right">{t("admin:abandonedCarts.colActions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {liveItems.map((row) => {
                      const isExpanded = Boolean(expandedCarts[row.cartId]);
                      return (
                        <React.Fragment key={row.cartId}>
                          <tr className="hover:bg-[var(--adm-surface-2)]/40">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCarts((prev) => ({
                                      ...prev,
                                      [row.cartId]: !prev[row.cartId],
                                    }))
                                  }
                                  aria-label="Toggle cart items"
                                  className="p-1 rounded hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-3)] cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="size-4" />
                                  ) : (
                                    <ChevronRight className="size-4" />
                                  )}
                                </button>
                                <div>
                                  <p className="font-semibold text-[var(--adm-text-1)]">
                                    {row.user?.username ||
                                      t("admin:abandonedCarts.userFallback", { id: row.userId })}
                                  </p>
                                  <p className="text-xs text-[var(--adm-text-3)]">
                                    {row.user?.email || "—"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                              <span className="font-semibold">
                                {t("admin:abandonedCarts.itemsCountLabel", {
                                  count: row.itemCount,
                                })}
                              </span>
                              {row.items?.[0]?.productName && (
                                <p className="text-[11px] text-[var(--adm-text-3)] truncate max-w-[200px]">
                                  {row.items[0].productName}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                              {formatCurrency(row.cartValue)}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono text-[var(--adm-text-2)] whitespace-nowrap">
                              {t("admin:abandonedCarts.idleHoursAgo", {
                                hours: row.idleHours,
                              })}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              {row.reminderCount > 0 ? (
                                <span className="px-2 py-0.5 rounded-full font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                  {t("admin:abandonedCarts.remindedCount", {
                                    count: row.reminderCount,
                                  })}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                  {t("admin:abandonedCarts.notRemindedYet")}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openRemindModal(row)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
                              >
                                <Gift className="size-3.5" />
                                {t("admin:abandonedCarts.remindWithOfferBtn")}
                              </button>
                            </td>
                          </tr>

                          {isExpanded && Array.isArray(row.items) && row.items.length > 0 && (
                            <tr className="bg-[var(--adm-surface-2)]/30">
                              <td colSpan={6} className="px-6 py-3">
                                <div className="space-y-2">
                                  {row.items.map((it) => (
                                    <div
                                      key={it.id}
                                      className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-xs"
                                    >
                                      <div className="min-w-0">
                                        <p className="font-semibold text-[var(--adm-text-1)] truncate">
                                          {it.productName}
                                        </p>
                                        {it.sku && (
                                          <p className="text-[11px] font-mono text-[var(--adm-text-3)]">
                                            SKU: {it.sku}
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-3 font-mono shrink-0">
                                        <span className="text-[var(--adm-text-3)]">
                                          {formatCurrency(it.unitPrice)} × {it.quantity}
                                        </span>
                                        <span className="font-bold text-[var(--adm-text-1)]">
                                          {formatCurrency(it.lineTotal)}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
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
                page={livePagination.page}
                totalPages={livePagination.totalPages}
                onPageChange={setLivePage}
                loading={liveQuery.isLoading}
                className="flex items-center justify-center gap-2 mt-4"
              />
            </div>
          </Motion.div>
        </div>
      )}

      {/* TAB 2: REMINDER LOGS & RECOVERY */}
      {activeTab === "logs" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
            <div className="flex gap-1.5">
              {[
                { k: "all", label: t("admin:abandonedCarts.filterAll") },
                { k: "pending", label: t("admin:abandonedCarts.filterPending") },
                { k: "recovered", label: t("admin:abandonedCarts.filterRecovered") },
              ].map((s) => (
                <button
                  key={s.k}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s.k);
                    setLogPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    statusFilter === s.k
                      ? "bg-[var(--adm-accent-solid)] text-white"
                      : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]"
                  }`}
                >
                  {s.label}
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
                placeholder={t("admin:abandonedCarts.searchPlaceholder")}
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          </div>

          <Motion.div
            variants={FADE_UP_VARIANTS}
            initial="hidden"
            animate="visible"
            className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip"
          >
            {logsQuery.isLoading ? (
              <div className="p-8 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse"
                  />
                ))}
              </div>
            ) : logsQuery.isError ? (
              <div className="p-10 text-center text-sm text-rose-500">
                {t("admin:abandonedCarts.loadError")}
              </div>
            ) : logItems.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <ShoppingCart className="size-9 mx-auto text-[var(--adm-text-3)]" />
                <p className="text-sm text-[var(--adm-text-2)]">
                  {t("admin:abandonedCarts.empty")}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colCustomer")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colCart")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colStage")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colSentAt")}</th>
                      <th className="py-3 px-4">{t("admin:abandonedCarts.colStatus")}</th>
                      <th className="py-3 px-4 text-right">{t("admin:abandonedCarts.colActions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--adm-border)]">
                    {logItems.map((row) => (
                      <tr key={row.id} className="hover:bg-[var(--adm-surface-2)]/40">
                        <td className="py-3 px-4">
                          <div className="font-medium text-[var(--adm-text-1)]">
                            {row.user?.username ||
                              t("admin:abandonedCarts.userFallback", { id: row.userId })}
                          </div>
                          <div className="text-xs text-[var(--adm-text-3)]">
                            {row.user?.email || "—"}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-[var(--adm-text-2)]">
                          #{row.cartId}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                          {t("admin:abandonedCarts.stageLabel", { stage: row.reminderStage })}
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--adm-text-3)] font-mono">
                          {row.sentAt ? new Date(row.sentAt).toLocaleString(numLocale) : "—"}
                        </td>
                        <td className="py-3 px-4">
                          {row.recoveredOrderId ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="size-3" />
                              {t("admin:abandonedCarts.statusRecovered", {
                                orderId: row.recoveredOrderId,
                              })}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              <Clock className="size-3" />
                              {t("admin:abandonedCarts.statusPending")}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {!row.recoveredOrderId && (
                            <button
                              type="button"
                              onClick={() => openRemindModal(row)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 cursor-pointer"
                            >
                              <Send className="size-3" />
                              {t("admin:abandonedCarts.remindAgain")}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(row)}
                            aria-label={t("admin:abandonedCarts.deleteAria")}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 disabled:opacity-40 cursor-pointer align-middle"
                          >
                            <Trash2 className="size-4" />
                          </button>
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
          </Motion.div>
        </div>
      )}

      {/* SEND REMINDER & RECOVERY VOUCHER MODAL */}
      <Modal
        isOpen={Boolean(remindTarget)}
        onClose={() => setRemindTarget(null)}
        title={t("admin:abandonedCarts.remindModalTitle")}
        subtitle={
          remindTarget
            ? `${remindTarget.user?.username || `#${remindTarget.userId}`} (${remindTarget.user?.email || "—"}) · Cart #${remindTarget.cartId}`
            : ""
        }
        size="md"
        loading={remindOneMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setRemindTarget(null)}>
              {t("admin:commonActions.cancel")}
            </Button>
            <Button
              type="submit"
              form="abandoned-cart-remind-form"
              loading={remindOneMutation.isPending}
            >
              {t("admin:abandonedCarts.sendNowBtn")}
            </Button>
          </>
        }
      >
        <form
          id="abandoned-cart-remind-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!remindTarget) return;
            const payload = {};
            if (customMessage.trim()) payload.customMessage = customMessage.trim();
            if (attachVoucher) {
              payload.voucherConfig = {
                type: voucherForm.type,
                value: Number(voucherForm.value),
                minOrderValue: Number(voucherForm.minOrderValue || 0),
                validDays: Number(voucherForm.validDays || 3),
              };
            }
            remindOneMutation.mutate({ cartId: remindTarget.cartId, payload });
          }}
          className="space-y-4"
        >
          {remindTarget?.cartValue > 0 && (
            <div className="p-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] flex items-center justify-between text-xs">
              <span className="text-[var(--adm-text-2)]">
                {t("admin:abandonedCarts.itemsCountLabel", {
                  count: remindTarget.itemCount || 0,
                })}
              </span>
              <span className="font-mono font-bold text-rose-500">
                {formatCurrency(remindTarget.cartValue)}
              </span>
            </div>
          )}

          <Textarea
            label={t("admin:abandonedCarts.customMessageLabel")}
            rows={3}
            maxLength={500}
            showCount
            placeholder={t("admin:abandonedCarts.customMessagePlaceholder")}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
          />

          <div className="p-3.5 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 space-y-3">
            <label className="flex items-center gap-2.5 text-xs font-bold text-[var(--adm-text-1)] cursor-pointer">
              <input
                type="checkbox"
                checked={attachVoucher}
                onChange={(e) => setAttachVoucher(e.target.checked)}
              />
              <span>{t("admin:abandonedCarts.attachVoucherToggle")}</span>
            </label>

            {attachVoucher && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {VOUCHER_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setVoucherForm({
                          type: p.type,
                          value: p.value,
                          minOrderValue: p.minOrderValue,
                          validDays: p.validDays,
                        })
                      }
                      className="px-2.5 py-1 rounded-md text-xs font-mono font-bold border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-accent)] hover:border-[var(--adm-accent)] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                      {t("admin:abandonedCarts.voucherTypeLabel")}
                    </label>
                    <select
                      value={voucherForm.type}
                      onChange={(e) =>
                        setVoucherForm((prev) => ({ ...prev, type: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
                    >
                      <option value="percentage">%</option>
                      <option value="fixed">VNĐ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                      {t("admin:abandonedCarts.voucherValueLabel")}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={voucherForm.type === "percentage" ? 50 : 5000000}
                      value={voucherForm.value}
                      onChange={(e) =>
                        setVoucherForm((prev) => ({ ...prev, value: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                      {t("admin:abandonedCarts.voucherMinOrderLabel")}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={voucherForm.minOrderValue}
                      onChange={(e) =>
                        setVoucherForm((prev) => ({ ...prev, minOrderValue: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--adm-text-2)] mb-1">
                      {t("admin:abandonedCarts.voucherValidDaysLabel")}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={90}
                      value={voucherForm.validDays}
                      onChange={(e) =>
                        setVoucherForm((prev) => ({ ...prev, validDays: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)]"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default AbandonedCartsPage;
