import { useTranslation } from "react-i18next";
import { Layers as FiLayers, AlertCircle as FiAlertCircle } from "lucide-react";
import React from "react";
import { m as Motion } from "framer-motion";
import VariantManager from "../../VariantManager";

const TabVariants = ({
  formData,
  setFormData,
  editProduct,
  variants,
  fetchVariants,
  errors = {},
  attributes = [],
}) => {
  const { t } = useTranslation("admin");
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {errors?.variants && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 flex items-center gap-3 text-rose-600 dark:text-rose-400 text-xs font-bold shadow-sm">
          <FiAlertCircle className="size-5 shrink-0" />
          <span>{errors.variants}</span>
        </div>
      )}

      {!formData.hasVariants ? (
        <div className="p-12 text-center bg-white dark:bg-dark-surface rounded-3xl border-2 border-dashed border-slate-200 dark:border-dark-border space-y-4">
          <div className="size-16 rounded-full bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
            <FiLayers className="size-6" />
          </div>
          <div>
            <h4 className="text-sm font-black uppercase tracking-wider text-slate-800 dark:text-dark-text-primary">
              {t("productsUi.variantsDisabledTitle")}
            </h4>
            <p className="text-xs text-slate-400 dark:text-dark-text-secondary max-w-sm mx-auto mt-1">
              {t("productsUi.variantsDisabledDesc")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormData((prev) => ({ ...prev, hasVariants: true }))}
            className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-200 dark:shadow-none transition-all cursor-pointer"
          >
            {t("productsUi.enableVariantsNow")}
          </button>
        </div>
      ) : (
        <VariantManager
          productId={editProduct?.id}
          initialVariants={editProduct ? variants : formData.variants}
          formData={formData}
          setFormData={setFormData}
          onRefresh={editProduct ? () => fetchVariants(editProduct.id) : null}
          errors={errors}
          attributes={attributes}
        />
      )}
    </div>
  );
};

export default TabVariants;
