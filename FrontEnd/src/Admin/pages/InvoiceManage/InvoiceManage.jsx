import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { ReceiptText, RefreshCw, CheckCircle2, XCircle, ExternalLink, Calendar, Trash2 } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Textarea } from "../../../components/ui";
import { useDialog } from "../../../context/useDialog";
import { listAdminInvoicesApi, issueInvoiceApi, deleteAdminInvoiceApi } from "../../../api/invoiceApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";

const STATUS_META = {
  requested: { labelKey: "invoices.requested", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  issued: { labelKey: "invoices.issued", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  rejected: { labelKey: "invoices.rejected", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const InvoiceManage = () => {
  const { t, i18n } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [actionTarget, setActionTarget] = useState(null);
  const [actionStatus, setActionStatus] = useState("issued");
  const [invoiceUrl, setInvoiceUrl] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-invoices", statusFilter, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await listAdminInvoicesApi({ status: statusFilter, page, limit: 10 });
      return {
        items: res?.data?.items ?? res?.items ?? [],
        pagination: res?.data?.pagination ?? res?.pagination ?? { totalPages: 1 },
      };
    },
  });

  const invoices = Array.isArray(data?.items) ? data.items : [];
  const totalPages = Math.max(1, Number(data?.pagination?.totalPages) || 1);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => issueInvoiceApi(id, payload),
    onSuccess: (res, vars) => {
      const updated = res?.data ?? res;
      showSuccessToast(t("invoices.updateSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-invoices"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return {
          ...old,
          items: old.items.map((inv) =>
            inv.id === vars.id ? { ...inv, ...vars.payload, ...(updated && typeof updated === "object" ? updated : {}) } : inv,
          ),
        };
      });
      setActionTarget(null);
      setInvoiceUrl("");
      setRejectReason("");
    },
    onError: (err) =>
      showErrorToast(err, t("invoices.updateError")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminInvoiceApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("invoices.deleteSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-invoices"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((inv) => inv.id !== id) };
      });
    },
    onError: (err) => {
      const code = err?.response?.data?.error?.code || err?.response?.data?.errMessage;
      showErrorToast(
        code === "INVOICE_ALREADY_ISSUED"
          ? t("invoices.deleteAlreadyIssued")
          : t("invoices.deleteError"),
      );
    },
  });

  const handleDelete = async (inv) => {
    await confirm({
      title: t("invoices.deleteTitle"),
      message: t("invoices.deleteMessage", { company: inv.companyName, taxCode: inv.taxCode }),
      confirmText: t("invoices.deleteConfirm"),
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(inv.id),
    });
  };

  const openActionModal = (inv, nextStatus) => {
    setActionTarget(inv);
    setActionStatus(nextStatus);
    setInvoiceUrl(inv.invoiceUrl || "");
    setRejectReason(inv.rejectReason || "");
  };

  const handleSubmitAction = (e) => {
    e.preventDefault();
    if (!actionTarget) return;
    const trimmedUrl = invoiceUrl.trim();
    const trimmedReason = rejectReason.trim();
    if (actionStatus === "issued" && !trimmedUrl && !actionTarget.invoiceUrl) {
      showErrorToast(t("invoices.pdfUrlRequired"));
      return;
    }
    if (actionStatus === "rejected" && !trimmedReason) {
      showErrorToast(t("invoices.rejectReasonRequired"));
      return;
    }
    const payload = { status: actionStatus };
    if (actionStatus === "issued" && trimmedUrl) {
      payload.invoiceUrl = trimmedUrl;
    }
    if (actionStatus === "rejected") {
      payload.rejectReason = trimmedReason;
    }
    updateMutation.mutate({
      id: actionTarget.id,
      payload,
    });
  };

  return (
    <AdminPageShell
      title={t("invoices.title")}
      subtitle={t("invoices.subtitle")}
      actions={
        <button
          type="button"
          disabled={isFetching}
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          {isFetching ? t("commonActions.loading") : t("commonActions.refresh")}
        </button>
      }
      filters={
        <div className="flex flex-wrap gap-1.5 bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          {[
            { k: "all", label: t("invoices.all") },
            { k: "requested", label: t("invoices.requested") },
            { k: "issued", label: t("invoices.issued") },
            { k: "rejected", label: t("invoices.rejected") },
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
                  : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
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
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-[var(--adm-surface-2)] animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-rose-500">{t("invoices.loadError")}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
            >
              {t("invoices.retry")}
            </button>
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ReceiptText className="size-10 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">{t("invoices.empty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="px-4 py-3">{t("invoices.colOrder")}</th>
                  <th className="px-4 py-3">{t("invoices.colCompany")}</th>
                  <th className="px-4 py-3">{t("invoices.colEmail")}</th>
                  <th className="px-4 py-3">{t("invoices.colStatus")}</th>
                  <th className="px-4 py-3">{t("invoices.colIssueDateNote")}</th>
                  <th className="px-4 py-3 text-right">{t("invoices.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {invoices.map((inv) => {
                  const meta = STATUS_META[inv.status] || STATUS_META.requested;
                  return (
                    <tr key={inv.id} className="hover:bg-[var(--adm-surface-2)]/40">
                      <td className="px-4 py-3 font-mono text-xs text-[var(--adm-text-1)] whitespace-nowrap">
                        {inv.order?.orderCode || `#${inv.orderId}`}
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <p className="font-semibold text-[var(--adm-text-1)]">{inv.companyName}</p>
                        <p className="text-xs font-mono text-[var(--adm-text-3)]">{t("invoices.taxCodePrefix")} {inv.taxCode}</p>
                        {inv.companyAddress && (
                          <p className="text-xs text-[var(--adm-text-2)] mt-0.5 break-words">{inv.companyAddress}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--adm-text-2)]">{inv.invoiceEmail}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${meta.cls}`}>
                          {t(meta.labelKey)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--adm-text-2)] max-w-[220px]">
                        {inv.status === "issued" && (
                          <div className="space-y-1">
                            {inv.issuedAt && (
                              <span className="inline-flex items-center gap-1 text-[var(--adm-text-3)]">
                                <Calendar className="size-3" />
                                {new Date(inv.issuedAt).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN")}
                              </span>
                            )}
                            {inv.invoiceUrl && (
                              <a
                                href={inv.invoiceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--adm-accent)] hover:underline font-semibold"
                              >
                                {t("invoices.viewPdf")} <ExternalLink className="size-3" />
                              </a>
                            )}
                          </div>
                        )}
                        {inv.status === "rejected" && inv.rejectReason && (
                          <p className="text-rose-600 dark:text-rose-400 break-words">{inv.rejectReason}</p>
                        )}
                        {inv.status === "requested" && <span className="text-[var(--adm-text-3)]">{t("invoices.pendingApproval")}</span>}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                        {inv.status === "requested" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openActionModal(inv, "issued")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 cursor-pointer"
                            >
                              <CheckCircle2 className="size-3.5" />
                              {t("invoices.issueBtn")}
                            </button>
                            <button
                              type="button"
                              onClick={() => openActionModal(inv, "rejected")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                            >
                              <XCircle className="size-3.5" />
                              {t("invoices.rejectBtn")}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openActionModal(inv, inv.status)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                          >
                            {t("invoices.updateBtn")}
                          </button>
                        )}
                        {inv.status !== "issued" && (
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(inv)}
                            aria-label={t("invoices.deleteAria")}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 disabled:opacity-40 cursor-pointer align-middle"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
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
        isOpen={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={actionStatus === "issued" ? t("invoices.modalIssueTitle") : t("invoices.modalRejectTitle")}
        subtitle={actionTarget ? `${actionTarget.companyName} • ${t("invoices.taxCodePrefix")} ${actionTarget.taxCode}` : ""}
        size="md"
        loading={updateMutation.isPending}
      >
        <form onSubmit={handleSubmitAction} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--adm-text-2)] mb-1">
              {t("invoices.processingStatus")}
            </label>
            <select
              value={actionStatus}
              onChange={(e) => setActionStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            >
              <option value="issued">{t("invoices.statusIssuedOption")}</option>
              <option value="rejected" disabled={actionTarget?.status === "issued"}>
                {t("invoices.statusRejectedOption")}
              </option>
            </select>
            {actionTarget?.status === "issued" && (
              <p className="mt-1 text-xs text-[var(--adm-text-3)]">
                {t("invoices.issuedOnlyUrlHint")}
              </p>
            )}
          </div>

          {actionStatus === "issued" ? (
            <div>
              <label className="block text-xs font-semibold text-[var(--adm-text-2)] mb-1">
                {t("invoices.pdfUrlLabel")} <span className="text-rose-500">*</span>
              </label>
              <input
                type="url"
                required={!actionTarget?.invoiceUrl}
                value={invoiceUrl}
                onChange={(e) => setInvoiceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          ) : (
            <Textarea
              label={t("invoices.rejectReasonLabel")}
              required
              rows={4}
              maxLength={255}
              showCount
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={t("invoices.rejectReasonPlaceholder")}
              suggestionsLabel={t("textareaSuggestions.label")}
              suggestions={t("textareaSuggestions.invoiceReject", { returnObjects: true })}
              onSelectSuggestion={(val) => setRejectReason(val)}
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setActionTarget(null)}
              className="px-4 py-2 rounded-lg text-sm border border-[var(--adm-border)] text-[var(--adm-text-2)] cursor-pointer"
            >
              {t("invoices.cancel")}
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white disabled:opacity-50 cursor-pointer"
            >
              {updateMutation.isPending ? t("invoices.saving") : t("invoices.confirm")}
            </button>
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default InvoiceManage;
