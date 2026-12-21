import {
  Plus as FiPlus,
  Pencil as FiEdit2,
  Trash2 as FiTrash2,
  RefreshCw,
} from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui";
import { DataTable, RoleGate } from "../../components/shared";
import AdminPageShell from "./AdminPageShell";
import { BrandLoader } from "../../components/Loading";

/**
 * Generic Table component for Admin Management pages
 * Modern elevated styling built on shared DataTable + AdminPageShell.
 */
const GenericAdminTable = ({
  title,
  subtitle,
  icon: Icon,
  columns,
  data = [],
  loading,
  isError = false,
  errorMessage,
  onRetry,
  onRefresh,
  isFetching = false,
  actionLoading,
  actionMessage,
  searchTerm,
  onSearchChange,
  onAddClick,
  onEditClick,
  onDeleteClick,
  page,
  totalPages,
  onPageChange,
  addLabel,
  searchPlaceholder,
  renderActions,
  headerExtra,
  extraControls,
  bulkActionsBar,
  renderMobileCard,
  mobileView = "card",
  allowedMutationRoles,
}) => {
  const { t } = useTranslation("common");

  const defaultRenderActions = (item) => {
    const actionButtons = (
      <div className="flex items-center justify-end gap-2 opacity-100 sm:opacity-80 sm:group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => onEditClick?.(item)}
          className="size-10 sm:size-9 text-[var(--adm-text-2)] hover:text-[var(--adm-accent)] bg-[var(--adm-surface-2)] hover:bg-[var(--adm-accent-soft)] border border-[var(--adm-border)] hover:border-[var(--adm-accent-border)] rounded-xl transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("actions.edit")}
          aria-label={t("actions.edit")}
        >
          <FiEdit2 className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteClick?.(item)}
          className="size-10 sm:size-9 text-[var(--adm-text-2)] hover:text-[var(--adm-rose)] bg-[var(--adm-surface-2)] hover:bg-[var(--adm-rose-soft)] border border-[var(--adm-border)] hover:border-[var(--adm-rose)]/30 rounded-xl transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("actions.delete")}
          aria-label={t("actions.delete")}
        >
          <FiTrash2 className="size-4" />
        </button>
      </div>
    );
    return allowedMutationRoles ? (
      <RoleGate allowedRoles={allowedMutationRoles}>{actionButtons}</RoleGate>
    ) : (
      actionButtons
    );
  };

  const addButton = onAddClick ? (
    <Button
      type="button"
      variant="primary"
      onClick={onAddClick}
      icon={FiPlus}
      className="shrink-0 h-9 px-3.5 rounded-lg text-xs sm:text-sm font-semibold adm-btn-primary border-0"
    >
      {addLabel || t("actions.add")}
    </Button>
  ) : null;

  const refreshButton = onRefresh ? (
    <button
      type="button"
      onClick={onRefresh}
      disabled={isFetching}
      title={t("actions.refresh", "Làm mới")}
      aria-label={t("actions.refresh", "Làm mới")}
      className="h-9 px-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] hover:border-[var(--adm-accent-border)] text-xs font-semibold text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
    >
      <RefreshCw
        className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">{t("actions.refresh", "Làm mới")}</span>
    </button>
  ) : null;

  const gatedAddButton =
    allowedMutationRoles && addButton ? (
      <RoleGate allowedRoles={allowedMutationRoles}>{addButton}</RoleGate>
    ) : (
      addButton
    );

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          {Icon && (
            <span className="size-9 rounded-lg adm-btn-primary flex items-center justify-center shrink-0 [&>svg]:size-4.5">
              {React.isValidElement(Icon) ? Icon : <Icon className="size-4.5" />}
            </span>
          )}
          <span className="truncate">{title}</span>
        </span>
      }
      subtitle={subtitle}
      stats={headerExtra}
      actions={
        refreshButton || gatedAddButton ? (
          <div className="flex items-center gap-2 flex-wrap">
            {refreshButton}
            {gatedAddButton}
          </div>
        ) : null
      }
    >
      {actionLoading && (
        <BrandLoader
          fullScreen
          size="md"
          message={actionMessage || t("status.processing")}
        />
      )}

      {bulkActionsBar}

      <div className="adm-panel overflow-hidden">
        <DataTable
          columns={columns}
          data={data}
          isLoading={loading}
          isError={isError}
          errorMessage={errorMessage}
          onRetry={onRetry}
          page={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
          searchValue={searchTerm}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder || t("actions.search")}
          toolbarExtra={extraControls}
          renderActions={renderActions || defaultRenderActions}
          renderMobileCard={renderMobileCard}
          mobileView={mobileView}
          ariaLabel={typeof title === "string" ? title : t("table.dataTableBadge")}
        />
      </div>
    </AdminPageShell>
  );
};

export default GenericAdminTable;
