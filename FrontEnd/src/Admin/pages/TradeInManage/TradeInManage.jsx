import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { RefreshCw, Search, CheckCircle2, Clock, XCircle, ArrowLeftRight, Sparkles, Trash2 } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal } from "../../../components/ui";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";

const PAGE_SIZE = 10;
import {
  getAdminTradeInRequestsApi,
  updateAdminTradeInQuoteApi,
  deleteAdminTradeInApi,
} from "../../../api/phase1AdminApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import { formatCurrency as formatPrice } from "../../../utils/format";

const STATUS_META = {
  pending: { cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  quoted: { cls: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  accepted: { cls: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400" },
  completed: { cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  rejected: { cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const TradeInManage = () => {
  const { t } = useTranslation(["features", "admin", "common"]);
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [offerPrice, setOfferPrice] = useState("");
  const [nextStatus, setNextStatus] = useState("quoted");

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-trade-in", statusFilter, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAdminTradeInRequestsApi({
        page,
        limit: PAGE_SIZE,
        status: statusFilter === "all" ? undefined : statusFilter,
      });
      return res?.data ?? res;
    },
  });

  const rows = Array.isArray(data) ? data : data?.items || [];
  const filteredRows = rows.filter((item) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      String(item.deviceModel || "").toLowerCase().includes(q) ||
      String(item.customerName || "").toLowerCase().includes(q) ||
      String(item.customerPhone || "").toLowerCase().includes(q)
    );
  });
  const serverTotalPages = Number(data?.pagination?.totalPages || 0);
  const totalPages = serverTotalPages > 0 ? serverTotalPages : Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const pagedRows = serverTotalPages > 0 ? filteredRows : filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminTradeInQuoteApi(id, payload),
    onSuccess: (res, vars) => {
      const updated = res?.data ?? res;
      showSuccessToast(t("admin:tradeIn.updateSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-trade-in"] }, (old) => {
        if (!old) return old;
        const patch = (list) =>
          list.map((r) =>
            r.id === vars.id ? { ...r, ...vars.payload, ...(updated && typeof updated === "object" ? updated : {}) } : r,
          );
        if (Array.isArray(old)) return patch(old);
        if (Array.isArray(old.items)) return { ...old, items: patch(old.items) };
        return old;
      });
      queryClient.invalidateQueries({ queryKey: ["admin-counters"] });
      setSelected(null);
    },
    onError: (err) => {
      showErrorToast(err?.response?.data?.errMessage || t("admin:tradeIn.updateError"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminTradeInApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("admin:tradeIn.deleteSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-trade-in"] }, (old) => {
        if (!old) return old;
        if (Array.isArray(old)) return old.filter((r) => r.id !== id);
        if (Array.isArray(old.items)) return { ...old, items: old.items.filter((r) => r.id !== id) };
        return old;
      });
    },
    onError: (err) => showErrorToast(err, t("admin:tradeIn.deleteError")),
  });

  const handleDelete = async (item) => {
    await confirm({
      title: t("admin:tradeIn.deleteTitle"),
      message: t("admin:tradeIn.deleteMessage", { ref: item.requestCode || item.deviceModel, customer: item.customerName }),
      confirmText: t("admin:tradeIn.deleteConfirm"),
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(item.id),
    });
  };

  const openQuoteModal = (item) => {
    setSelected(item);
    setOfferPrice(
      item.finalOfferPrice ?? item.estimatedMaxPrice ?? item.aiEstimatedMax ?? ""
    );
    setNextStatus(item.status === "pending" ? "quoted" : item.status);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!selected) return;
    updateMutation.mutate({
      id: selected.id,
      payload: {
        status: nextStatus,
        finalOfferPrice: offerPrice === "" ? null : Number(offerPrice),
      },
    });
  };

  return (
    <AdminPageShell
      title={t("features:adminTradeIn.title")}
      subtitle={t("features:adminTradeIn.subtitle")}
      actions={
        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] transition-colors disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          {isFetching ? t("admin:commonActions.loading") : t("features:adminTradeIn.refresh")}
        </button>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          <div className="flex flex-wrap gap-1.5">
            {["all", "pending", "quoted", "accepted", "completed", "rejected"].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === key
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                }`}
              >
                {t(`features:adminTradeIn.status.${key}`, key === "all" ? key : t(`admin:tradeIn.status.${key}`))}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin:tradeIn.searchPlaceholder")}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] focus:outline-none focus:ring-2 focus:ring-[var(--adm-accent)]"
            />
          </div>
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
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-[var(--adm-surface-2)] animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-10 text-center space-y-2">
            <XCircle className="size-8 mx-auto text-rose-500" />
            <p className="text-sm font-medium text-[var(--adm-text-1)]">{t("admin:tradeIn.loadError")}</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ArrowLeftRight className="size-9 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm font-medium text-[var(--adm-text-2)]">{t("admin:tradeIn.empty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="py-3 px-4">{t("admin:tradeIn.colCustomer")}</th>
                  <th className="py-3 px-4">{t("admin:tradeIn.colDevice")}</th>
                  <th className="py-3 px-4">{t("admin:tradeIn.colCondition")}</th>
                  <th className="py-3 px-4">{t("admin:tradeIn.colAiEstimate")}</th>
                  <th className="py-3 px-4">{t("admin:tradeIn.colFinalPrice")}</th>
                  <th className="py-3 px-4">{t("admin:tradeIn.colStatus")}</th>
                  <th className="py-3 px-4 text-right">{t("admin:tradeIn.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {pagedRows.map((item) => {
                  const meta = STATUS_META[item.status] || STATUS_META.pending;
                  return (
                    <tr key={item.id} className="hover:bg-[var(--adm-surface-2)]/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[var(--adm-text-1)]">{item.customerName}</div>
                        <div className="text-xs text-[var(--adm-text-3)]">{item.customerPhone}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[var(--adm-text-1)]">{item.deviceModel}</div>
                        <div className="text-xs text-[var(--adm-text-3)]">
                          {item.deviceCategory}
                          {item.storageCapacity ? ` | ${item.storageCapacity}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">{item.conditionGrade}</td>
                      <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                        {item.estimatedMinPrice || item.estimatedMaxPrice || item.aiEstimatedMin || item.aiEstimatedMax
                          ? `${formatPrice(item.estimatedMinPrice ?? item.aiEstimatedMin ?? 0)} – ${formatPrice(item.estimatedMaxPrice ?? item.aiEstimatedMax ?? 0)}`
                          : "—"}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[var(--adm-accent)]">
                        {item.finalOfferPrice != null ? formatPrice(item.finalOfferPrice) : t("admin:tradeIn.notQuoted")}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${meta.cls}`}>
                          {item.status === "completed" ? (
                            <CheckCircle2 className="size-3" />
                          ) : (
                            <Clock className="size-3" />
                          )}
                          {t(`admin:tradeIn.status.${STATUS_META[item.status] ? item.status : "pending"}`)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openQuoteModal(item)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] hover:bg-[var(--adm-accent-solid)] hover:text-white transition-colors cursor-pointer"
                        >
                          {t("admin:tradeIn.quoteBtn")}
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => handleDelete(item)}
                          aria-label={t("admin:tradeIn.deleteAria")}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 transition-colors disabled:opacity-40 cursor-pointer align-middle"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="pb-4">
          <AppPagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </div>
      </Motion.div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={t("admin:tradeIn.modalTitle")}
        subtitle={selected ? `${selected.deviceModel} — ${selected.customerName}` : ""}
        size="md"
        loading={updateMutation.isPending}
      >
        {selected && (
          <div className="space-y-4">
            {selected.conditionNotes && (
              <div className="p-3 rounded-lg bg-[var(--adm-surface-2)] text-xs text-[var(--adm-text-2)]">
                <span className="font-semibold text-[var(--adm-text-1)]">{t("admin:tradeIn.conditionNotesLabel")} </span>
                {selected.conditionNotes}
              </div>
            )}

            {selected.aiAssessment?.reasoning && (
              <div className="p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-xs text-[var(--adm-text-2)] space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-300">
                  <Sparkles className="size-3.5 shrink-0" />
                  <span>{t("admin:tradeIn.aiReportTitle")}</span>
                </div>
                <p className="leading-relaxed break-words">{selected.aiAssessment.reasoning}</p>
              </div>
            )}

            {selected.targetProduct && (
              <div className="p-3 rounded-lg bg-[var(--adm-surface-2)] text-xs flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[var(--adm-text-3)] block">{t("admin:tradeIn.targetProductLabel")}</span>
                  <span className="font-semibold text-[var(--adm-text-1)] truncate block">
                    {selected.targetProduct.name}
                  </span>
                </div>
                {selected.estimatedUpgradeDelta != null && (
                  <div className="text-right shrink-0">
                    <span className="text-[var(--adm-text-3)] block">{t("admin:tradeIn.upgradeDeltaLabel")}</span>
                    <span className="font-bold text-[var(--adm-accent)]">
                      {formatPrice(selected.estimatedUpgradeDelta)}
                    </span>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--adm-text-2)] mb-1.5">
                  {t("admin:tradeIn.statusLabel")}
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
                >
                  {Object.keys(STATUS_META).map((k) => (
                    <option key={k} value={k}>
                      {t(`admin:tradeIn.status.${k}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--adm-text-2)] mb-1.5">
                  {t("admin:tradeIn.finalOfferLabel")}
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder={t("admin:tradeIn.finalOfferPlaceholder")}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                >
                  {t("admin:tradeIn.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] disabled:opacity-50 cursor-pointer"
                >
                  {updateMutation.isPending ? t("admin:tradeIn.saving") : t("admin:tradeIn.saveQuote")}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </AdminPageShell>
  );
};

export default TradeInManage;
