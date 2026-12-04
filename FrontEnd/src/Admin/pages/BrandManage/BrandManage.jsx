import { Tag as FiTag } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { brandApi } from "../../../api/brandApi";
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
        <div className="size-14 rounded-2xl bg-slate-100 dark:bg-dark-bg overflow-hidden border border-slate-100 dark:border-dark-border/40 shadow-inner">
          {item.image ? (
            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300 dark:text-slate-700">
              <FiTag className="text-xl" />
            </div>
          )}
        </div>
      ),
    },
    {
      header: t("admin:brands.name"),
      render: (item) => (
        <div>
          <p className="text-sm font-black text-slate-900 dark:text-white leading-tight">{item.name}</p>
          <p className="text-[11px] font-bold text-slate-400 dark:text-dark-text-secondary/50 mt-0.5 tracking-tight uppercase">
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
    { name: "name", label: t("admin:brands.name"), placeholder: t("admin:brands.searchPlaceholder"), required: true },
    { name: "description", label: t("admin:brands.description"), type: "textarea", fullWidth: true },
    { name: "image", label: t("admin:brands.logo"), type: "image", fullWidth: true },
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
