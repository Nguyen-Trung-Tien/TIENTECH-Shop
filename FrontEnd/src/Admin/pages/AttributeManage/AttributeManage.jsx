import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, Trash2, SlidersHorizontal, RefreshCw, X } from "lucide-react";
import {
  getAllAttributesApi,
  createAttributeApi,
  deleteAttributeApi,
  addAttributeValueApi,
  deleteAttributeValueApi,
} from "../../../api/attributeApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";

const PAGE_SIZE = 8;

const AttributeManage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [newValues, setNewValues] = useState({});
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-attributes"],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAllAttributesApi();
      return res?.data ?? res ?? [];
    },
  });

  const attributes = Array.isArray(data) ? data : [];
  const totalPages = Math.max(1, Math.ceil(attributes.length / PAGE_SIZE));
  const pagedAttributes = attributes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const createMutation = useMutation({
    mutationFn: () => createAttributeApi({ name: name.trim(), code: code.trim() || undefined }),
    onSuccess: (res) => {
      const created = res?.data ?? res;
      showSuccessToast(t("attributes.createSuccess", "Đã tạo thuộc tính mới."));
      setName("");
      setCode("");
      setIsCreateOpen(false);
      if (created && typeof created === "object" && created.id) {
        queryClient.setQueryData(["admin-attributes"], (old) => {
          const list = Array.isArray(old) ? old : [];
          return [{ ...created, values: created.values || [] }, ...list];
        });
      }
    },
    onError: (err) => {
      showErrorToast(err?.response?.data?.error?.code || t("attributes.createError", "Không thể tạo thuộc tính."));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAttributeApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("attributes.deleteSuccess", "Đã xóa thuộc tính."));
      queryClient.setQueryData(["admin-attributes"], (old) =>
        Array.isArray(old) ? old.filter((attr) => attr.id !== id) : old,
      );
    },
    onError: (err) => {
      showErrorToast(
        err?.response?.data?.error?.code === "ATTRIBUTE_IN_USE"
          ? t("attributes.inUseError", "Thuộc tính đang được sử dụng bởi sản phẩm.")
          : t("attributes.deleteError", "Không thể xóa thuộc tính."),
      );
    },
  });

  const addValueMutation = useMutation({
    mutationFn: ({ id, value }) => addAttributeValueApi(id, value),
    onSuccess: (res, vars) => {
      const createdVal = res?.data ?? res;
      setNewValues((prev) => ({ ...prev, [vars.id]: "" }));
      showSuccessToast(t("attributes.valueAdded", "Đã thêm giá trị."));
      if (createdVal && typeof createdVal === "object" && createdVal.id) {
        queryClient.setQueryData(["admin-attributes"], (old) =>
          Array.isArray(old)
            ? old.map((attr) =>
                attr.id === vars.id
                  ? { ...attr, values: [...(attr.values || []), createdVal] }
                  : attr,
              )
            : old,
        );
      }
    },
    onError: () => showErrorToast(t("attributes.valueAddError", "Không thể thêm giá trị.")),
  });

  const deleteValueMutation = useMutation({
    mutationFn: (valueId) => deleteAttributeValueApi(valueId),
    onSuccess: (_res, valueId) => {
      showSuccessToast(t("attributes.valueDeleted", "Đã xóa giá trị."));
      queryClient.setQueryData(["admin-attributes"], (old) =>
        Array.isArray(old)
          ? old.map((attr) => ({
              ...attr,
              values: (attr.values || []).filter((v) => v.id !== valueId),
            }))
          : old,
      );
    },
    onError: (err) => {
      showErrorToast(
        err?.response?.data?.error?.code === "ATTRIBUTE_VALUE_IN_USE"
          ? t("attributes.valueInUse", "Giá trị đang gắn với sản phẩm.")
          : t("attributes.valueDeleteError", "Không thể xóa giá trị."),
      );
    },
  });

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="size-6 text-blue-600 dark:text-blue-400" />
            {t("attributes.title", "Quản lý thuộc tính sản phẩm")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t("attributes.subtitle", "Định nghĩa thông số kỹ thuật (CPU, RAM, Socket, VRAM) cho bộ lọc và PC Builder.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            aria-label={t("attributes.refresh", "Làm mới")}
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="size-4" />
            {t("attributes.addBtn", "Thêm thuộc tính")}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-8 text-center space-y-3">
          <p className="text-sm text-rose-600 dark:text-rose-400">
            {t("attributes.loadError", "Không thể tải danh sách thuộc tính.")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer"
          >
            {t("attributes.retry", "Thử lại")}
          </button>
        </div>
      ) : attributes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <SlidersHorizontal className="size-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t("attributes.empty", "Chưa có thuộc tính nào.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pagedAttributes.map((attr) => (
            <div
              key={attr.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm p-5 space-y-4 min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {attr.name}
                  </h2>
                  <p className="text-xs font-mono text-slate-500">{attr.code}</p>
                </div>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() =>
                    confirm({
                      title: "Xóa thuộc tính?",
                      message: `Xác nhận xóa thuộc tính "${attr.name}".`,
                      confirmText: "Xóa",
                      variant: "danger",
                      onConfirm: () => deleteMutation.mutateAsync(attr.id),
                    })
                  }
                  className="p-2 rounded-lg text-rose-600 hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer"
                  aria-label={t("attributes.delete", "Xóa")}
                >
                  <Trash2 className="size-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {(attr.values || []).map((val) => (
                  <span
                    key={val.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    {val.value}
                    <button
                      type="button"
                      disabled={deleteValueMutation.isPending}
                      onClick={() =>
                        confirm({
                          title: "Xóa giá trị thuộc tính?",
                          message: `Xác nhận xóa giá trị "${val.value}" khỏi thuộc tính "${attr.name}".`,
                          confirmText: "Xóa",
                          variant: "danger",
                          onConfirm: () => deleteValueMutation.mutateAsync(val.id),
                        })
                      }
                      className="text-slate-400 hover:text-rose-500 disabled:opacity-40 cursor-pointer"
                      aria-label="remove"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = (newValues[attr.id] || "").trim();
                  if (!v) return;
                  addValueMutation.mutate({ id: attr.id, value: v });
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newValues[attr.id] || ""}
                  onChange={(e) => setNewValues((p) => ({ ...p, [attr.id]: e.target.value }))}
                  placeholder={t("attributes.valuePlaceholder", "Thêm giá trị mới...")}
                  className="flex-1 min-w-0 px-3 py-1.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 cursor-pointer"
                >
                  {t("attributes.addValueBtn", "Thêm")}
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      <AppPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        loading={isLoading}
        className="flex items-center justify-center gap-2 mt-4"
      />

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {t("attributes.modalTitle", "Thêm thuộc tính mới")}
              </h3>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                createMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {t("attributes.nameLabel", "Tên thuộc tính")}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Socket CPU"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  {t("attributes.codeLabel", "Mã (tùy chọn)")}
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="socket_cpu"
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  {t("attributes.cancel", "Hủy")}
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {t("attributes.save", "Lưu")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttributeManage;
