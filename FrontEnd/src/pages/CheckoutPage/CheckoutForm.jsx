import {
  Truck as FiTruck,
  CreditCard as FiCreditCard,
  User as FiUser,
  Phone as FiPhone,
  MapPin as FiMapPin,
  SquarePen as FiEdit3,
  DollarSign as FiDollarSign,
  Plus as FiPlus,
  Home as FiHome,
} from "lucide-react";
import { FaPaypal } from "../../components/ui/BrandIcons";
import React, { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getAddressesApi, createAddressApi } from "../../api/addressApi";
import { showErrorToast, showInfoToast, showSuccessToast } from "../../utils/toastHelper";
import { useSystemSettings } from "../../context/useSystemSettings";
import { Input } from "../../components/ui";
import { FormModal } from "../../components/shared";
import { createAddressSchema } from "../../features/checkout/schemas";

const CheckoutForm = ({
  register,
  setValue,
  watch,
  errors = {},
  user,
}) => {
  const { t } = useTranslation(["checkout", "common"]);
  const queryClient = useQueryClient();
  const [showManual, setShowManual] = useState(false);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);

  const currentAddress = watch("address") || "";
  const currentFullName = watch("fullName") || "";
  const currentPhone = watch("phone") || "";
  const currentPaymentMethod = watch("paymentMethod") || "COD";

  const { data: addresses = [] } = useQuery({
    queryKey: ["addresses", user?.id],
    enabled: Boolean(user?.id),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await getAddressesApi();
      return res?.errCode === 0 && Array.isArray(res.data) ? res.data : [];
    },
  });

  // Auto-select default address once loaded if address field is still empty
  useEffect(() => {
    if (addresses.length === 0) {
      setShowManual(true);
      return;
    }
    if (!currentAddress) {
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
      if (defaultAddr) {
        const fullAddress = [
          defaultAddr.detailAddress,
          defaultAddr.ward,
          defaultAddr.province,
        ]
          .filter((part) => part && part !== "undefined")
          .join(", ");
        setValue("address", fullAddress, { shouldValidate: true });
        if (defaultAddr.phone && !currentPhone) {
          setValue("phone", defaultAddr.phone, { shouldValidate: true });
        }
        if (defaultAddr.fullName && !currentFullName) {
          setValue("fullName", defaultAddr.fullName, { shouldValidate: true });
        }
      }
    }
  }, [addresses, currentAddress, currentPhone, currentFullName, setValue]);

  const addressZodSchema = useMemo(
    () => createAddressSchema((k) => t(`checkout:${k}`)),
    [t],
  );

  const {
    register: registerAddr,
    handleSubmit: handleSubmitAddr,
    reset: resetAddrForm,
    formState: { errors: addrErrors },
  } = useForm({
    resolver: zodResolver(addressZodSchema),
    defaultValues: {
      receiverName: "",
      receiverPhone: "",
      province: "",
      district: "N/A",
      ward: "",
      detailAddress: "",
      isDefault: false,
    },
  });

  const createAddressMutation = useMutation({
    mutationFn: (payload) => createAddressApi(payload),
    onSuccess: (res, payload) => {
      if (res?.errCode === 0 || res?.success) {
        showSuccessToast(t("checkout:addressModal.saveSuccess"));
        setShowAddAddressModal(false);
        queryClient.invalidateQueries({ queryKey: ["addresses", user?.id] });

        const fullAddrStr = [
          payload.detailAddress,
          payload.ward,
          payload.province,
        ]
          .filter((part) => part && part !== "undefined")
          .join(", ");

        setValue("address", fullAddrStr, { shouldValidate: true, shouldDirty: true });
        if (payload.phone) {
          setValue("phone", payload.phone, { shouldValidate: true, shouldDirty: true });
        }
        if (payload.fullName) {
          setValue("fullName", payload.fullName, { shouldValidate: true, shouldDirty: true });
        }
        setShowManual(false);
      } else {
        showErrorToast(res);
      }
    },
    onError: (err) => showErrorToast(err),
  });

  const handleSelectAddress = (addr) => {
    const fullAddress = [addr.detailAddress, addr.ward, addr.province]
      .filter((part) => part && part !== "undefined")
      .join(", ");

    setValue("address", fullAddress, { shouldValidate: true, shouldDirty: true });
    if (addr.phone) {
      setValue("phone", addr.phone, { shouldValidate: true, shouldDirty: true });
    }
    if (addr.fullName) {
      setValue("fullName", addr.fullName, { shouldValidate: true, shouldDirty: true });
    }
    setShowManual(false);
    showInfoToast(t("checkout:savedAddresses"));
  };

  const handleOpenAddAddressModal = () => {
    resetAddrForm({
      receiverName: currentFullName || user?.username || user?.fullName || "",
      receiverPhone: currentPhone || user?.phone || "",
      province: "",
      district: "N/A",
      ward: "",
      detailAddress: "",
      isDefault: addresses.length === 0,
    });
    setShowAddAddressModal(true);
  };

  const onSaveNewAddress = (values) => {
    createAddressMutation.mutate({
      fullName: values.receiverName,
      phone: values.receiverPhone,
      province: values.province,
      ward: values.ward,
      detailAddress: values.detailAddress,
      isDefault: Boolean(values.isDefault),
    });
  };

  const { isCodEnabled, isVnpayEnabled, isPaypalEnabled } = useSystemSettings();

  const paymentOptions = useMemo(
    () => [
      ...(isCodEnabled
        ? [
            {
              id: "COD",
              label: t("checkout:cod"),
              icon: FiDollarSign,
            },
          ]
        : []),
      ...(isVnpayEnabled
        ? [
            {
              id: "VNPAY",
              label: t("checkout:vnpay"),
              icon: FiCreditCard,
            },
          ]
        : []),
      ...(isPaypalEnabled
        ? [
            {
              id: "PAYPAL",
              label: t("checkout:paypal"),
              icon: FaPaypal,
            },
          ]
        : []),
    ],
    [isCodEnabled, isVnpayEnabled, isPaypalEnabled, t],
  );

  useEffect(() => {
    if (paymentOptions.length > 0 && !paymentOptions.some((p) => p.id === currentPaymentMethod)) {
      setValue("paymentMethod", paymentOptions[0].id);
    }
  }, [paymentOptions, currentPaymentMethod, setValue]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Shipping Info */}
      <section className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-[32px] p-4 sm:p-6 md:p-8 shadow-sm border border-slate-100 dark:border-dark-border">
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiTruck size={20} />
          </div>
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
            {t("checkout:shippingInfo")}
          </h2>
        </div>

        <div className="space-y-6">
          {/* Address Selector */}
          {addresses.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest ml-1">
                  {t("checkout:savedAddresses")}
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddAddressModal}
                  className="text-xs font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <FiPlus size={14} /> {t("checkout:addNewAddress")}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((addr) => {
                  const fullAddrStr = [
                    addr.detailAddress,
                    addr.ward,
                    addr.province,
                  ]
                    .filter((part) => part && part !== "undefined")
                    .join(", ");
                  const isSelected = currentAddress === fullAddrStr;

                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectAddress(addr)}
                      className={`text-left p-4 rounded-2xl border-2 transition-all relative cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-md"
                          : "border-slate-50 dark:border-dark-bg hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50 dark:bg-dark-bg"
                      }`}
                    >
                      {addr.isDefault && (
                        <span className="absolute top-2 right-2 bg-primary text-white text-[8px] font-black uppercase px-2 py-1 rounded-full">
                          {t("checkout:defaultBadge")}
                        </span>
                      )}
                      <div className="flex items-start gap-3 min-w-0">
                        <FiHome
                          className={`size-4 mt-1 shrink-0 ${
                            isSelected
                              ? "text-primary"
                              : "text-slate-400 dark:text-dark-text-secondary"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-slate-900 dark:text-white uppercase mb-1 break-words [overflow-wrap:anywhere]">
                            {addr.fullName || t("checkout:savedAddresses")}
                          </p>
                          <p className="text-[11px] font-bold text-slate-500 dark:text-dark-text-secondary line-clamp-2 leading-relaxed break-words [overflow-wrap:anywhere]">
                            {fullAddrStr}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-1 break-words [overflow-wrap:anywhere]">
                            {addr.phone}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setShowManual((prev) => !prev)}
                  className={`text-left p-4 rounded-2xl border-2 border-dashed transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    showManual
                      ? "border-primary bg-primary/5 dark:bg-primary/10 text-primary"
                      : "border-slate-200 dark:border-dark-border text-slate-400 dark:text-dark-text-secondary hover:border-primary bg-slate-50 dark:bg-dark-bg"
                  }`}
                >
                  <FiMapPin className="size-4 shrink-0" />
                  <span className="text-xs font-black uppercase">
                    {showManual ? t("checkout:useSavedAddress") : t("checkout:enterManually")}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Full Name & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <Input
              label={t("checkout:fullName")}
              placeholder={t("checkout:fullNamePlaceholder")}
              autoComplete="name"
              icon={FiUser}
              required
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <Input
              label={t("checkout:phone")}
              type="tel"
              placeholder={t("checkout:phonePlaceholder")}
              autoComplete="tel"
              icon={FiPhone}
              required
              error={errors.phone?.message}
              {...register("phone")}
            />
          </div>

          {/* Address input (manual or when no saved addresses) */}
          {(showManual || addresses.length === 0 || errors.address) && (
            <div className="space-y-1.5">
              <label
                className="text-[11px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest ml-1"
                htmlFor="checkout-address-input"
              >
                {t("checkout:address")} <span className="text-rose-500">*</span>
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-3.5 text-slate-400 dark:text-dark-text-secondary group-focus-within:text-primary transition-colors pointer-events-none">
                  <FiMapPin size={16} />
                </div>
                <textarea
                  id="checkout-address-input"
                  autoComplete="street-address"
                  placeholder={t("checkout:addressPlaceholder")}
                  {...register("address")}
                  className="w-full h-24 pl-11 pr-4 py-3 bg-slate-50 dark:bg-dark-bg border-2 border-transparent rounded-2xl text-sm font-medium focus:bg-white dark:focus:bg-dark-surface focus:border-primary/20 outline-none transition-all resize-none placeholder:text-slate-300 dark:placeholder:text-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              {errors.address?.message && (
                <p className="text-xs font-semibold text-rose-500 ml-1">
                  {errors.address.message}
                </p>
              )}
            </div>
          )}

          {/* Order Note */}
          <div className="space-y-1.5">
            <label
              className="text-[11px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest ml-1"
              htmlFor="checkout-note-input"
            >
              {t("checkout:note")}
            </label>
            <div className="relative group">
              <div className="absolute left-4 top-3.5 text-slate-400 dark:text-dark-text-secondary group-focus-within:text-primary transition-colors pointer-events-none">
                <FiEdit3 size={16} />
              </div>
              <textarea
                id="checkout-note-input"
                placeholder={t("checkout:notePlaceholder")}
                {...register("note")}
                className="w-full h-20 pl-11 pr-4 py-3 bg-slate-50 dark:bg-dark-bg border-2 border-transparent rounded-2xl text-sm font-medium focus:bg-white dark:focus:bg-dark-surface focus:border-primary/20 outline-none transition-all resize-none placeholder:text-slate-300 dark:placeholder:text-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Payment Method */}
      <section className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-[32px] p-4 sm:p-6 md:p-8 shadow-sm border border-slate-100 dark:border-dark-border">
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiCreditCard size={20} />
          </div>
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
            {t("checkout:paymentMethod")}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paymentOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = currentPaymentMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setValue("paymentMethod", opt.id, { shouldDirty: true })}
                className={`flex items-center gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all cursor-pointer text-left ${
                  isSelected
                    ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/5"
                    : "border-slate-50 dark:border-dark-bg bg-slate-50 dark:bg-dark-bg hover:border-slate-200 dark:hover:border-slate-700"
                }`}
              >
                <div
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? "bg-primary text-white"
                      : "bg-white dark:bg-dark-surface text-slate-400"
                  }`}
                >
                  <Icon size={20} />
                </div>
                <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white break-words">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Add Address Modal */}
      <FormModal
        isOpen={showAddAddressModal}
        onClose={() => setShowAddAddressModal(false)}
        title={t("checkout:addressModal.title")}
        formId="checkout-add-address-form"
        onSubmit={handleSubmitAddr(onSaveNewAddress)}
        isSubmitting={createAddressMutation.isPending}
        submitLabel={t("common:actions.save")}
        submittingLabel={t("common:actions.saving")}
        size="lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t("checkout:fullName")}
            placeholder={t("checkout:fullNamePlaceholder")}
            required
            error={addrErrors.receiverName?.message}
            {...registerAddr("receiverName")}
          />
          <Input
            label={t("checkout:phone")}
            placeholder={t("checkout:phonePlaceholder")}
            required
            error={addrErrors.receiverPhone?.message}
            {...registerAddr("receiverPhone")}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label={t("checkout:addressModal.province")}
            required
            error={addrErrors.province?.message}
            {...registerAddr("province")}
          />
          <Input
            label={t("checkout:addressModal.ward")}
            required
            error={addrErrors.ward?.message}
            {...registerAddr("ward")}
          />
        </div>

        <Input
          label={t("checkout:addressModal.street")}
          required
          error={addrErrors.detailAddress?.message}
          {...registerAddr("detailAddress")}
        />

        <label className="flex items-center gap-2 pt-1 cursor-pointer">
          <input
            type="checkbox"
            className="size-4 rounded text-primary border-slate-300 focus:ring-primary"
            {...registerAddr("isDefault")}
          />
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {t("checkout:addressModal.setDefault")}
          </span>
        </label>
      </FormModal>
    </div>
  );
};

export default CheckoutForm;
