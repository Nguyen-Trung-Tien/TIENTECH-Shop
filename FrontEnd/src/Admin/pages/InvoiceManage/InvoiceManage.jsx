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
  requested: { label: "Chờ xuất", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  issued: { label: "Đã xuất", cls: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" },
  rejected: { label: "Từ chối", cls: "bg-rose-500/15 text-rose-600 dark:text-rose-400" },
};

const InvoiceManage = () => {
  const { t } = useTranslation("admin");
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
      showSuccessToast(t("invoices.updateSuccess", "Đã cập nhật trạng thái hóa đơn VAT."));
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
      showErrorToast(err, t("invoices.updateError", "Không thể cập nhật hóa đơn.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminInvoiceApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast("Đã xóa yêu cầu hóa đơn VAT.");
      queryClient.setQueriesData({ queryKey: ["admin-invoices"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((inv) => inv.id !== id) };
      });
    },
    onError: (err) => {
      const code = err?.response?.data?.error?.code || err?.response?.data?.errMessage;
      showErrorToast(
        code === "INVOICE_ALREADY_ISSUED"
          ? "Không thể xóa hóa đơn đã phát hành."
          : "Không thể xóa yêu cầu hóa đơn.",
      );
    },
  });

  const handleDelete = async (inv) => {
    await confirm({
      title: "Xóa yêu cầu hóa đơn VAT?",
      message: `Xác nhận xóa yêu cầu hóa đơn của ${inv.companyName} (MST: ${inv.taxCode}).`,
      confirmText: "Xóa",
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
      showErrorToast("Vui lòng nhập đường dẫn file PDF hóa đơn.");
      return;
    }
    if (actionStatus === "rejected" && !trimmedReason) {
      showErrorToast("Vui lòng nhập lý do từ chối xuất hóa đơn.");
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
      title={t("invoices.title", "Quản lý hóa đơn VAT")}
      subtitle={t("invoices.subtitle", "Duyệt yêu cầu xuất hóa đơn điện tử, gắn link PDF và ghi nhận lý do từ chối cho đơn hàng doanh nghiệp.")}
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
            { k: "all", label: t("invoices.all", "Tất cả") },
            { k: "requested", label: t("invoices.requested", "Chờ xuất") },
            { k: "issued", label: t("invoices.issued", "Đã xuất") },
            { k: "rejected", label: t("invoices.rejected", "Từ chối") },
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
            <p className="text-sm text-rose-500">{t("invoices.loadError", "Không thể tải danh sách hóa đơn.")}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
            >
              {t("attributes.retry", "Thử lại")}
            </button>
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ReceiptText className="size-10 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">{t("invoices.empty", "Chưa có yêu cầu xuất hóa đơn VAT nào.")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                  <th className="px-4 py-3">{t("invoices.colOrder", "Đơn hàng")}</th>
                  <th className="px-4 py-3">{t("invoices.colCompany", "Công ty / MST / Địa chỉ")}</th>
                  <th className="px-4 py-3">{t("invoices.colEmail", "Email")}</th>
                  <th className="px-4 py-3">{t("invoices.colStatus", "Trạng thái")}</th>
                  <th className="px-4 py-3">Ngày phát hành / Ghi chú</th>
                  <th className="px-4 py-3 text-right">{t("invoices.colActions", "Thao tác")}</th>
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
                        <p className="text-xs font-mono text-[var(--adm-text-3)]">MST: {inv.taxCode}</p>
                        {inv.companyAddress && (
                          <p className="text-xs text-[var(--adm-text-2)] mt-0.5 break-words">{inv.companyAddress}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--adm-text-2)]">{inv.invoiceEmail}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${meta.cls}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--adm-text-2)] max-w-[220px]">
                        {inv.status === "issued" && (
                          <div className="space-y-1">
                            {inv.issuedAt && (
                              <span className="inline-flex items-center gap-1 text-[var(--adm-text-3)]">
                                <Calendar className="size-3" />
                                {new Date(inv.issuedAt).toLocaleString("vi-VN")}
                              </span>
                            )}
                            {inv.invoiceUrl && (
                              <a
                                href={inv.invoiceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[var(--adm-accent)] hover:underline font-semibold"
                              >
                                Xem PDF <ExternalLink className="size-3" />
                              </a>
                            )}
                          </div>
                        )}
                        {inv.status === "rejected" && inv.rejectReason && (
                          <p className="text-rose-600 dark:text-rose-400 break-words">{inv.rejectReason}</p>
                        )}
                        {inv.status === "requested" && <span className="text-[var(--adm-text-3)]">Đang chờ duyệt</span>}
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
                              Xuất
                            </button>
                            <button
                              type="button"
                              onClick={() => openActionModal(inv, "rejected")}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                            >
                              <XCircle className="size-3.5" />
                              Từ chối
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openActionModal(inv, inv.status)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-2)] cursor-pointer"
                          >
                            Cập nhật
                          </button>
                        )}
                        {inv.status !== "issued" && (
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(inv)}
                            aria-label="Xóa yêu cầu hóa đơn"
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
        title={actionStatus === "issued" ? "Phát hành hóa đơn VAT" : "Từ chối yêu cầu hóa đơn"}
        subtitle={actionTarget ? `${actionTarget.companyName} • MST: ${actionTarget.taxCode}` : ""}
        size="md"
        loading={updateMutation.isPending}
      >
        <form onSubmit={handleSubmitAction} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--adm-text-2)] mb-1">
              Trạng thái xử lý
            </label>
            <select
              value={actionStatus}
              onChange={(e) => setActionStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            >
              <option value="issued">Đã xuất hóa đơn</option>
              <option value="rejected" disabled={actionTarget?.status === "issued"}>
                Từ chối xuất
              </option>
            </select>
            {actionTarget?.status === "issued" && (
              <p className="mt-1 text-xs text-[var(--adm-text-3)]">
                Hóa đơn đã phát hành chỉ có thể cập nhật đường dẫn file PDF.
              </p>
            )}
          </div>

          {actionStatus === "issued" ? (
            <div>
              <label className="block text-xs font-semibold text-[var(--adm-text-2)] mb-1">
                Đường dẫn file PDF hóa đơn <span className="text-rose-500">*</span>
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
              label={t("invoices.rejectReasonLabel", "Lý do từ chối")}
              required
              rows={4}
              maxLength={255}
              showCount
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={t("invoices.rejectReasonPlaceholder", "Ví dụ: Mã số thuế chưa chính xác hoặc thiếu địa chỉ...")}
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
              Hủy
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white disabled:opacity-50 cursor-pointer"
            >
              {updateMutation.isPending ? "Đang lưu..." : "Xác nhận"}
            </button>
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default InvoiceManage;
