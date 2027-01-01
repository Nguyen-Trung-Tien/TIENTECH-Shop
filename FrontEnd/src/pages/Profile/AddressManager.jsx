import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import {
  Plus,
  MapPin,
  Phone,
  Pencil,
  Trash2,
  CheckCircle2,
} from "lucide-react";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Skeleton,
} from "../../components/ui";
import FormModal from "../../components/shared/FormModal";
import ConfirmDialog from "../../components/shared/ConfirmDialog";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import { createAddressSchema } from "../../features/account/schemas";
import {
  useAddressesQuery,
  useCreateAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
} from "../../features/account/queries";

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  province: "",
  ward: "",
  detailAddress: "",
  isDefault: false,
};

const AddressManager = () => {
  const { t } = useTranslation(["common", "auth"]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const { data: addresses = [], isLoading } = useAddressesQuery();
  const createMutation = useCreateAddressMutation();
  const updateMutation = useUpdateAddressMutation();
  const deleteMutation = useDeleteAddressMutation();
  const setDefaultMutation = useSetDefaultAddressMutation();

  const schema = useMemo(
    () => createAddressSchema((k) => t(`common:${k}`)),
    [t],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
  });

  const isMutating =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  const handleOpenModal = (address = null) => {
    if (address) {
      setEditingAddress(address);
      reset({
        fullName: address.fullName || "",
        phone: address.phone || "",
        province: address.province || "",
        ward: address.ward || "",
        detailAddress: address.detailAddress || "",
        isDefault: Boolean(address.isDefault),
      });
    } else {
      setEditingAddress(null);
      reset(EMPTY_FORM);
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (isMutating) return;
    setModalOpen(false);
    setEditingAddress(null);
  };

  const onSubmit = async (values) => {
    try {
      if (editingAddress) {
        await updateMutation.mutateAsync({
          id: editingAddress.id,
          data: values,
        });
      } else {
        await createMutation.mutateAsync(values);
      }
      showSuccessToast(t("common:addressBook.saveSuccess"));
      setModalOpen(false);
      setEditingAddress(null);
    } catch (err) {
      showErrorToast(err, t("common:addressBook.saveError"));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteMutation.mutateAsync(deleteTargetId);
      showSuccessToast(t("common:addressBook.deleteSuccess"));
      setDeleteTargetId(null);
    } catch (err) {
      showErrorToast(err, t("common:addressBook.deleteError"));
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await setDefaultMutation.mutateAsync(id);
      showSuccessToast(t("common:addressBook.setDefaultSuccess"));
    } catch (err) {
      showErrorToast(err, t("common:addressBook.setDefaultError"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-white">
            {t("common:account.address")}
          </h2>
          <p className="text-xs text-surface-500 dark:text-dark-text-secondary mt-0.5">
            {t("common:addressBook.subtitle")}
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => handleOpenModal()}
        >
          {t("common:addressBook.addNew")}
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="p-5 rounded-2xl border border-surface-200 dark:border-dark-border space-y-3"
            >
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : addresses.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={t("common:addressBook.emptyTitle")}
          description={t("common:addressBook.emptyDesc")}
          actionLabel={t("common:addressBook.addNew")}
          onAction={() => handleOpenModal()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-5 rounded-2xl border transition-colors ${
                addr.isDefault
                  ? "bg-primary/5 dark:bg-primary/10 border-primary/40"
                  : "bg-white dark:bg-dark-surface border-surface-200 dark:border-dark-border"
              }`}
            >
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 min-w-0">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-bold text-surface-900 dark:text-white text-base break-words [overflow-wrap:anywhere]">
                      {addr.fullName}
                    </span>
                    {addr.isDefault && (
                      <Badge variant="primary" className="text-[10px] shrink-0">
                        {t("common:addressBook.defaultBadge")}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-surface-600 dark:text-dark-text-secondary">
                    <Phone size={14} className="text-primary shrink-0" aria-hidden="true" />
                    <span className="text-sm font-medium">{addr.phone}</span>
                  </div>

                  <div className="flex items-start gap-2 text-surface-600 dark:text-dark-text-secondary min-w-0">
                    <MapPin
                      size={14}
                      className="mt-1 text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-sm break-words [overflow-wrap:anywhere]">
                      {[addr.detailAddress, addr.ward, addr.province]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-start shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenModal(addr)}
                    aria-label={t("common:actions.edit")}
                    title={t("common:actions.edit")}
                    className="p-2 text-surface-500 dark:text-dark-text-secondary hover:text-primary transition-colors bg-surface-100 dark:bg-dark-bg rounded-xl cursor-pointer"
                  >
                    <Pencil size={16} />
                  </button>

                  {!addr.isDefault && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr.id)}
                        disabled={setDefaultMutation.isPending}
                        aria-label={t("common:addressBook.setDefault")}
                        title={t("common:addressBook.setDefault")}
                        className="p-2 text-surface-500 dark:text-dark-text-secondary hover:text-emerald-600 transition-colors bg-surface-100 dark:bg-dark-bg rounded-xl cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(addr.id)}
                        aria-label={t("common:actions.delete")}
                        title={t("common:actions.delete")}
                        className="p-2 text-surface-500 dark:text-dark-text-secondary hover:text-red-500 transition-colors bg-surface-100 dark:bg-dark-bg rounded-xl cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <FormModal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title={editingAddress ? t("common:addressBook.editTitle") : t("common:addressBook.addNew")}
        formId="address-book-form"
        onSubmit={handleSubmit(onSubmit)}
        isSubmitting={isMutating}
        submitLabel={t("common:actions.save")}
        cancelLabel={t("common:actions.cancel")}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            id="addr-fullName"
            label={t("common:addressBook.fullNameLabel")}
            placeholder={t("common:addressBook.fullNamePlaceholder")}
            error={errors.fullName?.message}
            required
            {...register("fullName")}
          />
          <Input
            id="addr-phone"
            label={t("common:addressBook.phoneLabel")}
            placeholder={t("common:addressBook.phonePlaceholder")}
            error={errors.phone?.message}
            required
            {...register("phone")}
          />
          <Input
            id="addr-province"
            label={t("common:addressBook.provinceLabel")}
            placeholder={t("common:addressBook.provincePlaceholder")}
            error={errors.province?.message}
            required
            {...register("province")}
          />
          <Input
            id="addr-ward"
            label={t("common:addressBook.wardLabel")}
            placeholder={t("common:addressBook.wardPlaceholder")}
            error={errors.ward?.message}
            required
            {...register("ward")}
          />
        </div>

        <Input
          id="addr-detailAddress"
          label={t("common:addressBook.detailLabel")}
          placeholder={t("common:addressBook.detailPlaceholder")}
          error={errors.detailAddress?.message}
          required
          {...register("detailAddress")}
        />

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-1">
          <input
            type="checkbox"
            className="size-4 rounded border-surface-300 text-primary focus:ring-primary"
            {...register("isDefault")}
          />
          <span className="text-sm font-medium text-surface-700 dark:text-slate-300">
            {t("common:addressBook.setDefault")}
          </span>
        </label>
      </FormModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => !deleteMutation.isPending && setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title={t("common:confirm.deleteTitle")}
        message={t("common:addressBook.deleteConfirmMessage")}
        confirmText={t("common:actions.delete")}
        cancelText={t("common:actions.cancel")}
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  );
};

export default AddressManager;
