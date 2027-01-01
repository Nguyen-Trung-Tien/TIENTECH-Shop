import {
  Gift as FiGift,
  Percent as FiPercent,
  Calendar as FiCalendar,
  Users as FiUsers,
  Copy as FiCopy,
  ArrowRight,
  Infinity as InfinityIcon,
  Eye,
  EyeOff,
  UserCheck,
  Pencil,
  Trash2,
  Search,
  Loader2,
} from "lucide-react";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import { formatDate } from "../../../utils/format";
import { voucherApi } from "../../../api/voucherApi";
import { getAllUsersApi } from "../../../api/userApi";
import { useAdminCrud } from "../../../hooks/useAdminCrud";
import GenericAdminTable from "../../components/GenericAdminTable";
import GenericAdminModal from "../../components/GenericAdminModal";
import { ConfirmDialog, CurrencyDisplay, RoleGate } from "../../../components/shared";
import { Modal, Button } from "../../../components/ui";

const VoucherManage = () => {
  const { t, i18n } = useTranslation(["admin", "common"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    data: vouchers,
    loading,
    isFetching,
    isError,
    errorMessage,
    refetch,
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
    setData,
  } = useAdminCrud(voucherApi, { itemName: t("admin:vouchers.entity"), initialLimit: 8 });

  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    if (searchParams.get("preset") === "recovery") {
      handleShowModal();
      const next = new URLSearchParams(searchParams);
      next.delete("preset");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, handleShowModal]);

  const [assignModalVoucher, setAssignModalVoucher] = useState(null);
  const [assignIsPublic, setAssignIsPublic] = useState(true);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [savingAssign, setSavingAssign] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedUserSearch(userSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [userSearch]);

  const { data: userList = [], isLoading: loadingUsers } = useQuery({
    queryKey: ["admin", "users", "assign-voucher", debouncedUserSearch],
    queryFn: async () => {
      try {
        const res = await getAllUsersApi(1, 30, debouncedUserSearch, { role: "customer" });
        return res?.errCode === 0 && Array.isArray(res.data) ? res.data : [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(assignModalVoucher),
    staleTime: 30 * 1000,
    retry: false,
  });

  const handleToggleVisibility = async (item) => {
    if (togglingId === item.id) return;
    const prevPublic = item.isPublic;
    const nextPublic = item.isPublic === false;
    setTogglingId(item.id);
    setData((prev) =>
      prev.map((v) => (v.id === item.id ? { ...v, isPublic: nextPublic } : v)),
    );
    try {
      const res = await voucherApi.update(item.id, { isPublic: nextPublic });
      if (res?.errCode === 0 || res?.success === true) {
        showSuccessToast(null, t("admin:vouchers.toggleSuccess"));
      } else {
        setData((prev) =>
          prev.map((v) => (v.id === item.id ? { ...v, isPublic: prevPublic } : v)),
        );
        showErrorToast(res);
      }
    } catch (err) {
      setData((prev) =>
        prev.map((v) => (v.id === item.id ? { ...v, isPublic: prevPublic } : v)),
      );
      showErrorToast(err);
    } finally {
      setTogglingId(null);
    }
  };

  const openAssignModal = (item) => {
    setAssignModalVoucher(item);
    setAssignIsPublic(item.isPublic !== false);
    setSelectedUserIds(
      Array.isArray(item.targetUserIds)
        ? item.targetUserIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)
        : [],
    );
    setUserSearch("");
  };

  const toggleTargetUser = (userId) => {
    const idNum = Number(userId);
    setSelectedUserIds((prev) =>
      prev.includes(idNum) ? prev.filter((id) => id !== idNum) : [...prev, idNum],
    );
  };

  const handleSaveAssign = async () => {
    if (!assignModalVoucher || savingAssign) return;
    setSavingAssign(true);
    try {
      const nextTargetIds = selectedUserIds.length > 0 ? selectedUserIds : null;
      const res = await voucherApi.update(assignModalVoucher.id, {
        isPublic: assignIsPublic,
        targetUserIds: nextTargetIds,
      });
      if (res?.errCode === 0 || res?.success === true) {
        const updatedId = assignModalVoucher.id;
        setData((prev) =>
          prev.map((v) =>
            v.id === updatedId
              ? { ...v, isPublic: assignIsPublic, targetUserIds: nextTargetIds }
              : v,
          ),
        );
        showSuccessToast(null, t("admin:vouchers.toggleSuccess"));
        setAssignModalVoucher(null);
      } else {
        showErrorToast(res);
      }
    } catch (err) {
      showErrorToast(err);
    } finally {
      setSavingAssign(false);
    }
  };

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
      header: t("admin:vouchers.visibilityLabel"),
      render: (item) => {
        const isPublic = item.isPublic !== false;
        const targetCount = Array.isArray(item.targetUserIds) ? item.targetUserIds.length : 0;
        return (
          <div className="space-y-1">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                isPublic && targetCount === 0
                  ? "bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400"
                  : "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
              }`}
            >
              {isPublic && targetCount === 0 ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
              {isPublic && targetCount === 0
                ? t("admin:vouchers.publicLabel")
                : t("admin:vouchers.privateLabel")}
            </span>
            <p className="text-[10px] font-semibold text-slate-500 dark:text-dark-text-secondary">
              {targetCount > 0
                ? t("admin:vouchers.assignedCount", { count: targetCount })
                : isPublic
                  ? t("admin:vouchers.allCustomers")
                  : t("admin:vouchers.assignedCount", { count: 0 })}
            </p>
          </div>
        );
      },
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
    {
      name: "code",
      label: t("admin:vouchers.code"),
      placeholder: "SALE2026",
      minLength: 3,
      maxLength: 32,
      pattern: "^[A-Z0-9_-]{3,32}$",
      helperText: "3–32 ký tự IN HOA, số, gạch ngang hoặc gạch dưới (không dấu cách).",
      required: true,
    },
    {
      name: "name",
      label: t("admin:vouchers.entity"),
      placeholder: "VD: Giảm 10% đơn đầu tiên",
      minLength: 2,
      maxLength: 120,
      required: true,
    },
    {
      name: "type",
      label: t("admin:vouchers.discountType"),
      type: "select",
      options: [
        { label: "% (Phần trăm)", value: "percentage" },
        { label: "VND (Số tiền cố định)", value: "fixed" },
      ],
      helperText: "Chọn % để giới hạn mức giảm tối đa ở ô Max discount.",
      required: true,
    },
    {
      name: "value",
      label: t("admin:vouchers.discountValue"),
      type: "number",
      min: 1,
      step: 1,
      helperText: "Nếu loại %, nhập từ 1–100. Nếu VND, nhập số tiền giảm.",
      required: true,
    },
    {
      name: "minOrderValue",
      label: t("admin:vouchers.minOrderValue"),
      type: "number",
      min: 0,
      defaultValue: 0,
      helperText: "0 = không yêu cầu giá trị đơn tối thiểu.",
    },
    {
      name: "maxDiscount",
      label: "Giảm tối đa (Max discount)",
      type: "number",
      min: 0,
      helperText: "Áp dụng cho voucher theo % (bỏ trống nếu không giới hạn).",
    },
    {
      name: "maxUsage",
      label: t("admin:vouchers.usageLimit"),
      type: "number",
      min: 1,
      defaultValue: 100,
      helperText: "Tổng số lượt sử dụng tối đa trên toàn hệ thống.",
    },
    {
      name: "perUserUsage",
      label: "Giới hạn / khách hàng",
      type: "number",
      min: 1,
      defaultValue: 1,
      helperText: "Mỗi tài khoản được áp dụng tối đa bao nhiêu lần.",
    },
    { name: "startDate", label: t("admin:vouchers.startDate"), type: "date", required: true },
    { name: "endDate", label: t("admin:vouchers.endDate"), type: "date", helperText: "Phải lớn hơn hoặc bằng ngày bắt đầu.", required: true },
    {
      name: "description",
      label: t("admin:brands.description"),
      type: "textarea",
      maxLength: 500,
      placeholder: "Điều kiện áp dụng, đối tượng khuyến mãi...",
      fullWidth: true,
    },
    { name: "isActive", label: t("admin:vouchers.status.active"), type: "checkbox" },
    { name: "isPublic", label: t("admin:vouchers.publicLabel"), type: "checkbox", defaultValue: true },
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

  const renderActions = (item) => (
    <RoleGate allowedRoles={["ADMIN", "ROOT"]}>
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => handleToggleVisibility(item)}
          disabled={togglingId === item.id}
          className="size-10 sm:size-8 text-amber-600 dark:text-amber-400 bg-white dark:bg-dark-card border border-amber-200 dark:border-amber-900/50 rounded-lg sm:rounded-md hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-all cursor-pointer flex items-center justify-center active:scale-95 disabled:opacity-60 disabled:cursor-wait"
          title={t("admin:vouchers.toggleVisibility")}
          aria-label={t("admin:vouchers.toggleVisibility")}
        >
          {togglingId === item.id ? (
            <Loader2 className="size-4 sm:size-3.5 animate-spin" />
          ) : item.isPublic !== false ? (
            <Eye className="size-4 sm:size-3.5" />
          ) : (
            <EyeOff className="size-4 sm:size-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => openAssignModal(item)}
          className="size-10 sm:size-8 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-dark-card border border-indigo-200 dark:border-indigo-900/50 rounded-lg sm:rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("admin:vouchers.assignedUsersLabel")}
          aria-label={t("admin:vouchers.assignedUsersLabel")}
        >
          <UserCheck className="size-4 sm:size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleEditClick(item)}
          className="size-10 sm:size-8 text-primary dark:text-blue-400 bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border rounded-lg sm:rounded-md hover:border-primary transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("common:actions.edit")}
          aria-label={t("common:actions.edit")}
        >
          <Pencil className="size-4 sm:size-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleDelete(item)}
          className="size-10 sm:size-8 text-rose-600 dark:text-rose-400 bg-white dark:bg-dark-card border border-rose-200 dark:border-rose-900/50 rounded-lg sm:rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer flex items-center justify-center active:scale-95"
          title={t("common:actions.delete")}
          aria-label={t("common:actions.delete")}
        >
          <Trash2 className="size-4 sm:size-3.5" />
        </button>
      </div>
    </RoleGate>
  );

  return (
    <>
      <GenericAdminTable
        title={t("admin:vouchers.title")}
        subtitle={t("admin:vouchers.subtitle")}
        icon={FiGift}
        columns={columns}
        data={vouchers}
        loading={loading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={() => refetch()}
        onRefresh={() => refetch()}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onAddClick={() => handleShowModal()}
        onEditClick={handleEditClick}
        onDeleteClick={handleDelete}
        renderActions={renderActions}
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
        guideNote="Mẹo tạo nhanh: Mã voucher nên viết IN HOA không dấu (VD: FREESHIP50K). Voucher không tick Public sẽ chỉ dùng được khi gán riêng cho khách hàng."
        editingItem={editingVoucher}
        fields={formFields}
        onSave={onSave}
        saving={saving}
      />

      <Modal
        isOpen={Boolean(assignModalVoucher)}
        onClose={() => !savingAssign && setAssignModalVoucher(null)}
        title={`${t("admin:vouchers.assignedUsersLabel")} — ${assignModalVoucher?.code || ""}`}
        size="md"
        loading={savingAssign}
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <Button
              variant="outline"
              onClick={() => setAssignModalVoucher(null)}
              disabled={savingAssign}
            >
              {t("common:actions.cancel")}
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveAssign}
              loading={savingAssign}
              disabled={savingAssign}
            >
              {t("common:actions.save")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border cursor-pointer">
            <div className="text-xs">
              <p className="font-bold text-slate-900 dark:text-white">
                {assignIsPublic ? t("admin:vouchers.publicLabel") : t("admin:vouchers.privateLabel")}
              </p>
              <p className="text-slate-500 dark:text-dark-text-secondary">
                {selectedUserIds.length > 0
                  ? t("admin:vouchers.assignedCount", { count: selectedUserIds.length })
                  : t("admin:vouchers.allCustomers")}
              </p>
            </div>
            <input
              type="checkbox"
              checked={assignIsPublic}
              onChange={(e) => setAssignIsPublic(e.target.checked)}
              className="size-4 rounded border-slate-300 text-primary focus:ring-primary"
            />
          </label>

          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder={t("admin:vouchers.searchUserPlaceholder")}
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="max-h-[45dvh] overflow-y-auto divide-y divide-slate-100 dark:divide-dark-border border border-slate-200 dark:border-dark-border rounded-xl">
            {loadingUsers ? (
              <p className="p-4 text-center text-xs text-slate-400">{t("common:status.loading")}</p>
            ) : userList.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400">{t("common:status.empty")}</p>
            ) : (
              userList.map((u) => {
                const checked = selectedUserIds.includes(Number(u.id));
                return (
                  <label
                    key={u.id}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-dark-bg cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTargetUser(u.id)}
                      className="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {u.username || u.email}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-dark-text-secondary truncate">
                        {u.email}
                      </p>
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>
      </Modal>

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
