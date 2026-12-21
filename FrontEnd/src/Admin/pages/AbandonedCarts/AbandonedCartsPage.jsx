import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { RefreshCw, ShoppingCart, CheckCircle2, Clock, Send, BellRing, Trash2, TicketPercent } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import {
  getAdminAbandonedCartsApi,
  runAdminAbandonedCartRemindersApi,
  sendAdminCartReminderApi,
  deleteAdminAbandonedCartLogApi,
} from "../../../api/phase1AdminApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const AbandonedCartsPage = () => {
  const { t, i18n } = useTranslation(["features", "admin", "common"]);
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const runRemindersMutation = useMutation({
    mutationFn: () => runAdminAbandonedCartRemindersApi(),
    onSuccess: (res) => {
      const sent = res?.data?.sentCount ?? 0;
      const scanned = res?.data?.scanned ?? 0;
      showSuccessToast(t("admin:abandonedCarts.scanSuccess", { scanned, sent }));
      queryClient.invalidateQueries({ queryKey: ["admin-abandoned-carts"] });
    },
    onError: () => showErrorToast(t("admin:abandonedCarts.scanError")),
  });

  const remindOneMutation = useMutation({
    mutationFn: (cartId) => sendAdminCartReminderApi(cartId),
    onSuccess: () => {
      showSuccessToast(t("admin:abandonedCarts.remindSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-abandoned-carts"] });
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

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-abandoned-carts", statusFilter, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminAbandonedCartsApi({
        page,
        limit: 20,
        status: statusFilter === "all" ? undefined : statusFilter,
      });
      return res?.data ?? res;
    },
  });

  const items = data?.items || [];
  const summary = data?.summary || { totalCount: 0, recoveredCount: 0, pendingCount: 0, recoveryRate: 0 };
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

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
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("admin:commonActions.loading") : t("features:adminAbandonedCarts.refresh")}
          </button>
        </div>
      }
      stats={
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: t("features:adminAbandonedCarts.kpi.total"), value: summary.totalCount },
            { label: t("features:adminAbandonedCarts.kpi.conversion"), value: summary.pendingCount },
            { label: t("features:adminAbandonedCarts.status.recovered"), value: summary.recoveredCount },
            { label: t("features:adminAbandonedCarts.kpi.potentialValue"), value: `${summary.recoveryRate}%` },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)]"
            >
              <p className="text-xs text-[var(--adm-text-3)] font-medium">{stat.label}</p>
              <p className="text-2xl font-bold text-[var(--adm-text-1)] mt-1 tabular-nums">{stat.value}</p>
            </div>
          ))}
        </div>
      }
      filters={
        <div className="flex gap-1.5 bg-[var(--adm-surface-1)] p-3 rounded-xl border border-[var(--adm-border)]">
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
                setPage(1);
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
      }
    >
      <Motion.div
        variants={FADE_UP_VARIANTS}
        initial="hidden"
        animate="visible"
        className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip"
      >
        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-10 text-center text-sm text-rose-500">{t("admin:abandonedCarts.loadError")}</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShoppingCart className="size-9 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">{t("admin:abandonedCarts.empty")}</p>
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
                {items.map((row) => (
                  <tr key={row.id} className="hover:bg-[var(--adm-surface-2)]/40">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[var(--adm-text-1)]">{row.user?.username || t("admin:abandonedCarts.userFallback", { id: row.userId })}</div>
                      <div className="text-xs text-[var(--adm-text-3)]">{row.user?.email || "—"}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--adm-text-2)]">#{row.cartId}</td>
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">{t("admin:abandonedCarts.stageLabel", { stage: row.reminderStage })}</td>
                    <td className="py-3 px-4 text-xs text-[var(--adm-text-3)]">
                      {row.sentAt ? new Date(row.sentAt).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN") : "—"}
                    </td>
                    <td className="py-3 px-4">
                      {row.recoveredOrderId ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="size-3" />
                          {t("admin:abandonedCarts.statusRecovered", { orderId: row.recoveredOrderId })}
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
                          disabled={remindOneMutation.isPending}
                          onClick={() => remindOneMutation.mutate(row.cartId)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 disabled:opacity-40 cursor-pointer"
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
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </div>
      </Motion.div>
    </AdminPageShell>
  );
};

export default AbandonedCartsPage;
