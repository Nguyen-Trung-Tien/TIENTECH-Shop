import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Plus, Trash2, SlidersHorizontal, RefreshCw, X } from "lucide-react";
import { Modal, Button, EmptyState } from "../../../components/ui";
import AdminPageShell from "../../components/AdminPageShell";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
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
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg adm-btn-primary flex items-center justify-center shrink-0">
            <SlidersHorizontal className="size-4.5" aria-hidden="true" />
          </span>
          <span>{t("attributes.title", "Quản lý thuộc tính sản phẩm")}</span>
        </span>
      }
      subtitle={t(
        "attributes.subtitle",
        "Định nghĩa thông số kỹ thuật (CPU, RAM, Socket, VRAM) cho bộ lọc và PC Builder.",
      )}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="h-9 px-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] hover:border-[var(--adm-accent-border)] text-xs font-semibold text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
            aria-label={t("attributes.refresh", "Làm mới")}
          >
            <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
            <span className="hidden sm:inline">{t("attributes.refresh", "Làm mới")}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs sm:text-sm font-semibold adm-btn-primary cursor-pointer"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t("attributes.addBtn", "Thêm thuộc tính")}</span>
          </button>
        </div>
      }
    >

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)] animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            {t("attributes.loadError", "Không thể tải danh sách thuộc tính.")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="h-9 px-4 rounded-lg text-xs font-semibold adm-btn-primary cursor-pointer"
          >
            {t("attributes.retry", "Thử lại")}
          </button>
        </div>
      ) : attributes.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title={t("attributes.empty", "Chưa có thuộc tính nào.")}
          description={t("attributes.subtitle", "Định nghĩa thông số kỹ thuật cho bộ lọc và PC Builder.")}
          actionText={t("attributes.addBtn", "Thêm thuộc tính")}
          onAction={() => setIsCreateOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pagedAttributes.map((attr) => (
            <div
              key={attr.id}
              className="adm-panel p-5 space-y-4 min-w-0"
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

      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={t("attributes.modalTitle", "Thêm thuộc tính mới")}
        subtitle="Định nghĩa thông số kỹ thuật dùng cho bộ lọc và biến thể sản phẩm."
        size="md"
        loading={createMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
            >
              {t("attributes.cancel", "Hủy")}
            </Button>
            <Button
              type="submit"
              form="attribute-create-form"
              loading={createMutation.isPending}
            >
              {t("attributes.save", "Lưu")}
            </Button>
          </>
        }
      >
        <form
          id="attribute-create-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <ModalGuideBanner>
            Sau khi tạo thuộc tính (VD: <strong>RAM</strong>, <strong>Màu sắc</strong>), bạn có thể thêm các giá trị con ngay ngoài bảng.
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("attributes.nameLabel", "Tên thuộc tính")} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Socket CPU"
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="2–100 ký tự." value={name} minLength={2} maxLength={100} />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("attributes.codeLabel", "Mã (tùy chọn)")}
            </label>
            <input
              type="text"
              maxLength={60}
              pattern="^[a-z0-9_]*$"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="socket_cpu"
              className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="Chữ thường không dấu, số và dấu gạch dưới (_). Bỏ trống để tự sinh." value={code} maxLength={60} />
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default AttributeManage;
