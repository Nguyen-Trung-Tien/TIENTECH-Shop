import { Layers as FiLayers } from "lucide-react";
import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { categoryApi } from "../../../api/categoryApi";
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
        <div className="size-12 rounded-xl bg-slate-100 overflow-hidden">
          {item.image ? (
            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-300">
              <FiLayers className="size-5" />
            </div>
          )}
        </div>
      ),
    },
    {
      header: t("admin:categories.name"),
      render: (item) => (
        <div>
          <p className="text-sm font-black text-slate-900 dark:text-white">{item.name}</p>
          {item.parent && (
            <p className="text-[10px] font-bold text-primary dark:text-primary-light uppercase mt-0.5">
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
    { name: "name", label: t("admin:categories.name"), required: true },
    {
      name: "parentId",
      label: "Parent",
      type: "select",
      options: parentOptions,
    },
    { name: "description", label: t("admin:categories.description"), type: "textarea", fullWidth: true },
    { name: "image", label: t("admin:categories.image"), type: "image", fullWidth: true },
  ];

  const onSave = async (formData) => {
    const data = new FormData();
    data.append("name", formData.name);
    data.append("description", formData.description || "");
    data.append("slug", generateSlug(formData.name));
    if (formData.parentId) data.append("parentId", formData.parentId);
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
