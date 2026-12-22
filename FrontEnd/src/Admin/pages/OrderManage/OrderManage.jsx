import React from "react";
import { ShoppingCart, Search, RefreshCw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AlertBanner } from "../../../components/ui";
import AppPagination from "../../../components/Pagination/Pagination";
import AdminOrderDetailModal from "./AdminOrderDetailModal";
import AdminPageShell from "../../components/AdminPageShell";
import { useAdminOrders } from "./hooks/useAdminOrders";
import OrderStatsHeader from "./components/OrderStatsHeader";
import OrderFiltersBar from "./components/OrderFiltersBar";
import OrderDesktopTable from "./components/OrderDesktopTable";
import OrderMobileList from "./components/OrderMobileList";
import OrderStatusModal from "./components/OrderStatusModal";
import OrderBulkActionsBar from "./components/OrderBulkActionsBar";
import OrderBulkStatusModal from "./components/OrderBulkStatusModal";
import OrderActionModals from "./components/OrderActionModals";

const OrderManage = () => {
  const { t } = useTranslation("admin");
  const {
    orders,
    selectedDetailOrder,
    setSelectedDetailOrder,
    confirmModal,
    setConfirmModal,
    statusModal,
    setStatusModal,
    bulkStatusModal,
    setBulkStatusModal,
    selectedOrders,
    selectedCount,
    allSelected,
    someSelected,
    isSelected,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    loading,
    isFetching,
    isError,
    errorMessage,
    loadingId,
    isUpdating,
    isBulkUpdating,
    isDeleting,
    page,
    totalPages,
    searchTerm,
    setSearchTerm,
    activeTab,
    startDate,
    endDate,
    summaryStats,
    handleTabChange,
    handleDateChange,
    clearDateRange,
    fetchOrders,
    openStatusModal,
    closeStatusModal,
    handleConfirmStatusModal,
    openBulkStatusModal,
    closeBulkStatusModal,
    handleConfirmBulkStatus,
    openConfirmModal,
    closeConfirmModal,
    handleConfirmModalAction,
  } = useAdminOrders();

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ShoppingCart className="size-4.5" />
          </span>
          <span>{t("orders.title")}</span>
        </span>
      }
      subtitle={t("orders.subtitle")}
      actions={
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64 lg:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)] size-3.5" />
            <input
              type="text"
              placeholder={t("orders.searchPlaceholder")}
              className="w-full h-9 bg-[var(--adm-surface-1)] border border-[var(--adm-border)] rounded-lg pl-9 pr-8 text-xs font-semibold focus:border-[var(--adm-accent)] transition-all outline-none text-[var(--adm-text-1)]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label={t("common:actions.clear", "Xóa tìm kiếm")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] cursor-pointer"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => fetchOrders(1, searchTerm, activeTab)}
            title={t("orders.refresh")}
            aria-label={t("orders.refresh")}
            className="size-9 bg-[var(--adm-surface-1)] border border-[var(--adm-border)] text-[var(--adm-text-2)] rounded-lg flex items-center justify-center hover:text-[var(--adm-accent)] hover:border-[var(--adm-accent-border)] transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className={`size-3.5 ${loading || isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      }
      className="text-slate-800 dark:text-dark-text-primary"
    >
      {isError && (
        <AlertBanner
          variant="error"
          message={errorMessage || t("orders.loadError", "Không thể tải danh sách đơn hàng.")}
          onRetry={() => fetchOrders(page, searchTerm, activeTab)}
        />
      )}

      <OrderStatsHeader summaryStats={summaryStats} />

      <OrderFiltersBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        startDate={startDate}
        endDate={endDate}
        onDateChange={handleDateChange}
        onClearDateRange={clearDateRange}
      />

      <OrderBulkActionsBar
        selectedCount={selectedCount}
        onOpenBulkModal={openBulkStatusModal}
        onClearSelection={clearSelection}
      />

      <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-100 dark:border-dark-border shadow-2xs overflow-hidden">
        <OrderDesktopTable
          orders={orders}
          loading={loading}
          loadingId={loadingId}
          isSelected={isSelected}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          allSelected={allSelected}
          someSelected={someSelected}
          onSelectDetail={setSelectedDetailOrder}
          onOpenStatusModal={openStatusModal}
          onOpenConfirmModal={openConfirmModal}
        />

        <OrderMobileList
          orders={orders}
          loading={loading}
          isSelected={isSelected}
          onToggleSelect={toggleSelect}
          onToggleSelectAll={toggleSelectAll}
          allSelected={allSelected}
          onSelectDetail={setSelectedDetailOrder}
          onOpenStatusModal={openStatusModal}
          onOpenConfirmModal={openConfirmModal}
        />

        <div className="p-4 sm:p-6 border-t border-slate-100 dark:border-dark-border bg-slate-50/50 dark:bg-dark-bg/40 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs font-bold text-slate-400 dark:text-dark-text-secondary">
            {t("orders.pageOf", { page, totalPages })}
          </p>
          <AppPagination
            page={page}
            totalPages={totalPages}
            onPageChange={(p) => fetchOrders(p, searchTerm, activeTab)}
          />
        </div>
      </div>

      <OrderStatusModal
        statusModal={statusModal}
        setStatusModal={setStatusModal}
        isUpdating={isUpdating}
        onClose={closeStatusModal}
        onConfirm={handleConfirmStatusModal}
      />

      <OrderBulkStatusModal
        bulkStatusModal={bulkStatusModal}
        setBulkStatusModal={setBulkStatusModal}
        selectedOrders={selectedOrders}
        isUpdating={isBulkUpdating}
        onClose={closeBulkStatusModal}
        onConfirm={handleConfirmBulkStatus}
      />

      <OrderActionModals
        confirmModal={confirmModal}
        setConfirmModal={setConfirmModal}
        isDeleting={isDeleting}
        onClose={closeConfirmModal}
        onConfirmAction={handleConfirmModalAction}
      />

      <AdminOrderDetailModal
        order={selectedDetailOrder}
        isOpen={Boolean(selectedDetailOrder)}
        onClose={() => setSelectedDetailOrder(null)}
        onOrderUpdated={() => fetchOrders(page, searchTerm, activeTab)}
      />
    </AdminPageShell>
  );
};

export default OrderManage;
