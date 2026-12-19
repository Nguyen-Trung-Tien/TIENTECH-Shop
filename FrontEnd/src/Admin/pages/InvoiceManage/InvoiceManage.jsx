import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ReceiptText, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { listAdminInvoicesApi, issueInvoiceApi } from "../../../api/invoiceApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";

const InvoiceManage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-invoices", statusFilter, page],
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
    mutationFn: ({ id, status }) => issueInvoiceApi(id, { status }),
    onSuccess: () => {
      showSuccessToast(t("invoices.updateSuccess", "Đã cập nhật trạng thái hóa đơn VAT."));
      queryClient.invalidateQueries({ queryKey: ["admin-invoices"] });
    },
    onError: () => showErrorToast(t("invoices.updateError", "Không thể cập nhật hóa đơn.")),
  });

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ReceiptText className="size-6 text-blue-600 dark:text-blue-400" />
            {t("invoices.title", "Quản lý hóa đơn VAT")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t("invoices.subtitle", "Duyệt yêu cầu xuất hóa đơn điện tử cho đơn hàng doanh nghiệp.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">{t("invoices.all", "Tất cả")}</option>
            <option value="requested">{t("invoices.requested", "Chờ xuất")}</option>
            <option value="issued">{t("invoices.issued", "Đã xuất")}</option>
            <option value="rejected">{t("invoices.rejected", "Từ chối")}</option>
          </select>
          <button type="button" onClick={() => refetch()} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
            <RefreshCw className="size-4" />
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 p-8 text-center space-y-3">
          <p className="text-sm text-rose-500">{t("invoices.loadError", "Không thể tải danh sách hóa đơn.")}</p>
          <button type="button" onClick={() => refetch()} className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer">{t("attributes.retry", "Thử lại")}</button>
        </div>
      ) : invoices.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <ReceiptText className="size-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-500">{t("invoices.empty", "Chưa có yêu cầu xuất hóa đơn VAT nào.")}</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("invoices.colOrder", "Đơn hàng")}</th>
                <th className="px-4 py-3">{t("invoices.colCompany", "Công ty / MST")}</th>
                <th className="px-4 py-3">{t("invoices.colEmail", "Email")}</th>
                <th className="px-4 py-3">{t("invoices.colStatus", "Trạng thái")}</th>
                <th className="px-4 py-3 text-right">{t("invoices.colActions", "Thao tác")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-xs">{inv.order?.orderCode || `#${inv.orderId}`}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">{inv.companyName}</p>
                    <p className="text-xs font-mono text-slate-500">{inv.taxCode}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{inv.invoiceEmail}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${inv.status === "issued" ? "bg-emerald-500/15 text-emerald-600" : inv.status === "rejected" ? "bg-rose-500/15 text-rose-600" : "bg-amber-500/15 text-amber-600"}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {inv.status === "requested" && (
                      <>
                        <button type="button" onClick={() => updateMutation.mutate({ id: inv.id, status: "issued" })} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-emerald-600 cursor-pointer" title="Mark issued">
                          <CheckCircle2 className="size-4" />
                        </button>
                        <button type="button" onClick={() => updateMutation.mutate({ id: inv.id, status: "rejected" })} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-rose-600 cursor-pointer" title="Reject">
                          <XCircle className="size-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AppPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        loading={isLoading}
        className="flex items-center justify-center gap-2 mt-4"
      />
    </div>
  );
};

export default InvoiceManage;
