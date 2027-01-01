import { Layers as FiLayers } from "lucide-react";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { categoryApi } from "../../../api/categoryApi";
import MediaThumb from "../../components/MediaThumb";
import { useAdminCrud } from "../../../hooks/useAdminCrud";
import GenericAdminTable from "../../components/GenericAdminTable";
import GenericAdminModal from "../../components/GenericAdminModal";
import { ConfirmDialog } from "../../../components/shared";
import { generateSlug } from "../../../utils/slugHelper";

const Categories = () => {
  const { t } = useTranslation(["admin", "common"]);
  const {
    data: categories,
    loading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    saving,
    deleting,
    showModal,
    editingItem: editingCategory,
    searchTerm,
    setSearchTerm,
    page,
    totalPages,
    handleShowModal,
    handleCloseModal,
    handleSave,
    handleDelete,
    showDeleteModal,
    setShowDeleteModal,
    deletingItem,
    confirmDelete,
    setPage,
  } = useAdminCrud(categoryApi, { itemName: t("admin:categories.entity") });

  const columns = [
    {
      header: t("admin:categories.image"),
      render: (item) => (
        <MediaThumb
          src={item.image}
          alt={item.name}
          variant="table"
          fallbackType="category"
        />
      ),
    },
    {
      header: t("admin:categories.name"),
      render: (item) => (
        <div className="min-w-0">
          <p
            className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-snug line-clamp-2"
            title={item.name}
          >
            {item.name}
          </p>
          {item.parent && (
            <p className="text-[10px] font-semibold text-primary dark:text-primary-light uppercase mt-0.5 truncate">
              {item.parent.name}
            </p>
          )}
        </div>
      ),
    },
    {
      header: "Slug",
      accessor: "slug",
      className: "hidden md:table-cell text-xs font-mono text-slate-400 dark:text-dark-text-secondary/50",
    },
    {
      header: t("common:nav.products"),
      render: (item) => (
        <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-dark-bg text-slate-600 dark:text-dark-text-secondary text-[11px] font-black">
          {item.productCount || 0}
        </span>
      ),
    },
  ];

  const parentOptions = useMemo(() => {
    return categories
      .filter((c) => !c.parentId && (!editingCategory || c.id !== editingCategory.id))
      .map((c) => ({ label: c.name, value: c.id }));
  }, [categories, editingCategory]);

  const formFields = [
    {
      name: "name",
      label: t("admin:categories.name"),
      placeholder: "VD: Laptop Gaming, Tai nghe...",
      minLength: 2,
      maxLength: 100,
      helperText: "2–100 ký tự. Slug URL sẽ tự động tạo từ tên danh mục.",
      required: true,
    },
    {
      name: "parentId",
      label: "Danh mục cha (tùy chọn)",
      type: "select",
      options: parentOptions,
      helperText: "Để trống nếu đây là danh mục cấp 1.",
    },
    {
      name: "description",
      label: t("admin:categories.description"),
      type: "textarea",
      maxLength: 500,
      placeholder: "Mô tả ngắn giúp tối ưu SEO và bộ lọc...",
      fullWidth: true,
    },
    {
      name: "image",
      label: t("admin:categories.image"),
      type: "image",
      placeholder: "Ảnh đại diện danh mục (PNG, WEBP, JPG — tối đa 5MB).",
      fullWidth: true,
    },
  ];

  const onSave = async (formData) => {
    const data = new FormData();
    data.append("name", formData.name);
    data.append("description", formData.description || "");
    data.append("slug", generateSlug(formData.name));
    data.append("parentId", formData.parentId ? String(formData.parentId) : "");
    if (formData.imageFile) data.append("image", formData.imageFile);

    await handleSave(data);
  };

  return (
    <>
      <GenericAdminTable
        title={t("admin:categories.title")}
        subtitle={t("admin:categories.subtitle")}
        icon={FiLayers}
        columns={columns}
        data={categories}
        loading={loading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={() => refetch()}
        onRefresh={() => refetch()}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onAddClick={() => handleShowModal()}
        onEditClick={handleShowModal}
        onDeleteClick={handleDelete}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        addLabel={t("common:actions.add")}
        searchPlaceholder={t("admin:categories.searchPlaceholder")}
      />

      <GenericAdminModal
        show={showModal}
        onClose={handleCloseModal}
        title={t("admin:categories.entity")}
        guideNote="Chọn danh mục cha để phân cấp cây danh mục hiển thị trên menu cửa hàng."
        editingItem={editingCategory}
        fields={formFields}
        onSave={onSave}
        saving={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(showDeleteModal)}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("admin:crud.deleteConfirmTitle", { entity: t("admin:categories.entity") })}
        variant="danger"
        loading={deleting}
        message={`${t("admin:crud.deleteConfirmMessage")} (${deletingItem?.name || ""})`}
      />
    </>
  );
};

export default Categories;
