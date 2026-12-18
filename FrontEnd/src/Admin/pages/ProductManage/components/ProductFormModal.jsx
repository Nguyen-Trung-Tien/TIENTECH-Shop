import { X as FiX, Info as FiInfo, Layers as FiLayers, Package as FiPackage, Zap as FiZap, Check as FiCheck, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../components/ui";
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
    <AnimatePresence>
      {showModal && (
        <div key="product-form-modal-overlay" className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6">
        {/* Backdrop */}
        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleCloseModal}
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity"
        />

        {/* Dialog Container */}
        <Motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.97 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
          className="relative w-full max-w-5xl max-h-[90dvh] bg-slate-50 dark:bg-dark-surface rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200/80 dark:border-dark-border transition-colors duration-300"
        >
          {/* Mobile Drag Pill */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden bg-slate-100 dark:bg-dark-bg/60">
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-dark-border" />
          </div>

          {/* Modal Header */}
          <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-dark-border flex items-center justify-between bg-white dark:bg-dark-bg/60">
            <div className="min-w-0">
              <h3 className="text-base sm:text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5 flex-wrap">
                <span>{editProduct ? t("admin:products.editProduct") : t("admin:products.addProduct")}</span>
                {isBasicValid && (
                  <span className="px-2.5 py-0.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    <FiCheck className="size-3.5 shrink-0" /> {t("admin:productsUi.readyToPublish")}
                  </span>
                )}
              </h3>
              <p className="text-[11px] font-medium text-slate-400 dark:text-dark-text-secondary mt-0.5">
                {t("admin:productsUi.modalSubtitle")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label={t("admin:productsUi.closeAria")}
              className="size-10 sm:size-9 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-bg hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer border border-slate-200/60 dark:border-dark-border shrink-0 active:scale-95"
            >
              <FiX className="size-5" />
            </button>
          </div>

          {/* Modal Step Navigation Bar */}
          <div className="px-4 sm:px-10 py-0 border-b border-slate-200 dark:border-dark-border bg-white dark:bg-dark-surface flex items-center gap-4 sm:gap-6 overflow-x-auto custom-scrollbar">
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
            <form id="product-form" onSubmit={handleSubmit} className="max-w-4xl mx-auto">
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

          {/* Sticky Bottom Action Footer */}
          <div className="px-6 sm:px-10 py-4 sm:py-5 border-t border-slate-200 dark:border-dark-border bg-white dark:bg-dark-bg flex items-center justify-between shadow-lg">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={handleCloseModal}
            >
              {t("common:actions.cancel")}
            </Button>
            <div className="flex items-center gap-4">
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
          </div>
        </Motion.div>
      </div>
      )}
    </AnimatePresence>
  );
};

export default ProductFormModal;
