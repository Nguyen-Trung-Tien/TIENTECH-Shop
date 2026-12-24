import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { RefreshCw, Search, ShieldCheck, Plus, Wrench, History, Trash2 } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button, Textarea } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import {
  getAdminWarrantiesApi,
  registerAdminWarrantyApi,
  updateAdminWarrantyClaimApi,
  deleteAdminWarrantyApi,
} from "../../../api/phase1AdminApi";
import { getAllOrders, getOrderById } from "../../../api/orderApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const STATUS_STYLE = {
  active: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  in_repair: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  replaced: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  expired: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
  void: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
};

const STATUS_KEYS = ["active", "in_repair", "replaced", "expired", "void"];

const WarrantyManage = () => {
  const { t, i18n } = useTranslation(["admin", "features", "common"]);
  const dateLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [registerOpen, setRegisterOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("action") === "create") {
      setRegisterOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("action");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const [regForm, setRegForm] = useState({ orderItemId: "", serialOrImei: "", warrantyMonths: 12 });
  const [orderSearch, setOrderSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");

  const [claimTarget, setClaimTarget] = useState(null);
  const [claimForm, setClaimForm] = useState({ status: "in_repair", note: "", replacementSerial: "" });
  const [historyTarget, setHistoryTarget] = useState(null);

  const { data, isLoading, isFetching, isError, error: warrantiesError, refetch } = useQuery({
    queryKey: ["admin-warranties", statusFilter, search, page],
    placeholderData: keepPreviousData,
    retry: (failureCount, err) => {
      const status = err?.statusCode ?? err?.response?.status;
      return status === 503 && failureCount < 2;
    },
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 4000),
    queryFn: async () => {
      const res = await getAdminWarrantiesApi({
        page,
        limit: 20,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });
      return res?.data ?? res;
    },
  });

  const { data: ordersRes, isFetching: ordersLoading } = useQuery({
    queryKey: ["admin-warranty-orders", orderSearch],
    enabled: registerOpen,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await getAllOrders(1, 30, orderSearch.trim());
      const list = res?.data?.orders || res?.data?.items || res?.orders || res?.data || [];
      return Array.isArray(list) ? list : [];
    },
  });
  const orderOptions = Array.isArray(ordersRes) ? ordersRes : [];

  const { data: selectedOrderDetail, isFetching: orderItemsLoading } = useQuery({
    queryKey: ["admin-warranty-order-detail", selectedOrderId],
    enabled: registerOpen && Boolean(selectedOrderId),
    staleTime: 30_000,
    queryFn: async () => {
      const matched = orderOptions.find((o) => String(o.id) === String(selectedOrderId));
      const embeddedItems = matched?.orderItems || matched?.OrderItems || matched?.items;
      if (Array.isArray(embeddedItems) && embeddedItems.length > 0) {
        return embeddedItems;
      }
      const res = await getOrderById(selectedOrderId);
      const orderObj = res?.data?.order || res?.data || res;
      const items = orderObj?.orderItems || orderObj?.OrderItems || orderObj?.items || [];
      return Array.isArray(items) ? items : [];
    },
  });
  const orderItemOptions = Array.isArray(selectedOrderDetail) ? selectedOrderDetail : [];

  const warrantiesStatus = warrantiesError?.statusCode ?? warrantiesError?.response?.status;
  const warrantiesDetails = warrantiesError?.details || warrantiesError?.response?.data?.error?.details || [];
  const warrantiesComponent = Array.isArray(warrantiesDetails) ? warrantiesDetails[0]?.component : undefined;

  const items = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  const registerMutation = useMutation({
    mutationFn: registerAdminWarrantyApi,
    onSuccess: () => {
      showSuccessToast(t("admin:warranties.toasts.registerSuccess"));
      queryClient.invalidateQueries({ queryKey: ["admin-warranties"] });
      setRegisterOpen(false);
      setRegForm({ orderItemId: "", serialOrImei: "", warrantyMonths: 12 });
      setOrderSearch("");
      setSelectedOrderId("");
    },
    onError: (err) => {
      showErrorToast(err, t("admin:warranties.toasts.registerError"));
    },
  });

  const claimMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminWarrantyClaimApi(id, payload),
    onSuccess: (res, vars) => {
      const updated = res?.data ?? res;
      showSuccessToast(t("admin:warranties.toasts.updateSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-warranties"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((w) =>
            w.id === vars.id ? { ...w, ...(updated && typeof updated === "object" ? updated : { status: vars.payload.status }) } : w,
          ),
        };
      });
      queryClient.invalidateQueries({ queryKey: ["admin-counters"] });
      setClaimTarget(null);
    },
    onError: (err) => {
      showErrorToast(err, t("admin:warranties.toasts.updateError"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminWarrantyApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("admin:warranties.toasts.deleteSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-warranties"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((w) => w.id !== id) };
      });
    },
    onError: (err) => showErrorToast(err, t("admin:warranties.toasts.deleteError")),
  });

  const handleDelete = async (w) => {
    await confirm({
      title: t("admin:warranties.deleteDialog.title"),
      message: t("admin:warranties.deleteDialog.message", { serial: w.serialOrImei }),
      confirmText: t("admin:warranties.deleteDialog.confirm"),
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(w.id),
    });
  };

  return (
    <AdminPageShell
      title={t("features:adminWarranty.title")}
      subtitle={t("features:adminWarranty.subtitle")}
      actions={
        <>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("common:loading") : t("features:adminWarranty.refresh")}
          </button>
          <button
            type="button"
            onClick={() => setRegisterOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("features:adminWarranty.createBtn")}
          </button>
        </>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          <div className="flex flex-wrap gap-1.5">
            {["all", ...STATUS_KEYS].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setStatusFilter(k);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  statusFilter === k
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                }`}
              >
                {t(`admin:warranties.status.${k}`)}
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
              placeholder={t("admin:warranties.searchPlaceholder")}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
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
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-rose-500">
              {warrantiesStatus === 503
                ? warrantiesComponent === "maintenance"
                  ? t("admin:warranties.error503Maintenance")
                  : warrantiesComponent === "auth_database"
                    ? t("admin:warranties.error503AuthDb")
                    : t("admin:warranties.error503Generic")
                : t("admin:warranties.loadError")}
            </p>
            <Button type="button" size="sm" onClick={() => refetch()}>
              {t("admin:warranties.retry")}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShieldCheck className="size-9 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">{t("admin:warranties.empty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="py-3 px-4">{t("admin:warranties.table.serial")}</th>
                  <th className="py-3 px-4">{t("admin:warranties.table.product")}</th>
                  <th className="py-3 px-4">{t("admin:warranties.table.order")}</th>
                  <th className="py-3 px-4">{t("admin:warranties.table.expiresAt")}</th>
                  <th className="py-3 px-4">{t("admin:warranties.table.status")}</th>
                  <th className="py-3 px-4 text-right">{t("admin:warranties.table.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {items.map((w) => {
                  const statusCls = STATUS_STYLE[w.status] || STATUS_STYLE.active;
                  return (
                    <tr key={w.id} className="hover:bg-[var(--adm-surface-2)]/40">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[var(--adm-text-1)]">
                        {w.serialOrImei}
                      </td>
                      <td className="py-3 px-4 text-[var(--adm-text-1)]">{w.product?.name || "—"}</td>
                      <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                        {w.order?.orderCode || `#${w.orderId}`}
                      </td>
                      <td className="py-3 px-4 text-xs text-[var(--adm-text-2)]">
                        {w.expiresAt ? new Date(w.expiresAt).toLocaleDateString(dateLocale) : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${statusCls}`}>
                          {t(`admin:warranties.status.${w.status}`, w.status)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setHistoryTarget(w)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                        >
                          <History className="size-3" />
                          {t("admin:warranties.actions.history")}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClaimTarget(w);
                            setClaimForm({ status: w.status, note: "", replacementSerial: "" });
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] hover:bg-[var(--adm-accent-solid)] hover:text-white cursor-pointer"
                        >
                          <Wrench className="size-3" />
                          {t("admin:warranties.actions.process")}
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => handleDelete(w)}
                          aria-label={t("admin:warranties.actions.deleteAria")}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 disabled:opacity-40 cursor-pointer align-middle"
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
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
            loading={isLoading}
            className="flex items-center justify-center gap-2 mt-4"
          />
        </div>
      </Motion.div>

      <Modal
        isOpen={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title={t("admin:warranties.registerModal.title")}
        subtitle={t("admin:warranties.registerModal.subtitle")}
        size="md"
        loading={registerMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setRegisterOpen(false)}>
              {t("admin:warranties.registerModal.cancel")}
            </Button>
            <Button type="submit" form="warranty-register-form" loading={registerMutation.isPending}>
              {t("admin:warranties.registerModal.submit")}
            </Button>
          </>
        }
      >
        <form
          id="warranty-register-form"
          onSubmit={(e) => {
            e.preventDefault();
            registerMutation.mutate({
              orderItemId: Number(regForm.orderItemId),
              serialOrImei: regForm.serialOrImei.trim(),
              warrantyMonths: Number(regForm.warrantyMonths || 12),
            });
          }}
          className="space-y-3"
        >
          <ModalGuideBanner>
            {t("admin:warranties.registerModal.guidePicker")}
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("admin:warranties.registerModal.searchOrderLabel")}
            </label>
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder={t("admin:warranties.registerModal.searchOrderPlaceholder")}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("admin:warranties.registerModal.orderLabel")} <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedOrderId}
              onChange={(e) => {
                setSelectedOrderId(e.target.value);
                setRegForm((s) => ({ ...s, orderItemId: "" }));
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            >
              <option value="">
                {ordersLoading
                  ? t("common:loading")
                  : t("admin:warranties.registerModal.selectOrderPlaceholder")}
              </option>
              {orderOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {`${o.orderCode || `#${o.id}`} — ${o.receiverName || o.user?.username || "Khách"}`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("admin:warranties.registerModal.orderItemLabel")} <span className="text-rose-500">*</span>
            </label>
            <select
              required
              disabled={!selectedOrderId || orderItemsLoading}
              value={regForm.orderItemId}
              onChange={(e) => setRegForm((s) => ({ ...s, orderItemId: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] disabled:opacity-60"
            >
              <option value="">
                {orderItemsLoading
                  ? t("common:loading")
                  : !selectedOrderId
                    ? t("admin:warranties.registerModal.selectOrderFirst")
                    : orderItemOptions.length === 0
                      ? t("admin:warranties.registerModal.noOrderItems")
                      : t("admin:warranties.registerModal.selectOrderItemPlaceholder")}
              </option>
              {orderItemOptions.map((it) => {
                const productName = it.product?.name || it.productName || `#${it.productId}`;
                const variantLabel = it.variant?.name || it.variantName || "";
                return (
                  <option key={it.id} value={it.id}>
                    {`${productName}${variantLabel ? ` (${variantLabel})` : ""} × ${it.quantity || 1} — ID: ${it.id}`}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("admin:warranties.registerModal.serialLabel")} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={4}
              maxLength={120}
              placeholder={t("admin:warranties.registerModal.serialPlaceholder")}
              value={regForm.serialOrImei}
              onChange={(e) => setRegForm((s) => ({ ...s, serialOrImei: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText={t("admin:warranties.registerModal.serialHelper")} value={regForm.serialOrImei} minLength={4} maxLength={120} />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("admin:warranties.registerModal.monthsLabel")} <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              max={60}
              placeholder="12"
              value={regForm.warrantyMonths}
              onChange={(e) => setRegForm((s) => ({ ...s, warrantyMonths: e.target.value }))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText={t("admin:warranties.registerModal.monthsHelper")} />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(claimTarget)}
        onClose={() => setClaimTarget(null)}
        title={t("admin:warranties.claimModal.title")}
        subtitle={claimTarget?.serialOrImei}
        size="md"
        loading={claimMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setClaimTarget(null)}>
              {t("admin:warranties.claimModal.cancel")}
            </Button>
            <Button type="submit" form="warranty-claim-update-form" loading={claimMutation.isPending}>
              {t("admin:warranties.claimModal.submit")}
            </Button>
          </>
        }
      >
        <form
          id="warranty-claim-update-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!claimTarget) return;
            claimMutation.mutate({ id: claimTarget.id, payload: claimForm });
          }}
          className="space-y-3"
        >
          <select
            value={claimForm.status}
            onChange={(e) => setClaimForm((s) => ({ ...s, status: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
          >
            {STATUS_KEYS.map((k) => (
              <option key={k} value={k}>
                {t(`admin:warranties.status.${k}`)}
              </option>
            ))}
          </select>
          {claimForm.status === "replaced" && (
            <input
              type="text"
              placeholder={t("admin:warranties.claimModal.replacementPlaceholder")}
              value={claimForm.replacementSerial}
              onChange={(e) => setClaimForm((s) => ({ ...s, replacementSerial: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          )}
          <Textarea
            label={
              claimForm.status === "void"
                ? t("admin:warranties.claimModal.voidReasonLabel")
                : t("admin:warranties.claimModal.techNoteLabel")
            }
            required
            minLength={2}
            rows={4}
            placeholder={
              claimForm.status === "void"
                ? t("admin:warranties.claimModal.voidReasonPlaceholder")
                : t("admin:warranties.claimModal.techNotePlaceholder")
            }
            value={claimForm.note}
            onChange={(e) => setClaimForm((s) => ({ ...s, note: e.target.value }))}
            suggestionsLabel={t("admin:textareaSuggestions.label")}
            suggestions={t("admin:textareaSuggestions.warrantyNote", { returnObjects: true })}
            onSelectSuggestion={(val) => setClaimForm((s) => ({ ...s, note: val }))}
          />
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={t("admin:warranties.historyModal.title")}
        subtitle={historyTarget?.serialOrImei}
        size="lg"
      >
        {Array.isArray(historyTarget?.claimHistory) && historyTarget.claimHistory.length > 0 ? (
          <div className="space-y-3">
            {historyTarget.claimHistory.map((entry, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase text-[var(--adm-text-1)]">{entry.action || "UPDATE"}</span>
                  <span className="text-[var(--adm-text-3)]">
                    {entry.at ? new Date(entry.at).toLocaleString(dateLocale) : "—"}
                  </span>
                </div>
                {entry.note && <p className="text-[var(--adm-text-2)] break-words">{entry.note}</p>}
                {entry.replacementSerial && (
                  <p className="font-mono text-[var(--adm-accent)]">
                    {t("admin:warranties.historyModal.replacementPrefix")} {entry.replacementSerial}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[var(--adm-text-2)] text-center py-6">
            {t("admin:warranties.historyModal.empty")}
          </p>
        )}
      </Modal>
    </AdminPageShell>
  );
};

export default WarrantyManage;
