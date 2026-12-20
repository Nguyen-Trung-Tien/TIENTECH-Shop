import { Info as FiInfo, Layers as FiLayers, Package as FiPackage, Zap as FiZap, Check as FiCheck, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { useTranslation } from "react-i18next";
import { Modal, Button } from "../../../../components/ui";
import { ModalGuideBanner } from "../../../../components/shared/ModalFieldHelpers";
import TabBasicInfo from "./tabs/TabBasicInfo";
import TabSpecifications from "./tabs/TabSpecifications";
import TabVariants from "./tabs/TabVariants";
import TabFlashSale from "./tabs/TabFlashSale";

const ProductFormModal = ({
  showModal,
  handleCloseModal,
  editProduct,
  formHook,
  categories,
  brands,
  attributes,
}) => {
  const {
    formData = {},
    handleChange,
    imagePreview,
    handleImageChange,
    galleryPreviews,
    handleGalleryChange,
    handleDeleteGalleryImage,
    errors = {},
    saving = false,
    isGeneratingDesc = false,
    handleGenerateDesc,
    modalTab = "basic",
    setModalTab,
    setFormData,
    variants = [],
    fetchVariants,
    handleSubmit,
  } = formHook || {};

  const { t } = useTranslation(["admin", "common"]);
  const isBasicValid = Boolean(formData?.name?.trim() && formData?.price);

  return (
    <Modal
      isOpen={showModal}
      onClose={handleCloseModal}
      size="5xl"
      loading={saving}
      title={
        <span className="flex items-center gap-2.5 flex-wrap">
          <span>{editProduct ? t("admin:products.editProduct") : t("admin:products.addProduct")}</span>
          {isBasicValid && (
            <span className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
              <FiCheck className="size-3.5 shrink-0" /> {t("admin:productsUi.readyToPublish")}
            </span>
          )}
        </span>
      }
      subtitle={t("admin:productsUi.modalSubtitle")}
      bodyClassName="!p-0 flex flex-col"
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={handleCloseModal}
          >
            {t("common:actions.cancel")}
          </Button>
          <Button
            type="submit"
            form="product-form"
            variant="primary"
            loading={saving}
            disabled={saving}
            loadingText={t("common:actions.saving")}
          >
            {editProduct ? t("admin:crud.updateSubmit") : t("admin:crud.createSubmit")}
          </Button>
        </div>
      }
    >
      {/* Modal Step Navigation Bar */}
      <div className="px-4 sm:px-6 py-0 border-b border-[var(--border-subtle)] bg-[var(--surface-1)] flex items-center gap-4 sm:gap-6 overflow-x-auto custom-scrollbar shrink-0">
            {[
              {
                id: "basic",
                label: t("admin:productsUi.tabs.basic"),
                icon: <FiInfo className="size-4" />,
                hasError: Boolean(errors.name || errors.price || errors.category),
                isValid: isBasicValid,
              },
              {
                id: "attributes",
                label: t("admin:productsUi.tabs.specs"),
                icon: <FiLayers className="size-4" />,
                hasError: false,
                isValid: true,
              },
              {
                id: "variants",
                label: t("admin:productsUi.tabs.variants"),
                icon: <FiPackage className="size-4" />,
                hasError: Boolean(errors.variants),
                isValid: formData.hasVariants ? formData.variants?.length > 0 && !errors.variants : true,
              },
              {
                id: "flashsale",
                label: t("admin:productsUi.tabs.sale"),
                icon: <FiZap className="size-4" />,
                hasError: Boolean(errors.flashSalePrice || errors.flashSaleEnd),
                isValid: true,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModalTab(tab.id)}
                className={`flex items-center gap-2 py-4 border-b-2 transition-all text-xs font-black uppercase tracking-wider whitespace-nowrap cursor-pointer ${
                  modalTab === tab.id
                    ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 font-extrabold"
                    : tab.hasError
                    ? "border-rose-400 text-rose-500"
                    : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-dark-text-primary"
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>

                {tab.hasError ? (
                  <span className="size-2 rounded-full bg-rose-500 animate-pulse" />
                ) : tab.id === "basic" && tab.isValid ? (
                  <FiCheck className="size-3.5 text-emerald-500" />
                ) : null}
              </button>
            ))}
          </div>

          {/* Validation Banner if any error */}
          {Object.keys(errors).length > 0 && (
            <div className="px-6 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-100 dark:border-rose-900/30 flex items-center gap-2 text-rose-600 dark:text-rose-400 text-xs font-bold">
              <FiAlertCircle className="size-4 shrink-0" />
              <span>{t("admin:productsUi.missingFieldsError", { fields: Object.values(errors).join(", ") })}</span>
            </div>
          )}

          {/* Scrollable Tab Content Container */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-10 custom-scrollbar bg-slate-50/50 dark:bg-dark-bg/20">
            <form id="product-form" onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-4">
              <ModalGuideBanner>
                {modalTab === "basic" && "Điền tên, giá bán và ảnh đại diện (JPG/PNG/WEBP, tối đa 5MB). Các trường có dấu (*) là bắt buộc."}
                {modalTab === "attributes" && "Chọn danh mục, thương hiệu và thông số kỹ thuật chuẩn để hỗ trợ bộ lọc và AI tìm kiếm. Có thể bấm nút AI để tạo mô tả tự động."}
                {modalTab === "variants" && "Mỗi biến thể cần mã SKU duy nhất, giá bán và tồn kho riêng (≥ 0). Hệ thống sẽ tự cộng tổng tồn kho."}
                {modalTab === "flashsale" && "Giá Flash Sale phải nhỏ hơn giá gốc, thời gian kết thúc phải sau thời gian bắt đầu."}
              </ModalGuideBanner>
              <div className="tab-viewport">
                {modalTab === "basic" && (
                  <TabBasicInfo
                    formData={formData}
                    handleChange={handleChange}
                    imagePreview={imagePreview}
                    handleImageChange={handleImageChange}
                    galleryPreviews={galleryPreviews}
                    handleGalleryChange={handleGalleryChange}
                    handleDeleteGalleryImage={handleDeleteGalleryImage}
                    errors={errors}
                  />
                )}

                {modalTab === "attributes" && (
                  <TabSpecifications
                    formData={formData}
                    handleChange={handleChange}
                    categories={categories}
                    brands={brands}
                    attributes={attributes}
                    handleGenerateDesc={handleGenerateDesc}
                    isGeneratingDesc={isGeneratingDesc}
                  />
                )}

                {modalTab === "variants" && (
                  <TabVariants
                    formData={formData}
                    setFormData={setFormData}
                    editProduct={editProduct}
                    variants={variants}
                    fetchVariants={fetchVariants}
                    errors={errors}
                    attributes={attributes}
                  />
                )}

                {modalTab === "flashsale" && (
                  <TabFlashSale
                    formData={formData}
                    handleChange={handleChange}
                    errors={errors}
                  />
                )}
              </div>
            </form>
          </div>
    </Modal>
  );
};

export default ProductFormModal;
