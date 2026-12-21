import React, { useMemo } from "react";
import { User, Mail, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import GenericAdminTable from "../../components/GenericAdminTable";
import GenericAdminModal from "../../components/GenericAdminModal";
import { ConfirmModal } from "../../../components/ui/Modal";
import MediaThumb from "../../components/MediaThumb";
import { useAdminUsers } from "./hooks/useAdminUsers";
import { getUserStatusDisplay, getUserFormFields } from "./userManageConstants";
import { ROLE_LABELS } from "../../../utils/rbac";

const ROLE_BADGE_STYLES = {
  root: "bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900/50",
  admin: "bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40",
  manager: "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-900/50",
  sales: "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50",
  support: "bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-900/50",
  warehouse: "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50",
  content: "bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-900/50",
  customer: "bg-primary/5 dark:bg-primary/10 text-primary dark:text-primary-light border border-primary/15",
};
import UserMetricsCards from "./components/UserMetricsCards";
import UserFilterToolbar from "./components/UserFilterToolbar";
import UserBulkActionsBar from "./components/UserBulkActionsBar";
import UserActionButtons from "./components/UserActionButtons";
import UserStatusModals from "./components/UserStatusModals";
import UserAuditLogsModal from "./components/UserAuditLogsModal";

const UserManage = () => {
  const { t } = useTranslation(["admin", "common"]);
  const {
    currentUser,
    data: users,
    loading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    saving,
    deleting,
    showModal,
    editingItem: editUser,
    searchTerm,
    setSearchTerm,
    page,
    totalPages,
    totalItems,
    handleShowModal,
    handleCloseModal,
    handleDelete,
    showDeleteModal,
    setShowDeleteModal,
    deletingItem,
    confirmDelete,
    setPage,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    metrics,
    loadingMetrics,
    selectedIds,
    setSelectedIds,
    processing,
    modal,
    handleToggleSelectAll,
    handleToggleSelect,
    handleOpenStatusModal,
    handleConfirmStatusChange,
    handleOpenBulkModal,
    handleConfirmBulkAction,
    handleOpenAuditModal,
    onSaveUser,
  } = useAdminUsers();

  const selectableCount = users.filter((u) => u.id !== currentUser?.id).length;

  const columns = [
    {
      header: (
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={selectableCount > 0 && selectedIds.length === selectableCount}
            onChange={handleToggleSelectAll}
            className="rounded text-primary focus:ring-primary size-4 cursor-pointer"
            title={t("admin:usersUi.selectAllTitle")}
            aria-label={t("admin:usersUi.selectAllTitle")}
          />
        </div>
      ),
      className: "w-10 text-center",
      render: (item) => (
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={selectedIds.includes(item.id)}
            onChange={() => handleToggleSelect(item.id)}
            disabled={currentUser?.id === item.id}
            className="rounded text-primary focus:ring-primary size-4 cursor-pointer disabled:opacity-40"
            aria-label={t("admin:usersUi.selectUserAria", { username: item.username })}
          />
        </div>
      ),
    },
    {
      header: t("admin:usersUi.colMember"),
      render: (item) => (
        <div className="flex items-center gap-2.5 min-w-0">
          <MediaThumb
            src={item.avatar}
            alt={item.username || "User"}
            variant="avatar"
            fallbackType="user"
            fallbackText={item.username}
            className="rounded-full"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p
                className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate"
                title={item.username}
              >
                {item.username}
              </p>
              {currentUser?.id === item.id && (
                <span className="px-1.5 py-0.5 rounded-sm text-[9px] font-bold bg-primary/10 text-primary uppercase">
                  {t("admin:usersUi.youBadge")}
                </span>
              )}
            </div>
            <p className="text-[10px] font-mono text-slate-400 dark:text-dark-text-secondary/70 uppercase whitespace-nowrap">
              ID: {item.id}
            </p>
          </div>
        </div>
      ),
    },
    {
      header: t("admin:usersUi.colContact"),
      render: (item) => (
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary truncate">
            <Mail className="text-primary shrink-0 size-3.5" />
            <span className="truncate">{item.email}</span>
          </div>
          {item.phone && (
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-dark-text-secondary truncate">
              <Phone className="text-primary shrink-0 size-3.5" />
              <span className="truncate">{item.phone}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: t("admin:usersUi.colRank"),
      render: (item) => (
        <span
          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
            item.rank === "Platinum"
              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
              : item.rank === "Gold"
                ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                : "bg-slate-100 dark:bg-dark-bg text-slate-500 dark:text-dark-text-secondary"
          }`}
        >
          {item.rank || t("admin:usersUi.rankBronzeDefault")}
        </span>
      ),
    },
    {
      header: t("admin:usersUi.colRole"),
      render: (item) => {
        const roleKey = String(item.role || "customer").toLowerCase();
        const badgeClass = ROLE_BADGE_STYLES[roleKey] || ROLE_BADGE_STYLES.customer;
        const label = t(`admin:roles.${roleKey}`, ROLE_LABELS[roleKey] || roleKey);
        return (
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider whitespace-nowrap ${badgeClass}`}
          >
            {label}
          </span>
        );
      },
    },
    {
      header: t("admin:usersUi.colStatus"),
      render: (item) => {
        const info = getUserStatusDisplay(item);
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${info.colorClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${info.dotClass}`} />
            {info.label}
          </span>
        );
      },
    },
  ];

  const formFields = useMemo(() => getUserFormFields(editUser), [editUser]);

  return (
    <>
      <GenericAdminTable
        title={t("admin:users.title")}
        subtitle={t("admin:users.subtitle")}
        icon={User}
        columns={columns}
        data={users}
        loading={loading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={() => refetch?.()}
        onRefresh={() => refetch?.()}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onAddClick={() => handleShowModal()}
        onEditClick={handleShowModal}
        onDeleteClick={handleDelete}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        addLabel={t("admin:users.addUser")}
        searchPlaceholder={t("admin:users.searchPlaceholder")}
        allowedMutationRoles={["ADMIN", "ROOT"]}
        renderActions={(item) => (
          <UserActionButtons
            item={item}
            currentUserId={currentUser?.id}
            onOpenStatusModal={handleOpenStatusModal}
            onOpenAuditModal={handleOpenAuditModal}
            onEdit={handleShowModal}
            onDelete={handleDelete}
          />
        )}
        headerExtra={
          <UserMetricsCards
            metrics={metrics}
            loadingMetrics={loadingMetrics}
            totalItems={totalItems}
          />
        }
        extraControls={
          <UserFilterToolbar
            statusFilter={statusFilter}
            roleFilter={roleFilter}
            onStatusChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            onRoleChange={(val) => {
              setRoleFilter(val);
              setPage(1);
            }}
            onResetFilters={() => {
              setStatusFilter("all");
              setRoleFilter("all");
              setPage(1);
            }}
            onOpenGlobalAudit={() => handleOpenAuditModal(null)}
          />
        }
        bulkActionsBar={
          <UserBulkActionsBar
            selectedCount={selectedIds.length}
            onOpenBulkModal={handleOpenBulkModal}
            onClearSelection={() => setSelectedIds([])}
          />
        }
      />

      <GenericAdminModal
        show={showModal}
        onClose={handleCloseModal}
        title={t("admin:usersUi.modalEntityTitle")}
        editingItem={editUser}
        fields={formFields}
        onSave={onSaveUser}
        saving={saving}
      />

      <ConfirmModal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("admin:usersUi.deleteConfirmTitle")}
        variant="danger"
        loading={deleting}
        message={t("admin:usersUi.deleteConfirmMessage", { username: deletingItem?.username })}
      />

      <UserStatusModals
        showStatusModal={modal.isOpen("status")}
        onCloseStatusModal={modal.close}
        targetUserForStatus={modal.payload?.user}
        targetNextStatus={modal.payload?.nextStatus}
        statusProcessing={processing}
        onConfirmStatusChange={handleConfirmStatusChange}
        showBulkModal={modal.isOpen("bulk")}
        onCloseBulkModal={modal.close}
        bulkAction={modal.payload?.action}
        selectedCount={selectedIds.length}
        bulkProcessing={processing}
        onConfirmBulkAction={handleConfirmBulkAction}
      />

      <UserAuditLogsModal
        isOpen={modal.isOpen("audit")}
        onClose={modal.close}
        selectedUserForAudit={modal.payload?.user}
      />
    </>
  );
};

export default UserManage;
