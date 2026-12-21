import { Tag as FiTag } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { brandApi } from "../../../api/brandApi";
import MediaThumb from "../../components/MediaThumb";
import { useAdminCrud } from "../../../hooks/useAdminCrud";
import GenericAdminTable from "../../components/GenericAdminTable";
import GenericAdminModal from "../../components/GenericAdminModal";
import { ConfirmDialog } from "../../../components/shared";
import { generateSlug } from "../../../utils/slugHelper";

const BrandManage = () => {
  const { t } = useTranslation(["admin", "common"]);
  const {
    data: brands,
    loading,
    isFetching,
    isError,
    errorMessage,
    refetch,
    saving,
    deleting,
    showModal,
    editingItem: editingBrand,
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
  } = useAdminCrud(brandApi, { itemName: t("admin:brands.entity") });

  const columns = [
    {
      header: "Logo",
      render: (item) => (
        <MediaThumb
          src={item.image}
          alt={item.name}
          variant="table"
          fallbackType="brand"
        />
      ),
    },
    {
      header: t("admin:brands.name"),
      render: (item) => (
        <div className="min-w-0">
          <p
            className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-snug line-clamp-2"
            title={item.name}
          >
            {item.name}
          </p>
          <p className="text-[10px] font-mono font-semibold text-slate-400 dark:text-dark-text-secondary/60 mt-0.5 uppercase whitespace-nowrap">
            ID: {item.id}
          </p>
        </div>
      ),
    },
    {
      header: t("admin:brands.description"),
      render: (item) => (
        <p className="text-xs font-medium text-slate-500 dark:text-dark-text-secondary max-w-xs line-clamp-2">
          {item.description || "-"}
        </p>
      ),
    },
    {
      header: t("common:nav.products"),
      render: (item) => (
        <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary/5 dark:bg-primary/10 text-primary dark:text-primary-light text-[11px] font-black">
          {item.productCount || 0} ITEMS
        </span>
      ),
    },
  ];

  const formFields = [
    {
      name: "name",
      label: t("admin:brands.name"),
      placeholder: "VD: Apple, ASUS, Logitech...",
      minLength: 2,
      maxLength: 100,
      helperText: "2–100 ký tự. Slug URL sẽ tự động tạo từ tên thương hiệu.",
      required: true,
    },
    {
      name: "description",
      label: t("admin:brands.description"),
      type: "textarea",
      maxLength: 500,
      placeholder: "Giới thiệu ngắn về thương hiệu...",
      fullWidth: true,
    },
    {
      name: "image",
      label: t("admin:brands.logo"),
      type: "image",
      placeholder: "Logo nền trong suốt (PNG, WEBP, JPG — khuyến nghị vuông, tối đa 5MB).",
      fullWidth: true,
    },
  ];

  const onSave = async (formData) => {
    const data = new FormData();
    data.append("name", formData.name);
    data.append("description", formData.description || "");
    data.append("slug", generateSlug(formData.name));
    if (formData.imageFile) {
      data.append("image", formData.imageFile);
    }
    await handleSave(data);
  };

  return (
    <>
      <GenericAdminTable
        title={t("admin:brands.title")}
        subtitle={t("admin:brands.subtitle")}
        icon={FiTag}
        columns={columns}
        data={brands}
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
        searchPlaceholder={t("admin:brands.searchPlaceholder")}
      />

      <GenericAdminModal
        show={showModal}
        onClose={handleCloseModal}
        title={t("admin:brands.entity")}
        guideNote="Logo thương hiệu sẽ hiển thị trên trang chủ và bộ lọc sản phẩm. Nên chọn ảnh PNG/WEBP sắc nét."
        editingItem={editingBrand}
        fields={formFields}
        onSave={onSave}
        saving={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(showDeleteModal)}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("admin:crud.deleteConfirmTitle", { entity: t("admin:brands.entity") })}
        variant="danger"
        loading={deleting}
        message={`${t("admin:crud.deleteConfirmMessage")} (${deletingItem?.name || ""})`}
      />
    </>
  );
};

export default BrandManage;
