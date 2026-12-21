import { useTranslation } from "react-i18next";
import { Plus as FiPlus, Trash2 as FiTrash2, Check as FiCheck, Layers as FiLayers, AlertTriangle as FiAlertTriangle } from "lucide-react";
import React, { useState, useEffect } from "react";
import {
  showErrorToast,
  showSuccessToast,
  showInfoToast,
} from "../../../utils/toastHelper";

import { deleteVariant, updateVariant } from "../../../api/variantApi";
import { ConfirmModal } from "../../../components/ui/Modal";
import VariantMatrixGenerator from "./components/VariantManager/VariantMatrixGenerator";
import VariantBulkToolbar from "./components/VariantManager/VariantBulkToolbar";

const VariantManager = ({
  productId,
  initialVariants = [],
  formData,
  setFormData,
  onRefresh,
  attributes = [],
}) => {
  const { t } = useTranslation("admin");
  const [loading, setLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    v: null,
    idx: null,
  });

  const [localOptions, setLocalOptions] = useState(
    formData?.options?.length > 0
      ? formData.options
      : [{ name: t("products.defaultOptionColor"), code: "color", values: [""] }]
  );

  useEffect(() => {
    if (formData?.options) {
      setLocalOptions(
        formData.options.length > 0
          ? formData.options
          : [{ name: t("products.defaultOptionColor"), code: "color", values: [""] }]
      );
    }
  }, [formData?.options, t]);

  const currentVariants =
    formData.variants && formData.variants.length > 0
      ? formData.variants
      : initialVariants;

  // Apply Bulk values across all variants
  const handleApplyBulk = ({ price, discount, stock }) => {
    const updated = currentVariants.map((v) => ({
      ...v,
      price: price !== undefined ? price : v.price,
      discount: discount !== undefined ? discount : (v.discount || 0),
      stock: stock !== undefined ? stock : v.stock,
    }));

    setFormData((prev) => ({ ...prev, variants: updated, hasVariants: true }));
  };

  // Update a single variant field inline
  const handleUpdateVariantField = (idx, field, value) => {
    const newVariants = [...currentVariants];
    newVariants[idx] = { ...newVariants[idx], [field]: value };
    setFormData((prev) => ({ ...prev, variants: newVariants, hasVariants: true }));
  };

  // Update single variant attribute inline
  const handleUpdateVariantAttr = (idx, key, value) => {
    const newVariants = [...currentVariants];
    const v = { ...newVariants[idx] };
    v.attributes = { ...(v.attributes || {}), [key]: value };
    newVariants[idx] = v;
    setFormData((prev) => ({ ...prev, variants: newVariants, hasVariants: true }));
  };

  // Save specific variant if editing existing DB product
  const handleSaveVariant = async (v) => {
    if (productId && v.id) {
      setLoading(true);
      try {
        const res = await updateVariant(v.id, v);
        if (res.errCode === 0) {
          showSuccessToast(t("productsUi.variantSavedSuccess"));
          if (onRefresh) onRefresh();
        } else {
          showErrorToast(res.errMessage || t("productsUi.variantUpdateFail"));
        }
      } catch (err) {
        console.error(err);
        showErrorToast(t("productsUi.variantUpdateErr"));
      } finally {
        setLoading(false);
      }
    } else {
      showSuccessToast(t("productsUi.variantSpecsUpdated"));
    }
  };

  // Handle Delete
  const handleDelete = (v, idx) => {
    setConfirmModal({ show: true, v, idx });
  };

  const onConfirmDelete = async () => {
    const { v, idx } = confirmModal;
    const isRealNumericId =
      v?.id && (typeof v.id === "number" || /^\d+$/.test(String(v.id)));

    if (productId && isRealNumericId) {
      try {
        const res = await deleteVariant(v.id);
        if (res?.errCode === 0) {
          showSuccessToast(t("productsUi.variantDeletedSuccess"));
        }
      } catch (err) {
        console.error("Delete variant error:", err);
      }
    } else {
      showInfoToast(t("productsUi.variantDeletedInfo"));
    }

    // Always remove from local state to reflect change immediately
    const filtered = currentVariants.filter((_, i) => i !== idx);
    setFormData((prev) => ({
      ...prev,
      variants: filtered,
      hasVariants: filtered.length > 0,
    }));

    if (onRefresh && isRealNumericId) onRefresh();
    setConfirmModal({ show: false, v: null, idx: null });
  };

  // Add Manual Single Variant
  const addManualVariant = () => {
    const newV = {
      sku: `${formData.sku || "SKU"}-VAR-${currentVariants.length + 1}`,
      price: formData.price || 0,
      discount: 0,
      stock: formData.stock || 0,
      attributes: { [t("products.defaultOptionColor")]: t("products.defaultAttrValue") },
      attributeValues: { [t("products.defaultOptionColor")]: t("products.defaultAttrValue") },
      isActive: true,
    };
    setFormData((prev) => ({
      ...prev,
      variants: [...currentVariants, newV],
      hasVariants: true,
    }));
  };

  return (
    <div className="space-y-6">
      {/* Matrix Auto-Generator */}
      <VariantMatrixGenerator
        localOptions={localOptions}
        setLocalOptions={setLocalOptions}
        formData={formData}
        setFormData={setFormData}
        attributes={attributes}
      />

      {/* Bulk Apply Toolbar */}
      {currentVariants.length > 0 && (
        <VariantBulkToolbar
          variantsCount={currentVariants.length}
          onApplyBulk={handleApplyBulk}
        />
      )}

      {/* Variants List Header */}
      <div className="flex items-center justify-between pt-2">
        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-dark-text-primary flex items-center gap-2">
          <FiLayers className="size-4 text-indigo-600 shrink-0" /> {t("productsUi.variantsListTitle", { count: currentVariants.length })}
        </h4>
        <button
          type="button"
          onClick={addManualVariant}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-dark-bg hover:bg-indigo-50 dark:hover:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs font-bold transition-all cursor-pointer"
        >
          <FiPlus className="size-4 shrink-0" /> {t("productsUi.addManualVariantBtn")}
        </button>
      </div>

      {/* Variant Cards List */}
      {currentVariants.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-dark-surface rounded-3xl border-2 border-dashed border-slate-200 dark:border-dark-border">
          <FiLayers className="size-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
            {t("productsUi.noVariantsTitle")}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {t("productsUi.noVariantsDesc")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {currentVariants.map((v, idx) => {
            const attrObj = v.attributes || v.attributeValues || {};
            const attrLabel =
              Object.entries(attrObj)
                .map(([k, val]) => `${val}`)
                .join(" / ") || t("productsUi.variantFallbackName", { index: idx + 1 });

            const isSkuInvalid = !v.sku?.trim();
            const isPriceInvalid = v.price === "" || Number(v.price) < 0;
            const isVariantInvalid = isSkuInvalid || isPriceInvalid;

            return (
              <div
                key={idx}
                className={`p-4 rounded-2xl bg-white dark:bg-dark-surface border ${
                  isVariantInvalid
                    ? "border-rose-400 bg-rose-50/20 dark:bg-rose-950/20"
                    : "border-slate-200 dark:border-dark-border"
                } shadow-sm hover:border-indigo-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4`}
              >
                {/* Variant Title & Attributes */}
                <div className="flex items-center gap-3 min-w-[200px]">
                  <div className={`size-10 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                    isVariantInvalid
                      ? "bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400"
                      : "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"
                  }`}>
                    #{idx + 1}
                  </div>
                  <div>
                    <h5 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>{attrLabel}</span>
                      {isVariantInvalid && (
                        <span className="text-[9px] font-bold text-rose-500 uppercase">
                          {t("productsUi.dataErrorLabel")}
                        </span>
                      )}
                    </h5>
                    <p className="text-[10px] font-mono text-slate-400 dark:text-dark-text-secondary flex items-center gap-1">
                      SKU:{" "}
                      {v.sku || (
                        <span className="inline-flex items-center gap-1 text-amber-500">
                          <FiAlertTriangle className="size-3" aria-hidden="true" />
                          <span>{t("productsUi.noSkuLabel")}</span>
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Inline Controls: Price, Discount, Stock, SKU */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1 max-w-xl">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-slate-400">SKU *</span>
                    <input
                      className={`input-modern h-9 font-mono text-xs px-2.5 bg-slate-50 dark:bg-dark-bg ${
                        isSkuInvalid ? "border-rose-400 focus:ring-rose-500" : ""
                      }`}
                      value={v.sku || ""}
                      onChange={(e) => handleUpdateVariantField(idx, "sku", e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-slate-400">{t("productsUi.origPriceLabel")}</span>
                    <input
                      type="number"
                      min="0"
                      className={`input-modern h-9 font-bold text-xs px-2.5 bg-slate-50 dark:bg-dark-bg ${
                        isPriceInvalid ? "border-rose-400 focus:ring-rose-500" : ""
                      }`}
                      value={v.price || 0}
                      onChange={(e) => handleUpdateVariantField(idx, "price", Math.max(0, Number.parseFloat(e.target.value) || 0))}
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-indigo-600 dark:text-indigo-400">{t("productsUi.discPctLabel")}</span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className="input-modern h-9 font-bold text-xs px-2.5 bg-slate-50 dark:bg-dark-bg border-indigo-200 focus:ring-indigo-500"
                      placeholder="0"
                      value={v.discount ?? 0}
                      onChange={(e) => handleUpdateVariantField(idx, "discount", Math.min(100, Math.max(0, Number.parseFloat(e.target.value) || 0)))}
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-slate-400">{t("productsUi.stockColLabel")}</span>
                    <input
                      type="number"
                      min="0"
                      className="input-modern h-9 font-bold text-xs px-2.5 bg-slate-50 dark:bg-dark-bg"
                      value={v.stock || 0}
                      onChange={(e) => handleUpdateVariantField(idx, "stock", Math.max(0, Number.parseInt(e.target.value, 10) || 0))}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {productId && v.id && (
                    <button
                      type="button"
                      onClick={() => handleSaveVariant(v)}
                      disabled={loading}
                      className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-100 transition-all text-xs font-bold"
                      title={t("productsUi.saveVariantTitle")}
                    >
                      <FiCheck size={16} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(v, idx)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all"
                    title={t("productsUi.deleteVariantTitle")}
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={confirmModal.show}
        onClose={() => setConfirmModal({ show: false, v: null, idx: null })}
        onConfirm={onConfirmDelete}
        title={t("productsUi.deleteVariantModalTitle")}
        message={t("productsUi.deleteVariantModalMsg")}
        confirmText={t("productsUi.deleteVariantConfirm")}
        variant="danger"
      />
    </div>
  );
};

export default VariantManager;
