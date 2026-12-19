import { Plus as FiPlus, Pencil as FiEdit2, Trash2 as FiTrash2 } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/ui";
import { DataTable, RoleGate } from "../../components/shared";
import AdminPageShell from "./AdminPageShell";
import { BrandLoader } from "../../components/Loading";

/**
 * Generic Table component for Admin Management pages
 * Built on shared DataTable + AdminPageShell.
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
      <div className="flex items-center justify-end gap-1.5 opacity-100 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={() => onEditClick?.(item)}
          className="size-10 sm:size-8 text-primary dark:text-blue-400 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg sm:rounded-md hover:border-primary transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("actions.edit")}
          aria-label={t("actions.edit")}
        >
          <FiEdit2 className="size-4 sm:size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteClick?.(item)}
          className="size-10 sm:size-8 text-rose-600 dark:text-rose-400 bg-white dark:bg-dark-card border border-rose-200 dark:border-rose-900/50 rounded-lg sm:rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("actions.delete")}
          aria-label={t("actions.delete")}
        >
          <FiTrash2 className="size-4 sm:size-3.5" />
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
      className="shrink-0 h-10 sm:h-9 px-3.5 rounded-md text-xs font-semibold"
    >
      {addLabel || t("actions.add")}
    </Button>
  ) : null;

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2">
          {Icon && (
            <span className="size-8 rounded-md bg-primary text-white flex items-center justify-center shrink-0">
              {React.isValidElement(Icon) ? Icon : <Icon className="size-4" />}
            </span>
          )}
          <span className="truncate">{title}</span>
        </span>
      }
      subtitle={subtitle}
      stats={headerExtra}
      actions={
        allowedMutationRoles && addButton ? (
          <RoleGate allowedRoles={allowedMutationRoles}>{addButton}</RoleGate>
        ) : (
          addButton
        )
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
    </AdminPageShell>
  );
};

export default GenericAdminTable;
