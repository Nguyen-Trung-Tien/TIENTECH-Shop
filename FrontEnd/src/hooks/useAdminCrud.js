import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { showErrorToast, showSuccessToast } from "../utils/toastHelper";

/**
 * Custom hook for Admin CRUD pages logic (TanStack Query + URL State Sync)
 * @param {object} api - API object from createCrudApi
 * @param {object} options - Configuration options
 */
export const useAdminCrud = (api, options = {}) => {
  const {
    initialLimit = 10,
    searchDebounceTime = 400,
    itemName = "Dữ liệu",
    fetchOnMount = true,
    filterParams = {},
  } = options;

  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const urlSearch = searchParams.get("search") || "";
  const [searchTerm, setSearchTerm] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [limit] = useState(initialLimit);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingItem, setDeletingItem] = useState(null);

  const filterParamsKey = JSON.stringify(filterParams);
  const queryPrefix = ["admin", "crud", itemName];

  // Debounce searchTerm -> debouncedSearch & URL sync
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
    }, searchDebounceTime);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, searchDebounceTime]);

  const listQuery = useQuery({
    queryKey: [...queryPrefix, page, limit, debouncedSearch, filterParamsKey],
    enabled: fetchOnMount,
    staleTime: 30 * 1000, placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.getAll(page, limit, debouncedSearch, filterParams);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || `Lỗi tải danh sách ${itemName}`);
      }
      const items =
        res.data || res.brands || res.categories || res.vouchers || [];
      const pagination = res.pagination || res.meta?.pagination || {};
      return {
        items,
        totalPages: pagination.totalPages || 1,
        currentPage: pagination.currentPage || page,
        totalItems: pagination.totalItems || items.length,
      };
    },
  });

  const data = listQuery.data?.items ?? [];
  const totalPages = listQuery.data?.totalPages ?? 1;
  const totalItems = listQuery.data?.totalItems ?? 0;

  const handlePageChange = useCallback(
    (newPage) => {
      const params = new URLSearchParams(searchParams);
      if (newPage <= 1) params.delete("page");
      else params.set("page", String(newPage));
      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const fetchData = useCallback(
    async (targetPage) => {
      if (typeof targetPage === "number" && targetPage !== page) {
        handlePageChange(targetPage);
      }
      await queryClient.invalidateQueries({ queryKey: queryPrefix });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [page, handlePageChange, queryClient, itemName],
  );

  const handleShowModal = (item = null) => {
    setEditingItem(item);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingItem(null);
  };

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const res = editingItem
        ? await api.update(editingItem.id, payload)
        : await api.create(payload);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Thao tác thất bại");
      }
      return res;
    },
    onSuccess: () => {
      showSuccessToast(
        editingItem ? "Cập nhật thành công!" : "Thêm mới thành công!",
      );
      queryClient.invalidateQueries({ queryKey: queryPrefix });
      handleCloseModal();
    },
    onError: (err) => {
      console.error(`Error saving ${itemName}:`, err);
      showErrorToast(err, "Lỗi kết nối máy chủ");
    },
  });

  const handleSave = async (payload) => {
    try {
      const res = await saveMutation.mutateAsync(payload);
      return { success: true, data: res.data };
    } catch (err) {
      return { success: false, error: err?.message };
    }
  };

  const handleDelete = (item) => {
    setDeletingItem(item);
    setShowDeleteModal(true);
  };

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const res = await api.delete(id);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Không thể xóa");
      }
      return res;
    },
    onSuccess: (res) => {
      showSuccessToast(res?.errMessage, `Đã xóa ${itemName} thành công!`);
      if (data.length === 1 && page > 1) {
        handlePageChange(page - 1);
      }
      queryClient.invalidateQueries({ queryKey: queryPrefix });
    },
    onError: (err) => {
      console.error(`Error deleting ${itemName}:`, err);
      showErrorToast(err, "Lỗi khi xóa");
    },
    onSettled: () => {
      setShowDeleteModal(false);
      setDeletingItem(null);
    },
  });

  const confirmDelete = async () => {
    if (!deletingItem || deleteMutation.isPending) return;
    await deleteMutation.mutateAsync(deletingItem.id);
  };

  const setData = useCallback(
    (updater) => {
      queryClient.setQueryData(
        [...queryPrefix, page, limit, debouncedSearch, filterParamsKey],
        (prev) => {
          if (!prev) return prev;
          const nextItems =
            typeof updater === "function" ? updater(prev.items) : updater;
          return { ...prev, items: nextItems };
        },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [queryClient, itemName, page, limit, debouncedSearch, filterParamsKey],
  );

  return {
    data,
    loading: listQuery.isLoading,
    isFetching: listQuery.isFetching,
    isError: listQuery.isError,
    errorMessage: listQuery.error?.message || "",
    refetch: listQuery.refetch,
    saving: saveMutation.isPending,
    deleting: deleteMutation.isPending,
    showModal,
    editingItem,
    searchTerm,
    setSearchTerm,
    page,
    setPage: handlePageChange,
    handlePageChange,
    totalPages,
    totalItems,
    fetchData,
    handleShowModal,
    handleCloseModal,
    handleSave,
    handleDelete,
    showDeleteModal,
    setShowDeleteModal,
    deletingItem,
    confirmDelete,
    setData,
  };
};
