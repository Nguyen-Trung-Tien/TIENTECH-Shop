import { Truck as FiTruck, CreditCard as FiCreditCard, User as FiUser, Phone as FiPhone, MapPin as FiMapPin, SquarePen as FiEdit3, DollarSign as FiDollarSign, Plus as FiPlus, Home as FiHome, X as FiX, Check as FiCheck } from "lucide-react";
import { FaPaypal } from "../../components/ui/BrandIcons";
import React, { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { getAddressesApi, createAddressApi } from "../../api/addressApi";
import { showErrorToast, showInfoToast, showSuccessToast } from "../../utils/toastHelper";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useSystemSettings } from "../../context/useSystemSettings";
import { Input } from "../../components/ui";
import { FormModal } from "../../components/shared";
import { createAddressSchema } from "../../features/checkout/schemas";

const InputField = React.memo(
  ({
    label,
    name,
    value,
    icon: Icon,
    placeholder,
    type = "text",
    autoComplete,
    required = false,
    readOnly = false,
    isTextarea = false,
    onChange,
  }) => (
    <div className="space-y-1.5 flex-1 min-w-0">
      <label
        className="text-[11px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest ml-1"
        htmlFor={name}
      >
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      <div className="relative group">
        {Icon && (
          <div className="absolute left-4 top-3.5 text-slate-400 dark:text-dark-text-secondary group-focus-within:text-primary transition-colors pointer-events-none z-10">
            <Icon size={16} />
          </div>
        )}
        {isTextarea ? (
          <textarea
            id={name}
            name={name}
            autoComplete={autoComplete}
            value={value ?? ""}
            onChange={onChange}
            required={required}
            readOnly={readOnly}
            placeholder={placeholder}
            className={`w-full h-24 pl-11 pr-4 py-3 bg-slate-50 dark:bg-dark-bg border-2 border-transparent rounded-xl text-sm font-medium focus:bg-white dark:focus:bg-dark-surface focus:border-primary/20 outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700 text-slate-900 dark:text-white resize-none ${
              readOnly ? "cursor-not-allowed opacity-70" : ""
            }`}
          />
        ) : (
          <input
            type={type}
            id={name}
            name={name}
            autoComplete={autoComplete}
            value={value ?? ""}
            onChange={onChange}
            required={required}
            readOnly={readOnly}
            placeholder={placeholder}
            className={`w-full h-12 pl-11 pr-4 bg-slate-50 dark:bg-dark-bg border-2 border-transparent rounded-xl text-sm font-medium focus:bg-white dark:focus:bg-dark-surface focus:border-primary/20 outline-none transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700 text-slate-900 dark:text-white ${
              readOnly ? "cursor-not-allowed opacity-70" : ""
            }`}
          />
        )}
      </div>
    </div>
  ),
);

const CheckoutForm = ({ formData, setFormData, user }) => {
  const { t } = useTranslation(["checkout", "common"]);
  const [addresses, setAddresses] = useState([]);
  const [showManual, setShowManual] = useState(false);
  const [showAddAddressModal, setShowAddAddressModal] = useState(false);

  const addressZodSchema = useMemo(
    () => createAddressSchema((k) => t(`checkout:${k}`)),
    [t],
  );

  const {
    register: registerAddr,
    handleSubmit: handleSubmitAddr,
    reset: resetAddrForm,
    formState: { errors: addrErrors, isSubmitting: savingAddress },
  } = useForm({
    resolver: zodResolver(addressZodSchema),
    defaultValues: {
      receiverName: "",
      receiverPhone: "",
      province: "",
      district: "",
      ward: "",
      detailAddress: "",
      isDefault: false,
    },
  });

  // Tự động gán thông tin user khi vào trang payment
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || user?.username || user?.fullName || "",
        phone: prev.phone || user?.phone || "",
      }));
    }
  }, [user, setFormData]);

  // Escape key handler for address modal
  useEffect(() => {
    if (!showAddAddressModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowAddAddressModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAddAddressModal]);

  const fetchAddresses = React.useCallback(async () => {
    try {
      const res = await getAddressesApi();
      if (res.errCode === 0) {
        setAddresses(res.data);
        // Auto-select default address if not set
        const defaultAddr = res.data.find((a) => a.isDefault);
        if (defaultAddr) {
          const fullAddress = [
            defaultAddr.detailAddress,
            defaultAddr.ward,
            defaultAddr.province,
          ]
            .filter((part) => part && part !== "undefined")
            .join(", ");
          setFormData((prev) => {
            if (prev.shippingAddress) return prev;
            return {
              ...prev,
              shippingAddress: fullAddress,
              phone: defaultAddr.phone || prev.phone || user?.phone || "",
              fullName:
                defaultAddr.fullName || prev.fullName || user?.username || "",
            };
          });
        } else if (res.data.length === 0) {
          setShowManual(true);
        }
      }
    } catch (error) {
      console.error("Error fetching addresses:", error);
    }
  }, [user, setFormData]);

  useEffect(() => {
    if (user) fetchAddresses();
  }, [user, fetchAddresses]);

  const handleSelectAddress = (addr) => {
    const fullAddress = [addr.detailAddress, addr.ward, addr.province]
      .filter((part) => part && part !== "undefined")
      .join(", ");

    setFormData((prev) => ({
      ...prev,
      shippingAddress: fullAddress,
      phone: addr.phone || prev.phone || user?.phone || "",
      fullName: addr.fullName || prev.fullName || user?.username || "",
    }));
    setShowManual(false);
    showInfoToast("Đã chọn địa chỉ giao hàng");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleOpenAddAddressModal = () => {
    resetAddrForm({
      receiverName: formData.fullName || user?.username || user?.fullName || "",
      receiverPhone: formData.phone || user?.phone || "",
      province: "",
      district: "N/A",
      ward: "",
      detailAddress: "",
      isDefault: addresses.length === 0,
    });
    setShowAddAddressModal(true);
  };

  const onSaveNewAddress = async (values) => {
    try {
      const payload = {
        fullName: values.receiverName,
        phone: values.receiverPhone,
        province: values.province,
        ward: values.ward,
        detailAddress: values.detailAddress,
        isDefault: Boolean(values.isDefault),
      };
      const res = await createAddressApi(payload);
      if (res.errCode === 0) {
        showSuccessToast(res.errMessage, t("checkout:addressModal.saveSuccess"));
        setShowAddAddressModal(false);
        await fetchAddresses();

        const fullAddrStr = [
          payload.detailAddress,
          payload.ward,
          payload.province,
        ]
          .filter((part) => part && part !== "undefined")
          .join(", ");

        setFormData((prev) => ({
          ...prev,
          shippingAddress: fullAddrStr,
          phone: payload.phone || prev.phone,
          fullName: payload.fullName || prev.fullName,
        }));
        setShowManual(false);
      } else {
        showErrorToast(res);
      }
    } catch (err) {
      showErrorToast(err);
    }
  };

  const { isCodEnabled, isVnpayEnabled, isPaypalEnabled } =
    useSystemSettings();

  const paymentOptions = React.useMemo(
    () => [
      ...(isCodEnabled
        ? [
            {
              id: "COD",
              label: "Thanh toán khi nhận hàng",
              desc: "Trả tiền mặt khi giao tới nơi",
              icon: FiDollarSign,
            },
          ]
        : []),
      ...(isVnpayEnabled
        ? [
            {
              id: "VNPAY",
              label: "Ví VNPAY / Ngân hàng",
              desc: "Thanh toán online an toàn",
              icon: FiCreditCard,
            },
          ]
        : []),
      ...(isPaypalEnabled
        ? [
            {
              id: "PAYPAL",
              label: "PayPal",
              desc: "Thanh toán quốc tế",
              icon: FaPaypal,
            },
          ]
        : []),
    ],
    [isCodEnabled, isVnpayEnabled, isPaypalEnabled],
  );

  // Auto-switch payment method if current is disabled
  useEffect(() => {
    if (paymentOptions.length > 0) {
      setFormData((prev) => {
        if (!paymentOptions.some((p) => p.id === prev.paymentMethod)) {
          return { ...prev, paymentMethod: paymentOptions[0].id };
        }
        return prev;
      });
    }
  }, [paymentOptions, setFormData]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Shipping Info */}
      <section className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-[32px] p-4 sm:p-6 md:p-8 shadow-sm border border-slate-100 dark:border-dark-border">
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiTruck size={20} />
          </div>
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
            Thông tin giao hàng
          </h2>
        </div>

        <div className="space-y-6">
          {/* Address Selector */}
          {addresses.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest ml-1">
                  Chọn địa chỉ đã lưu
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddAddressModal}
                  className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                >
                  <FiPlus size={14} /> Thêm địa chỉ mới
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
                  const isSelected = formData.shippingAddress === fullAddrStr;

                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectAddress(addr)}
                      className={`text-left p-4 rounded-2xl border-2 transition-all relative ${
                        isSelected
                          ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-md"
                          : "border-slate-50 dark:border-dark-bg hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50 dark:bg-dark-bg"
                      }`}
                    >
                      {addr.isDefault && (
                        <span className="absolute top-2 right-2 bg-primary text-white text-[8px] font-black uppercase px-2 py-1 rounded-full">
                          Mặc định
                        </span>
                      )}
                      <div className="flex items-start gap-3 min-w-0">
                        <FiHome
                          className={`mt-1 shrink-0 ${
                            isSelected
                              ? "text-primary"
                              : "text-slate-400 dark:text-dark-text-secondary"
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-slate-900 dark:text-white uppercase mb-1 break-words [overflow-wrap:anywhere]">
                            {addr.fullName || "Địa chỉ"}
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
                  onClick={() => setShowManual(!showManual)}
                  className={`text-left p-4 rounded-2xl border-2 border-dashed transition-all flex items-center justify-center gap-2 ${
                    showManual
                      ? "border-primary bg-primary/5 dark:bg-primary/10 text-primary"
                      : "border-slate-200 dark:border-dark-border text-slate-400 dark:text-dark-text-secondary hover:border-primary dark:hover:border-primary hover:text-primary dark:hover:text-primary bg-slate-50 dark:bg-dark-bg"
                  }`}
                >
                  <FiMapPin />
                  <span className="text-xs font-black uppercase">
                    {showManual ? "Ẩn nhập tay" : "Nhập địa chỉ tùy chỉnh"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Form Thông tin Họ tên & Số điện thoại người nhận */}
          <div className="flex flex-col md:flex-row gap-6">
            <InputField
              label="Họ và tên người nhận"
              name="fullName"
              autoComplete="name"
              icon={FiUser}
              placeholder="Nhập họ và tên..."
              value={formData.fullName}
              onChange={handleChange}
              required
            />
            <InputField
              label="Số điện thoại nhận hàng"
              name="phone"
              type="tel"
              autoComplete="tel"
              icon={FiPhone}
              placeholder="Nhập số điện thoại (VD: 090...)"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>

          {/* Ô nhập địa chỉ thủ công */}
          {(showManual || addresses.length === 0) && (
            <div className="space-y-1.5">
              <label
                className="text-[11px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest ml-1"
                htmlFor="shippingAddress"
              >
                Nhập địa chỉ nhận hàng <span className="text-rose-500">*</span>
              </label>
              <div className="relative group">
                <div className="absolute left-4 top-4 text-slate-400 dark:text-dark-text-secondary group-focus-within:text-primary transition-colors">
                  <FiMapPin size={16} />
                </div>
                <textarea
                  id="shippingAddress"
                  name="shippingAddress"
                  autoComplete="street-address"
                  value={formData.shippingAddress || ""}
                  onChange={handleChange}
                  required
                  placeholder="Số nhà, tên đường, phường/xã, tỉnh/thành phố..."
                  className="w-full h-28 pl-11 pr-4 py-3 bg-slate-50 dark:bg-dark-bg border-2 border-transparent rounded-2xl text-sm font-medium focus:bg-white dark:focus:bg-dark-surface focus:border-primary/20 outline-none transition-all resize-none placeholder:text-slate-300 dark:placeholder:text-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          <InputField
            label="Ghi chú đơn hàng"
            name="note"
            icon={FiEdit3}
            isTextarea={true}
            placeholder="Lưu ý cho người giao hàng (VD: Giao giờ hành chính, gọi trước 15 phút...)"
            value={formData.note}
            onChange={handleChange}
          />
        </div>
      </section>

      {/* Payment Method */}
      <section className="bg-white dark:bg-dark-surface rounded-2xl sm:rounded-[32px] p-4 sm:p-6 md:p-8 shadow-sm border border-slate-100 dark:border-dark-border">
        <div className="flex items-center gap-3 mb-6 sm:mb-8">
          <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiCreditCard size={20} />
          </div>
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
            Phương thức thanh toán
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paymentOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = formData.paymentMethod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, paymentMethod: opt.id }))
                }
                className={`flex items-center gap-4 p-4 sm:p-5 rounded-2xl border-2 transition-all ${
                  isSelected
                    ? "border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/5"
                    : "border-slate-50 dark:border-dark-bg bg-slate-50 dark:bg-dark-bg hover:border-slate-200 dark:hover:border-slate-700"
                }`}
              >
                <div
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSelected
                      ? "bg-primary text-white"
                      : "bg-slate-100 dark:bg-dark-surface text-slate-400 dark:text-dark-text-secondary"
                  }`}
                >
                  <Icon size={20} />
                </div>
                <div className="text-left min-w-0 flex-1">
                  <p className="text-xs font-black text-slate-900 dark:text-white uppercase truncate">
                    {opt.label}
                  </p>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary truncate">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Modal Thêm Địa Chỉ Mới (FormModal + react-hook-form + Zod) */}
      <FormModal
        isOpen={showAddAddressModal}
        onClose={() => setShowAddAddressModal(false)}
        title={t("checkout:addressModal.title")}
        formId="checkout-add-address-form"
        onSubmit={handleSubmitAddr(onSaveNewAddress)}
        isSubmitting={savingAddress}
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
