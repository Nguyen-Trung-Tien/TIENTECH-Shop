import { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  showErrorToast,
  showSuccessToast,
  showInfoToast,
} from "../../../../utils/toastHelper";
import {
  getAllOrders,
  updateOrderStatus,
  bulkUpdateOrderStatus,
  deleteOrder,
} from "../../../../api/orderApi";
import { processReturn } from "../../../../api/orderItemApi";
import { statusMap } from "../../../../utils/StatusMap";
import { useBulkSelection } from "../../../../features/shared/hooks/useBulkSelection";

const INITIAL_CONFIRM_MODAL = {
  show: false,
  type: "delete",
  order: null,
  orderId: null,
  orderCode: null,
  reason: "",
};

const INITIAL_STATUS_MODAL = {
  show: false,
  order: null,
  selectedStatus: "",
  reason: "",
};

const INITIAL_BULK_STATUS_MODAL = {
  show: false,
  selectedStatus: "",
  reason: "",
  result: null,
};

export const formatOrderCurrency = (v) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));

const toOrderApiError = (res, fallbackMessage) => {
  const err = new Error(res?.errMessage || fallbackMessage);
  err.code = res?.error?.code;
  err.status = res?.status;
  return err;
};

const isOrderConflictError = (err) =>
  err?.response?.status === 409 ||
  err?.status === 409 ||
  err?.code === "ORDER_INVALID_TRANSITION" ||
  err?.response?.data?.error?.code === "ORDER_INVALID_TRANSITION";

export const formatOrderDate = (d) =>
  d ? new Date(d).toLocaleDateString("vi-VN") : "—";

export const useAdminOrders = () => {
  const { t } = useTranslation(["errors", "admin"]);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab") || "all";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const urlSearch = searchParams.get("search") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  const [selectedDetailOrderId, setSelectedDetailOrderId] = useState(null);
  const [confirmModal, setConfirmModal] = useState(INITIAL_CONFIRM_MODAL);
  const [statusModal, setStatusModal] = useState(INITIAL_STATUS_MODAL);
  const [bulkStatusModal, setBulkStatusModal] = useState(INITIAL_BULK_STATUS_MODAL);
  const [loadingId, setLoadingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const limit = 10;

  const {
    selectedIds,
    selectedCount,
    isSelected,
    toggle: toggleSelect,
    toggleAll: toggleSelectAll,
    clear: clearSelection,
  } = useBulkSelection();

  useEffect(() => {
    clearSelection();
  }, [page, activeTab, debouncedSearch, startDate, endDate, clearSelection]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      if (searchTerm !== urlSearch) {
        const params = new URLSearchParams(searchParams);
        if (searchTerm) params.set("search", searchTerm);
        else params.delete("search");
        params.delete("page");
        setSearchParams(params, { replace: true });
      }
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleTabChange = useCallback(
    (newTab) => {
      const params = new URLSearchParams(searchParams);
      if (newTab === "all") params.delete("tab");
      else params.set("tab", newTab);
      params.delete("page");
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleDateChange = useCallback(
    (field, value) => {
      const params = new URLSearchParams(searchParams);
      if (value) params.set(field, value);
      else params.delete(field);
      params.delete("page");
      setSearchParams(params, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const clearDateRange = useCallback(() => {
    const params = new URLSearchParams(searchParams);
    params.delete("startDate");
    params.delete("endDate");
    params.delete("page");
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  const ordersQuery = useQuery({
    queryKey: ["admin", "orders", page, limit, debouncedSearch, activeTab, startDate, endDate],
    staleTime: 20 * 1000,
    queryFn: async () => {
      const filterStatus = activeTab === "all" ? "" : activeTab;
      const isReturn = activeTab === "return_requested";
      const isCancelRequested = activeTab === "cancel_requested";
      const res = await getAllOrders(
        page,
        limit,
        debouncedSearch.trim(),
        isReturn || isCancelRequested ? "" : filterStatus,
        isReturn,
        isCancelRequested,
        startDate,
        endDate,
      );
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Lỗi tải danh sách đơn hàng");
      }
      const nextOrders = res.data || [];
      const pagination = res.pagination || res.meta?.pagination || {};
      return {
        orders: nextOrders,
        totalPages: pagination.totalPages || 1,
      };
    },
  });

  const orders = useMemo(
    () => ordersQuery.data?.orders ?? [],
    [ordersQuery.data?.orders],
  );
  const totalPages = ordersQuery.data?.totalPages ?? 1;

  const selectedOrders = useMemo(
    () => orders.filter((o) => isSelected(o.id)),
    [orders, isSelected],
  );

  const allSelected = useMemo(
    () => orders.length > 0 && orders.every((o) => isSelected(o.id)),
    [orders, isSelected],
  );

  const someSelected = useMemo(
    () => selectedCount > 0 && !allSelected,
    [selectedCount, allSelected],
  );

  const selectedDetailOrder = useMemo(
    () =>
      selectedDetailOrderId
        ? orders.find((o) => o.id === selectedDetailOrderId) || null
        : null,
    [orders, selectedDetailOrderId],
  );

  const setSelectedDetailOrder = useCallback((orderOrUpdater) => {
    if (typeof orderOrUpdater === "function") {
      setSelectedDetailOrderId((prevId) => {
        const current = prevId ? orders.find((o) => o.id === prevId) || null : null;
        const next = orderOrUpdater(current);
        return next?.id ?? null;
      });
    } else {
      setSelectedDetailOrderId(orderOrUpdater?.id ?? null);
    }
  }, [orders]);

  const fetchOrders = useCallback(
    async (targetPage) => {
      if (typeof targetPage === "number" && targetPage !== page) {
        const params = new URLSearchParams(searchParams);
        if (targetPage <= 1) params.delete("page");
        else params.set("page", String(targetPage));
        setSearchParams(params);
      }
      await queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
    [page, searchParams, setSearchParams, queryClient],
  );

  const openStatusModal = useCallback((order) => {
    setStatusModal({
      show: true,
      order,
      selectedStatus: order.status,
      reason: "",
    });
  }, []);

  const closeStatusModal = useCallback(() => {
    setStatusModal(INITIAL_STATUS_MODAL);
  }, []);

  const openBulkStatusModal = useCallback(() => {
    if (selectedCount === 0) return;
    setBulkStatusModal({
      show: true,
      selectedStatus: "",
      reason: "",
      result: null,
    });
  }, [selectedCount]);

  const closeBulkStatusModal = useCallback(() => {
    setBulkStatusModal(INITIAL_BULK_STATUS_MODAL);
  }, []);

  const bulkUpdateStatusMutation = useMutation({
    mutationFn: async ({ orderIds, selectedStatus, reason }) => {
      const idempotencyKey =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `bulk-order-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const res = await bulkUpdateOrderStatus(
        orderIds,
        selectedStatus,
        reason,
        idempotencyKey,
      );
      if (res?.errCode !== 0 && res?.success !== true) {
        throw toOrderApiError(res, "Lỗi cập nhật trạng thái hàng loạt");
      }
      return res;
    },
    onSuccess: (res, { selectedStatus }) => {
      const payload = res?.data || {};
      const successCount = Number(payload.successCount || 0);
      const failureCount = Number(payload.failureCount || 0);
      const targetLabel = statusMap[selectedStatus]?.label || selectedStatus;

      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });

      if (failureCount > 0) {
        showInfoToast(
          t("admin:ordersUi.bulk.partialToast", {
            success: successCount,
            failed: failureCount,
            status: targetLabel,
            defaultValue: `Đã cập nhật ${successCount} đơn sang "${targetLabel}", bỏ qua ${failureCount} đơn.`,
          }),
        );
        setBulkStatusModal((prev) => ({ ...prev, result: payload }));
      } else {
        showSuccessToast(
          t("admin:ordersUi.bulk.successToast", {
            count: successCount,
            status: targetLabel,
            defaultValue: `Đã cập nhật ${successCount} đơn hàng sang "${targetLabel}".`,
          }),
        );
        setBulkStatusModal(INITIAL_BULK_STATUS_MODAL);
        clearSelection();
      }
    },
    onError: (err) => {
      console.error(err);
      showErrorToast(err, "Lỗi cập nhật trạng thái hàng loạt");
    },
  });

  const handleConfirmBulkStatus = useCallback(async () => {
    if (selectedIds.length === 0) return;
    if (selectedIds.length > 50) {
      showErrorToast(
        t("admin:ordersUi.bulk.maxLimitError", {
          defaultValue: "Tối đa chỉ xử lý 50 đơn hàng mỗi lần.",
        }),
      );
      return;
    }
    const { selectedStatus, reason } = bulkStatusModal;
    if (!selectedStatus) {
      showErrorToast(
        t("admin:ordersUi.bulk.selectStatusError", {
          defaultValue: "Vui lòng chọn trạng thái cần chuyển.",
        }),
      );
      return;
    }
    if (selectedStatus === "cancelled" && !reason.trim()) {
      showErrorToast(
        t("admin:ordersUi.bulk.cancelReasonRequired", {
          defaultValue: "Vui lòng nhập lý do hủy đơn hàng.",
        }),
      );
      return;
    }
    await bulkUpdateStatusMutation.mutateAsync({
      orderIds: selectedIds,
      selectedStatus,
      reason: reason.trim(),
    });
  }, [selectedIds, bulkStatusModal, bulkUpdateStatusMutation, t]);

  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, selectedStatus, reason }) => {
      const res = await updateOrderStatus(orderId, selectedStatus, reason);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw toOrderApiError(res, "Lỗi cập nhật trạng thái");
      }
      return res;
    },
    onSuccess: (_, { orderCode, selectedStatus }) => {
      showSuccessToast(
        `Đã cập nhật đơn #${orderCode} sang "${statusMap[selectedStatus]?.label || selectedStatus}"`,
      );
      setStatusModal(INITIAL_STATUS_MODAL);
      queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
    onError: (err) => {
      console.error(err);
      if (isOrderConflictError(err)) {
        showErrorToast(t("errors:ORDER_INVALID_TRANSITION"));
        queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
        return;
      }
      showErrorToast(err, "Lỗi cập nhật trạng thái");
    },
    onSettled: () => {
      setLoadingId(null);
    },
  });

  const handleConfirmStatusModal = useCallback(async () => {
    if (!statusModal.order || !statusModal.selectedStatus) return;
    const { id: orderId, orderCode } = statusModal.order;
    const { selectedStatus, reason } = statusModal;

    if (selectedStatus === statusModal.order.status) {
      showInfoToast("Trạng thái đơn hàng không thay đổi.");
      return;
    }

    setLoadingId(orderId);
    await updateStatusMutation.mutateAsync({
      orderId,
      orderCode,
      selectedStatus,
      reason,
    });
  }, [statusModal, updateStatusMutation]);

  const openConfirmModal = useCallback((type, order) => {
    setConfirmModal({
      show: true,
      type,
      order,
      orderId: order.id,
      orderCode: order.orderCode,
      reason: "",
    });
  }, []);

  const closeConfirmModal = useCallback(() => {
    setConfirmModal(INITIAL_CONFIRM_MODAL);
  }, []);

  const confirmActionMutation = useMutation({
    mutationFn: async ({ actionType, order, orderId, orderCode, reason }) => {
      if (actionType === "delete") {
        const res = await deleteOrder(orderId);
        if (res?.errCode !== 0 && res?.success !== true) {
          throw toOrderApiError(res, "Lỗi khi xóa đơn hàng");
        }
        return { message: `Đã xóa đơn ${orderCode || `DH${orderId}`}`, res };
      }
      if (actionType === "approve_cancel") {
        const res = await updateOrderStatus(
          orderId,
          "cancelled",
          reason || "Admin duyệt yêu cầu hủy đơn",
        );
        if (res?.errCode !== 0 && res?.success !== true) {
          throw toOrderApiError(res, "Không thể duyệt hủy đơn");
        }
        return {
          message: `Đã duyệt hủy đơn #${orderCode} và hoàn tồn kho thành công!`,
          res,
        };
      }
      if (actionType === "reject_cancel") {
        const res = await updateOrderStatus(
          orderId,
          "confirmed",
          reason || "Admin từ chối yêu cầu hủy đơn",
        );
        if (res?.errCode !== 0 && res?.success !== true) {
          throw toOrderApiError(res, "Không thể từ chối yêu cầu hủy");
        }
        return {
          message: `Đã từ chối yêu cầu hủy đơn #${orderCode}! Đơn chuyển về trạng thái Đã xác nhận.`,
          res,
        };
      }
      if (actionType === "admin_cancel") {
        const res = await updateOrderStatus(orderId, "cancelled", reason.trim());
        if (res?.errCode !== 0 && res?.success !== true) {
          throw toOrderApiError(res, "Không thể hủy đơn hàng");
        }
        return { message: `Đã hủy đơn hàng #${orderCode} thành công!`, res };
      }
      if (actionType === "approve_return" || actionType === "reject_return") {
        const requestedItems =
          order?.orderItems?.filter((i) => i.returnStatus === "requested") || [];
        if (requestedItems.length === 0) {
          return { info: "Không tìm thấy sản phẩm nào đang yêu cầu trả hàng." };
        }
        const isApprove = actionType === "approve_return";
        const finalStatus = isApprove ? "completed" : "rejected";
        for (const item of requestedItems) {
          await processReturn(item.id, finalStatus);
        }
        return {
          message: isApprove
            ? `Đã duyệt trả hàng cho đơn #${orderCode} (Kho đã cập nhật)!`
            : `Đã từ chối yêu cầu trả hàng của đơn #${orderCode}!`,
        };
      }
      return {};
    },
    onSuccess: (result) => {
      if (result?.info) {
        showInfoToast(result.info);
      } else if (result?.message) {
        showSuccessToast(result.message);
        queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      }
      setConfirmModal(INITIAL_CONFIRM_MODAL);
    },
    onError: (err) => {
      console.error(err);
      if (isOrderConflictError(err)) {
        showErrorToast(t("errors:ORDER_INVALID_TRANSITION"));
        queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
        return;
      }
      showErrorToast(err, "Lỗi xử lý thao tác");
    },
    onSettled: () => {
      setLoadingId(null);
    },
  });

  const handleConfirmModalAction = useCallback(
    async (overrideType) => {
      const actionType = overrideType || confirmModal.type;
      const { order, orderId, orderCode, reason } = confirmModal;
      if (actionType === "admin_cancel" && (!reason || !reason.trim())) {
        showErrorToast("Vui lòng nhập lý do hủy đơn hàng!");
        return;
      }
      setLoadingId(orderId);
      await confirmActionMutation.mutateAsync({
        actionType,
        order,
        orderId,
        orderCode,
        reason,
      });
    },
    [confirmModal, confirmActionMutation],
  );

  const summaryStats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === "pending").length;
    const shipping = orders.filter((o) =>
      ["confirmed", "processing", "shipped"].includes(o.status),
    ).length;
    const completed = orders.filter((o) =>
      ["delivered", "completed"].includes(o.status),
    ).length;
    return { total, pending, shipping, completed };
  }, [orders]);

  return {
    orders,
    selectedDetailOrder,
    setSelectedDetailOrder,
    confirmModal,
    setConfirmModal,
    statusModal,
    setStatusModal,
    bulkStatusModal,
    setBulkStatusModal,
    selectedIds,
    selectedOrders,
    selectedCount,
    allSelected,
    someSelected,
    isSelected,
    toggleSelect,
    toggleSelectAll,
    clearSelection,
    loading: ordersQuery.isLoading,
    isFetching: ordersQuery.isFetching,
    isError: ordersQuery.isError,
    errorMessage: ordersQuery.error?.message || "",
    loadingId,
    isUpdating: updateStatusMutation.isPending,
    isBulkUpdating: bulkUpdateStatusMutation.isPending,
    isDeleting: confirmActionMutation.isPending,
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
  };
};
