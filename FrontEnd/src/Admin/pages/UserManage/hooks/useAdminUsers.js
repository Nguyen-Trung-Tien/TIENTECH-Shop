import { useState, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { userApi } from "../../../../api/userApi";
import { useAdminCrud } from "../../../../hooks/useAdminCrud";
import { useModalState } from "../../../../features/shared/hooks/useModalState";
import { useBulkSelection } from "../../../../features/shared/hooks/useBulkSelection";
import {
  useAdminUserMetricsQuery,
  useInvalidateUserMetrics,
} from "../../../../features/shared/queries/userAdminQueries";
import { showSuccessToast, showErrorToast } from "../../../../utils/toastHelper";

export const useAdminUsers = () => {
  const { t } = useTranslation("admin");
  const currentUser = useSelector((state) => state.user?.user);

  const [filters, setFilters] = useState({ status: "all", role: "all" });
  const [processing, setProcessing] = useState(false);

  const filterParams = useMemo(
    () => ({
      status: filters.status === "all" ? undefined : filters.status,
      role: filters.role === "all" ? undefined : filters.role,
    }),
    [filters.status, filters.role],
  );

  const crud = useAdminCrud(userApi, {
    itemName: t("usersUi.modalEntityTitle"),
    initialLimit: 8,
    filterParams,
  });

  const { page, searchTerm, fetchData, handleSave, editingItem: editUser } = crud;

  const { data: metrics = null, isLoading: loadingMetrics } = useAdminUserMetricsQuery();
  const invalidateMetrics = useInvalidateUserMetrics();

  const {
    selectedIds,
    setSelectedIds,
    toggle: handleToggleSelect,
    toggleAll,
    clear: clearSelection,
  } = useBulkSelection();

  const modal = useModalState();

  const setStatusFilter = useCallback((status) => {
    setFilters((prev) => ({ ...prev, status }));
  }, []);

  const setRoleFilter = useCallback((role) => {
    setFilters((prev) => ({ ...prev, role }));
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    const selectable = crud.data
      .filter((u) => u.id !== currentUser?.id)
      .map((u) => u.id);
    toggleAll(selectable);
  }, [crud.data, currentUser?.id, toggleAll]);

  const handleOpenStatusModal = useCallback(
    (user, nextStatus) => {
      modal.open("status", { user, nextStatus });
    },
    [modal],
  );

  const handleConfirmStatusChange = useCallback(
    async (reason = "") => {
      const targetUser = modal.payload?.user;
      const nextStatus = modal.payload?.nextStatus;
      if (!targetUser) return;
      setProcessing(true);
      try {
        const res = await userApi.updateStatus(targetUser.id, nextStatus, reason);
        if (res?.errCode === 0) {
          showSuccessToast(
            res.errMessage ||
              (nextStatus === "active"
                ? t("usersUi.activateSuccess")
                : t("usersUi.deactivateSuccess")),
          );
          modal.close();
          fetchData(page, searchTerm);
          invalidateMetrics();
        } else {
          showErrorToast(res?.errMessage, t("usersUi.actionFail"));
        }
      } catch (err) {
        showErrorToast(err, t("usersUi.networkError"));
      } finally {
        setProcessing(false);
      }
    },
    [modal, fetchData, page, searchTerm, invalidateMetrics, t],
  );

  const handleOpenBulkModal = useCallback(
    (action) => {
      modal.open("bulk", { action });
    },
    [modal],
  );

  const handleConfirmBulkAction = useCallback(
    async (reason = "") => {
      const action = modal.payload?.action;
      if (selectedIds.length === 0 || !action) return;
      setProcessing(true);
      try {
        const res = await userApi.bulkUpdateStatus(selectedIds, action, reason);
        if (res?.errCode === 0) {
          showSuccessToast(res.errMessage || t("usersUi.bulkSuccess"));
          modal.close();
          clearSelection();
          fetchData(page, searchTerm);
          invalidateMetrics();
        } else {
          showErrorToast(res?.errMessage, t("usersUi.bulkFail"));
        }
      } catch (err) {
        showErrorToast(err, t("usersUi.networkError"));
      } finally {
        setProcessing(false);
      }
    },
    [modal, selectedIds, clearSelection, fetchData, page, searchTerm, invalidateMetrics, t],
  );

  const handleOpenAuditModal = useCallback(
    (user = null) => {
      modal.open("audit", { user });
    },
    [modal],
  );

  const onSaveUser = useCallback(
    async (formData) => {
      if (!editUser) {
        const pwd = String(formData.password || "");
        const isStrong =
          pwd.length >= 8 &&
          /[A-Z]/.test(pwd) &&
          /[a-z]/.test(pwd) &&
          /[0-9]/.test(pwd) &&
          /[^A-Za-z0-9]/.test(pwd);
        if (!isStrong) {
          showErrorToast(t("usersUi.weakPassword"));
          return;
        }
      }

      const data = new FormData();
      Object.keys(formData).forEach((key) => {
        if (editUser && key === "password") return;
        if (key.endsWith("File")) {
          data.append(key.replace("File", ""), formData[key]);
        } else if (formData[key] !== undefined && formData[key] !== null) {
          data.append(key, formData[key]);
        }
      });
      await handleSave(data);
      invalidateMetrics();
    },
    [editUser, handleSave, invalidateMetrics, t],
  );

  return {
    currentUser,
    ...crud,
    statusFilter: filters.status,
    setStatusFilter,
    roleFilter: filters.role,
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
  };
};
