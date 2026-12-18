import { Gift as FiGift, Percent as FiPercent, Calendar as FiCalendar, Users as FiUsers, Copy as FiCopy, ArrowRight, Infinity as InfinityIcon } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { showSuccessToast } from "../../../utils/toastHelper";
import { formatDate } from "../../../utils/format";
import { voucherApi } from "../../../api/voucherApi";
import { useAdminCrud } from "../../../hooks/useAdminCrud";
import GenericAdminTable from "../../components/GenericAdminTable";
import GenericAdminModal from "../../components/GenericAdminModal";
import { ConfirmDialog, CurrencyDisplay } from "../../../components/shared";

const VoucherManage = () => {
  const { t, i18n } = useTranslation(["admin", "common"]);
  const {
    data: vouchers,
    loading,
    saving,
    deleting,
    showModal,
    editingItem: editingVoucher,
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
  } = useAdminCrud(voucherApi, { itemName: t("admin:vouchers.entity"), initialLimit: 8 });

  const columns = [
    {
      header: t("admin:vouchers.code"),
      render: (item) => (
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-black text-primary dark:text-primary-light tracking-wider uppercase">
              {item.code}
            </p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(item.code);
                showSuccessToast(null, t("common:status.success"));
              }}
              className="text-slate-400 hover:text-primary transition-colors cursor-pointer"
              aria-label={item.code}
            >
              <FiCopy size={12} />
            </button>
          </div>
          <p className="text-[11px] font-bold text-slate-500 dark:text-dark-text-secondary mt-0.5">
            {item.name || "-"}
          </p>
        </div>
      ),
    },
    {
      header: t("admin:vouchers.discountValue"),
      render: (item) => (
        <div className="flex items-center gap-1 text-sm font-black text-rose-600 dark:text-rose-400">
          <FiPercent className="size-4 text-rose-400 shrink-0" />
          {item.type === "percentage" ? (
            `${item.value || 0}%`
          ) : (
            <CurrencyDisplay amount={item.value || 0} />
          )}
        </div>
      ),
    },
    {
      header: t("admin:vouchers.usageLimit"),
      render: (item) => (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-dark-text-secondary">
            <FiUsers className="size-3 text-slate-400 dark:text-slate-600" />
            <span>{item.usedCount || 0} /</span>
            {item.maxUsage ? (
              <span>{item.maxUsage}</span>
            ) : (
              <InfinityIcon className="size-3.5" aria-label={t("admin:vouchers.unlimited")} />
            )}
          </div>
          <div className="w-24 h-1.5 bg-slate-100 dark:bg-dark-bg rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full"
              style={{
                width: `${Math.min(100, ((item.usedCount || 0) / (item.maxUsage || 100)) * 100)}%`,
              }}
            />
          </div>
        </div>
      ),
    },
    {
      header: t("admin:vouchers.period"),
      render: (item) => (
        <div className="text-[11px] font-bold text-slate-500 dark:text-dark-text-secondary space-y-0.5">
          <div className="flex items-center gap-1">
            <FiCalendar className="size-3 text-primary" />
            {item.startDate ? formatDate(item.startDate, i18n.language) : "N/A"}
          </div>
          <div className="flex items-center gap-1 opacity-70">
            <ArrowRight className="size-3" />
            <span>{item.endDate ? formatDate(item.endDate, i18n.language) : "N/A"}</span>
          </div>
        </div>
      ),
    },
    {
      header: t("admin:vouchers.statusLabel"),
      render: (item) => {
        const now = new Date();
        const isExpired = item.endDate && new Date(item.endDate) < now;
        const isStarted = !item.startDate || new Date(item.startDate) <= now;

        let statusLabel = t("admin:vouchers.status.active");
        let statusColor = "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400";

        if (isExpired) {
          statusLabel = t("admin:vouchers.status.expired");
          statusColor = "bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400";
        } else if (!isStarted) {
          statusLabel = t("admin:vouchers.status.scheduled");
          statusColor = "bg-amber-50 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400";
        } else if (!item.isActive) {
          statusLabel = t("admin:vouchers.status.inactive");
          statusColor = "bg-slate-100 dark:bg-dark-bg text-slate-400 dark:text-dark-text-secondary/50";
        }

        return (
          <span
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${statusColor}`}
          >
            {statusLabel}
          </span>
        );
      },
    },
  ];

  const formFields = [
    { name: "code", label: t("admin:vouchers.code"), placeholder: "SALE2026", required: true },
    { name: "name", label: t("admin:vouchers.entity"), required: true },
    {
      name: "type",
      label: t("admin:vouchers.discountType"),
      type: "select",
      options: [
        { label: "%", value: "percentage" },
        { label: "VND", value: "fixed" },
      ],
      required: true,
    },
    { name: "value", label: t("admin:vouchers.discountValue"), type: "number", required: true },
    { name: "minOrderValue", label: t("admin:vouchers.minOrderValue"), type: "number", defaultValue: 0 },
    { name: "maxDiscount", label: "Max discount", type: "number" },
    { name: "maxUsage", label: t("admin:vouchers.usageLimit"), type: "number", defaultValue: 100 },
    { name: "perUserUsage", label: "Per user", type: "number", defaultValue: 1 },
    { name: "startDate", label: t("admin:vouchers.startDate"), type: "date", required: true },
    { name: "endDate", label: t("admin:vouchers.endDate"), type: "date", required: true },
    { name: "description", label: t("admin:brands.description"), type: "textarea", fullWidth: true },
    { name: "isActive", label: t("admin:vouchers.status.active"), type: "checkbox" },
  ];

  const onSave = async (formData) => {
    await handleSave({ ...formData });
  };

  const handleEditClick = (item) => {
    const formattedItem = { ...item };
    if (formattedItem.startDate) {
      formattedItem.startDate = new Date(formattedItem.startDate).toISOString().split("T")[0];
    }
    if (formattedItem.endDate) {
      formattedItem.endDate = new Date(formattedItem.endDate).toISOString().split("T")[0];
    }
    handleShowModal(formattedItem);
  };

  return (
    <>
      <GenericAdminTable
        title={t("admin:vouchers.title")}
        subtitle={t("admin:vouchers.subtitle")}
        icon={FiGift}
        columns={columns}
        data={vouchers}
        loading={loading}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onAddClick={() => handleShowModal()}
        onEditClick={handleEditClick}
        onDeleteClick={handleDelete}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        addLabel={t("common:actions.add")}
        searchPlaceholder={t("admin:vouchers.searchPlaceholder")}
        allowedMutationRoles={["ADMIN", "ROOT"]}
      />

      <GenericAdminModal
        show={showModal}
        onClose={handleCloseModal}
        title={t("admin:vouchers.entity")}
        editingItem={editingVoucher}
        fields={formFields}
        onSave={onSave}
        saving={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(showDeleteModal)}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title={t("admin:crud.deleteConfirmTitle", { entity: t("admin:vouchers.entity") })}
        variant="danger"
        loading={deleting}
        message={`${t("admin:crud.deleteConfirmMessage")} (${deletingItem?.code || ""})`}
      />
    </>
  );
};

export default VoucherManage;
