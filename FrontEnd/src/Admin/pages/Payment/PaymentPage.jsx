import React, { useState, useCallback, useMemo } from "react";
import { DollarSign, Download } from "lucide-react";
import {
  deletePayment,
  completePayment,
  refundPayment,
} from "../../../api/paymentApi";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";
import AdminPageShell from "../../components/AdminPageShell";
import { Button } from "../../../components/UI";
import { exportPaymentsCsv } from "./components/paymentConstants";
import PaymentSummaryCards from "./components/PaymentSummaryCards";
import PaymentFiltersBar from "./components/PaymentFiltersBar";
import PaymentTable from "./components/PaymentTable";
import PaymentModals from "./components/PaymentModals";
import { usePaginatedFilters } from "../../../features/shared/hooks/usePaginatedFilters";
import { useModalState } from "../../../features/shared/hooks/useModalState";
import {
  usePaymentsListQuery,
  usePaymentSummaryQuery,
  useInvalidatePayments,
} from "../../../features/shared/queries/paymentQueries";

const INITIAL_FILTERS = {
  status: "all",
  method: "all",
  startDate: "",
  endDate: "",
};

const PaymentPage = () => {
  const {
    filters,
    page,
    setPage,
    searchInput,
    setSearchInput,
    debouncedSearch,
    setFilter,
  } = usePaginatedFilters({
    initialFilters: INITIAL_FILTERS,
    debounceMs: 350,
  });

  const modal = useModalState();
  const [actionLoading, setActionLoading] = useState(false);
  const invalidatePayments = useInvalidatePayments();
  const pageSize = 10;

  const queryParams = useMemo(
    () => ({
      status: filters.status === "all" ? "" : filters.status,
      method: filters.method === "all" ? "" : filters.method,
      page,
      limit: pageSize,
      search: debouncedSearch,
      startDate: filters.startDate,
      endDate: filters.endDate,
    }),
    [filters, page, debouncedSearch],
  );

  const { data: listRes, isLoading, isFetching } = usePaymentsListQuery(queryParams);
  const { data: summary = null } = usePaymentSummaryQuery(
    filters.startDate,
    filters.endDate,
  );

  const payments = listRes?.data || [];
  const totalPages = listRes?.pagination?.totalPages || 1;
  const totalItems = listRes?.pagination?.totalItems || 0;
  const loading = isLoading || isFetching;

  const handleActionClick = useCallback(
    (actionType, paymentId, message) => {
      modal.open("action", { actionType, paymentId, message });
    },
    [modal],
  );

  const confirmAction = useCallback(
    async ({ refundNote = "", transactionCodeInput = "" } = {}) => {
      const payload = modal.payload;
      if (!payload?.actionType) return;

      const actionName =
        payload.actionType === "complete"
          ? "Hoàn tất"
          : payload.actionType === "refund"
            ? "Hoàn tiền"
            : "Xóa";

      setActionLoading(true);
      try {
        let res;
        if (payload.actionType === "refund") {
          res = await refundPayment(payload.paymentId, refundNote);
        } else if (payload.actionType === "complete") {
          res = await completePayment(payload.paymentId, transactionCodeInput);
        } else {
          res = await deletePayment(payload.paymentId);
        }

        if (res && res.errCode === 0) {
          showSuccessToast(`${actionName} thành công.`);
          invalidatePayments();
        } else {
          showErrorToast(res?.errMessage, `${actionName} thất bại.`);
        }
      } catch (error) {
        showErrorToast(error, `${actionName} thất bại do lỗi hệ thống.`);
      } finally {
        setActionLoading(false);
        modal.close();
      }
    },
    [modal, invalidatePayments],
  );

  const actionModal = modal.isOpen("action")
    ? { show: true, ...modal.payload }
    : { show: false };

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <DollarSign className="size-4.5" />
          </span>
          <span>Quản lý thanh toán</span>
        </span>
      }
      subtitle="Theo dõi dòng tiền & Trạng thái giao dịch"
      actions={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => exportPaymentsCsv(payments)}
          icon={<Download className="size-3.5" />}
          className="font-black uppercase tracking-wider text-xs print:hidden"
        >
          Xuất CSV
        </Button>
      }
      className="print:p-0"
    >
      <PaymentSummaryCards summary={summary} />

      <PaymentFiltersBar
        startDate={filters.startDate}
        endDate={filters.endDate}
        onStartDateChange={(val) => setFilter("startDate", val)}
        onEndDateChange={(val) => setFilter("endDate", val)}
        filterStatus={filters.status}
        onFilterStatusChange={(val) => setFilter("status", val)}
        filterMethod={filters.method}
        onFilterMethodChange={(val) => setFilter("method", val)}
        searchTerm={searchInput}
        onSearchTermChange={setSearchInput}
        onApplyFilters={() => {
          setPage(1);
          invalidatePayments();
        }}
      />

      <div className="bg-white dark:bg-dark-surface rounded-[40px] border border-slate-100 dark:border-dark-border shadow-soft overflow-hidden print:shadow-none print:border-none">
        <PaymentTable
          payments={payments}
          loading={loading}
          onSelectPayment={(p) => modal.open("detail", p)}
          onCompletePayment={(id) =>
            handleActionClick("complete", id, "Xác nhận đã nhận tiền?")
          }
          onRefundPayment={(id) =>
            handleActionClick("refund", id, "Hoàn tiền cho khách?")
          }
          onDeletePayment={(id) =>
            handleActionClick("delete", id, "Xóa vĩnh viễn?")
          }
        />

        <div className="p-8 border-t border-slate-50 dark:border-dark-border bg-slate-50/30 dark:bg-dark-bg/30 flex justify-between items-center print:hidden">
          <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
            Trang {page} của {totalPages} — {totalItems} Giao dịch
          </p>
          <AppPagination
            page={page}
            totalPages={totalPages}
            loading={loading}
            onPageChange={setPage}
          />
        </div>
      </div>

      <PaymentModals
        selectedPayment={modal.isOpen("detail") ? modal.payload : null}
        onCloseDetail={modal.close}
        onRefundFromDetail={(id) =>
          handleActionClick("refund", id, "Xác nhận hoàn tiền cho giao dịch này?")
        }
        actionModal={actionModal}
        onCloseActionModal={modal.close}
        onConfirmAction={confirmAction}
        isRefundAction={actionModal.actionType === "refund"}
        isCompleteAction={actionModal.actionType === "complete"}
        actionLoading={actionLoading}
      />
    </AdminPageShell>
  );
};

export default PaymentPage;
