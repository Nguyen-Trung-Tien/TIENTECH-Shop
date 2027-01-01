import { useState, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import i18n from "../../../../i18n";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../../../utils/toastHelper";
import { createProductApi, updateProductApi } from "../../../../api/productApi";
import { generateProductDescriptionApi } from "../../../../api/adminApi";
import { getVariantsByProduct } from "../../../../api/variantApi";

const initialFormState = {
  name: "",
  sku: "",
  description: "",
  price: "",
  discount: "0",
  stock: "0",
  categoryId: "",
  brandId: "",
  isActive: true,
  hasVariants: false,
  isFlashSale: false,
  flashSalePrice: "",
  flashSaleStart: "",
  flashSaleEnd: "",
  flashSaleStock: "",
  flashSaleMaxPerUser: "",
  flashSaleSold: 0,
  imageFile: null,
  specifications: {},
  attributes: {},
  options: [{ name: i18n.t("admin:products.defaultOptionColor"), code: "color", values: [""] }],
  variants: [],
};

export const normalizeVariantAttributes = (v) => {
  if (!v) return {};

  const result = {};

  // 1. Thử lấy từ mảng v.attributes (hệ thống relational AttributeValue)
  const rawAttrs = Array.isArray(v.attributes)
    ? v.attributes
    : typeof v.attributes === "string"
    ? (() => {
        try {
          const parsed = JSON.parse(v.attributes);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })()
    : [];

  if (rawAttrs.length > 0) {
    rawAttrs.forEach((item) => {
      const key =
        item.attribute?.name || item.attributeName || item.name || item.attribute?.code || i18n.t("admin:products.defaultAttrName");
      const val = typeof item === "object" && item !== null ? item.value : item;
      if (key && val != null) {
        result[String(key).trim()] = String(val).trim();
      }
    });
    if (Object.keys(result).length > 0) return result;
  }

  // 2. Thử lấy từ v.attributeValues (JSON object hoặc JSON string)
  let attrValues = v.attributeValues;
  if (typeof attrValues === "string") {
    try {
      attrValues = JSON.parse(attrValues);
    } catch {
      attrValues = null;
    }
  }

  if (attrValues && typeof attrValues === "object" && !Array.isArray(attrValues)) {
    Object.entries(attrValues).forEach(([k, val]) => {
      if (k && val != null) {
        result[String(k).trim()] = String(val).trim();
      }
    });
    if (Object.keys(result).length > 0) return result;
  }

  // 3. Fallback nếu v.attributes là object thông thường (key-value)
  let attrs = v.attributes;
  if (typeof attrs === "string") {
    try {
      attrs = JSON.parse(attrs);
    } catch {
      attrs = null;
    }
  }
  if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
    Object.entries(attrs).forEach(([k, val]) => {
      if (k && val != null) {
        result[String(k).trim()] = String(val).trim();
      }
    });
    if (Object.keys(result).length > 0) return result;
  }

  // 4. Fallback nếu v.attributeValues là mảng
  if (Array.isArray(attrValues) && attrValues.length > 0) {
    attrValues.forEach((item) => {
      const key =
        item.attribute?.name || item.attributeName || item.name || item.attribute?.code || i18n.t("admin:products.defaultAttrName");
      const val = typeof item === "object" && item !== null ? item.value : item;
      if (key && val != null) {
        result[String(key).trim()] = String(val).trim();
      }
    });
  }

  return result;
};

// Helper: Extract existing product options (Color, Storage...) from variants list
export const extractOptionsFromVariants = (variantsList = []) => {
  if (!Array.isArray(variantsList) || variantsList.length === 0) return [];

  const map = new Map(); // key: code -> { name, code, valuesSet }

  variantsList.forEach((v) => {
    const attrsObj = normalizeVariantAttributes(v);

    Object.entries(attrsObj).forEach(([codeOrName, val]) => {
      if (!val) return;
      const key = String(codeOrName).trim();
      const code = key.toLowerCase();
      if (!map.has(code)) {
        map.set(code, {
          name: key,
          code: code,
          valuesSet: new Set([String(val).trim()]),
        });
      } else {
        map.get(code).valuesSet.add(String(val).trim());
      }
    });
  });

  return Array.from(map.values()).map((opt) => ({
    name: opt.name,
    code: opt.code,
    values: Array.from(opt.valuesSet),
  }));
};

export const useProductForm = ({ editProduct, onSuccess, onClose }) => {
  const { t } = useTranslation("admin");
  const [formData, setFormData] = useState(initialFormState);
  const [imagePreview, setImagePreview] = useState(null);
  // Release blob URL when the primary image preview changes or unmounts
  useEffect(() => {
    return () => {
      if (typeof imagePreview === "string" && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [deletedImages, setDeletedImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [saving, setSaving] = useState(false);
  const [isGeneratingDesc, setIsGeneratingDesc] = useState(false);
  const [modalTab, setModalTab] = useState("basic"); // basic, attributes, variants, flashsale
  const [errors, setErrors] = useState({});

  // Reset form to clean state
  const resetForm = useCallback(() => {
    setFormData(initialFormState);
    setImagePreview(null);
    setGalleryFiles([]);
    setGalleryPreviews([]);
    setDeletedImages([]);
    setVariants([]);
    setErrors({});
    setModalTab("basic");
  }, []);

  // Fetch existing variants & extract option structure
  const fetchVariants = async (productId) => {
    try {
      const res = await getVariantsByProduct(productId);
      if (res?.errCode === 0) {
        const fetchedVariants = (res.data || []).map((v) => {
          const normalizedAttr = normalizeVariantAttributes(v);
          return {
            ...v,
            attributes: normalizedAttr,
            attributeValues: normalizedAttr,
          };
        });
        setVariants(fetchedVariants);

        const extractedOptions = extractOptionsFromVariants(fetchedVariants);
        setFormData((prev) => ({
          ...prev,
          variants: fetchedVariants,
          options: extractedOptions.length > 0 ? extractedOptions : prev.options,
        }));
      }
    } catch (err) {
      console.error("Fetch variants error:", err);
    }
  };

  // Initialize form when editProduct is provided
  const initFormWithProduct = useCallback((product) => {
    if (!product) {
      resetForm();
      return;
    }

    // Map attributes from product junction table & legacy specs
    const productAttrs = {};
    if (product.attributes && Array.isArray(product.attributes)) {
      product.attributes.forEach((attrVal) => {
        if (attrVal.attribute) {
          productAttrs[attrVal.attribute.code] = attrVal.value;
        }
      });
    }

    let legacySpecs = product.specifications || {};
    if (typeof legacySpecs === "string") {
      try {
        legacySpecs = JSON.parse(legacySpecs);
      } catch {
        legacySpecs = {};
      }
    }

    const normalizedSpecs = {};
    if (typeof legacySpecs === "object" && legacySpecs !== null) {
      Object.entries(legacySpecs).forEach(([k, v]) => {
        normalizedSpecs[k.toLowerCase()] = v;
      });
    }

    const mergedAttrs = { ...normalizedSpecs, ...productAttrs };

    // Extract options if explicitly stored in product
    let parsedOptions = [{ name: i18n.t("admin:products.defaultOptionColor"), code: "color", values: [""] }];
    if (product.options) {
      let rawOpt = product.options;
      if (typeof rawOpt === "string") {
        try { rawOpt = JSON.parse(rawOpt); } catch { rawOpt = []; }
      }
      if (Array.isArray(rawOpt) && rawOpt.length > 0) {
        parsedOptions = rawOpt;
      }
    }

    let initialVariantsList = [];
    if (product.variants && Array.isArray(product.variants) && product.variants.length > 0) {
      initialVariantsList = product.variants.map((v) => {
        const normalizedAttr = normalizeVariantAttributes(v);
        return {
          ...v,
          attributes: normalizedAttr,
          attributeValues: normalizedAttr,
        };
      });
      setVariants(initialVariantsList);
    }

    const extractedOptsFromProduct = extractOptionsFromVariants(initialVariantsList);

    const toLocalDateTimeInput = (value) => {
      if (!value) return "";
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return "";
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    setFormData({
      name: product.name || "",
      sku: product.sku || "",
      description: product.description || "",
      price: product.basePrice || product.price || "",
      discount: product.discount || "0",
      stock: product.totalStock != null ? String(product.totalStock) : (product.stock != null ? String(product.stock) : "0"),
      categoryId: product.categoryId || "",
      brandId: product.brandId || "",
      isActive: product.isActive ?? true,
      hasVariants: Boolean(product.hasVariants),
      isFlashSale: product.isFlashSale ?? false,
      flashSalePrice: product.flashSalePrice || "",
      flashSaleStart: toLocalDateTimeInput(product.flashSaleStart),
      flashSaleEnd: toLocalDateTimeInput(product.flashSaleEnd),
      flashSaleStock: product.flashSaleStock != null ? String(product.flashSaleStock) : "",
      flashSaleMaxPerUser: product.flashSaleMaxPerUser != null ? String(product.flashSaleMaxPerUser) : "",
      flashSaleSold: product.flashSaleSold != null ? Number(product.flashSaleSold) : 0,
      attributes: mergedAttrs,
      specifications: legacySpecs,
      options: extractedOptsFromProduct.length > 0 ? extractedOptsFromProduct : parsedOptions,
      variants: initialVariantsList,
      imageFile: null,
    });

    const primaryImgUrl =
      product.images?.find((img) => img.isPrimary)?.imageUrl ||
      product.images?.[0]?.imageUrl ||
      product.image ||
      null;

    setImagePreview(primaryImgUrl);
    setGalleryPreviews(product.images?.map((img) => img.imageUrl) || []);
    setGalleryFiles([]);
    setDeletedImages([]);
    setErrors({});

    // Fetch existing variants from API to ensure sync
    if (product.id) {
      fetchVariants(product.id);
    }
  }, [resetForm]);

  // Handle simple input changes
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  // Handle Primary Image upload
  const handleImageChange = (e) => {
    const file = e.target?.files?.[0] || e;
    if (file && file instanceof File) {
      setFormData((prev) => ({ ...prev, imageFile: file }));
      setImagePreview(URL.createObjectURL(file));
      if (errors.image) setErrors((prev) => ({ ...prev, image: null }));
    }
  };

  // Handle Gallery Images upload
  const handleGalleryChange = (e) => {
    const files = Array.from(e.target?.files || []);
    if (files.length > 0) {
      setGalleryFiles((prev) => [...prev, ...files]);
      const newPreviews = files.map((file) => URL.createObjectURL(file));
      setGalleryPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  // Handle deleting a gallery image
  const handleDeleteGalleryImage = (idx) => {
    const urlToRemove = galleryPreviews[idx];

    if (editProduct?.images?.some((img) => img.imageUrl === urlToRemove)) {
      setDeletedImages((prev) => [...prev, urlToRemove]);
    } else {
      const oldImagesCount = editProduct?.images?.length || 0;
      if (idx >= oldImagesCount) {
        const fileIdx = idx - oldImagesCount;
        setGalleryFiles((prev) => prev.filter((_, i) => i !== fileIdx));
      }
    }

    if (typeof urlToRemove === "string" && urlToRemove.startsWith("blob:")) {
      URL.revokeObjectURL(urlToRemove);
    }
    setGalleryPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  // AI Description Generator
  const handleGenerateDesc = async () => {
    if (!formData.name?.trim()) {
      showWarningToast(t("products.aiWarnNameRequired"));
      return;
    }
    setIsGeneratingDesc(true);
    try {
      const keywords = Object.values(formData.attributes || {})
        .map((v) => (typeof v === "object" ? v.value || "" : v))
        .filter(Boolean)
        .join(", ");
      const res = await generateProductDescriptionApi(formData.name, keywords);
      if (res.errCode === 0) {
        setFormData((prev) => ({ ...prev, description: res.data }));
        showSuccessToast(t("products.aiDescSuccess"));
      } else {
        showErrorToast(res.errMessage, t("products.aiDescError"));
      }
    } catch (e) {
      console.error(e);
      showErrorToast(e, t("products.aiDescNetworkError"));
    } finally {
      setIsGeneratingDesc(false);
    }
  };

  // Form Validation
  const validateForm = () => {
    const newErrors = {};
    if (!formData.name?.trim()) {
      newErrors.name = t("products.validNameRequired");
    }
    if (!formData.price || Number(formData.price) < 0) {
      newErrors.price = t("products.validPriceInvalid");
    }

    // Variant Validation
    if (formData.hasVariants) {
      const activeVariants = (formData.variants && formData.variants.length > 0) ? formData.variants : variants;
      if (!activeVariants || activeVariants.length === 0) {
        newErrors.variants = t("products.validVariantsRequired");
      } else {
        const invalidVariants = activeVariants.filter(
          (v) => !v.sku?.trim() || v.price === "" || Number(v.price) < 0
        );
        if (invalidVariants.length > 0) {
          newErrors.variants = t("products.validVariantsInvalid");
        }
      }
    }

    // Flash Sale Validation
    if (formData.isFlashSale) {
      if (!formData.flashSalePrice || Number(formData.flashSalePrice) <= 0) {
        newErrors.flashSalePrice = t("products.validFlashSalePricePositive");
      }
      if (Number(formData.flashSalePrice) >= Number(formData.price)) {
        newErrors.flashSalePrice = t("products.validFlashSalePriceLower");
      }
      if (formData.flashSaleStart && formData.flashSaleEnd) {
        if (new Date(formData.flashSaleEnd) <= new Date(formData.flashSaleStart)) {
          newErrors.flashSaleEnd = t("products.validFlashSaleEndAfterStart");
        }
      }
    }

    setErrors(newErrors);
    return newErrors;
  };

  // Form Submit Handler
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      showErrorToast(t("products.submitValidationError"));
      if (validationErrors.name || validationErrors.price) setModalTab("basic");
      else if (validationErrors.variants) setModalTab("variants");
      else if (validationErrors.flashSalePrice || validationErrors.flashSaleEnd) setModalTab("flashsale");
      return;
    }

    const data = new FormData();

    let finalVariants = [];
    if (formData.hasVariants) {
      const activeVariantsList = (formData.variants && formData.variants.length > 0) ? formData.variants : variants;
      finalVariants = activeVariantsList.map((v) => {
        const normalizedAttr = normalizeVariantAttributes(v);
        return {
          ...v,
          price: v.price !== "" && v.price != null ? Number(v.price) : Number(formData.price || 0),
          stock: v.stock !== "" && v.stock != null ? Number(v.stock) : Number(formData.stock || 0),
          attributes: normalizedAttr,
          attributeValues: normalizedAttr,
        };
      });
    }

    const rawMergedSpecs = {
      ...(formData.specifications && typeof formData.specifications === "object"
        ? formData.specifications
        : {}),
      ...(formData.attributes && typeof formData.attributes === "object"
        ? formData.attributes
        : {}),
    };
    const finalSpecs = {};
    Object.entries(rawMergedSpecs).forEach(([k, v]) => {
      const normalizedKey = String(k || "").trim().toLowerCase();
      const normalizedVal = v != null ? String(v).trim() : "";
      if (normalizedKey && normalizedVal) {
        finalSpecs[normalizedKey] = normalizedVal;
      }
    });

    if (formData.imageFile) {
      data.append("image", formData.imageFile);
    } else if (imagePreview && typeof imagePreview === "string") {
      data.append("image", imagePreview);
    }

    Object.keys(formData).forEach((key) => {
      if (key === "imageFile") return;
      if (["attributes", "variants", "options", "specifications"].includes(key)) {
        let value;
        if (key === "variants") value = finalVariants;
        else if (key === "specifications" || key === "attributes") value = finalSpecs;
        else value = formData[key];

        data.append(key, JSON.stringify(value));
      } else if (formData[key] !== null && formData[key] !== "" && key !== "attributes") {
        data.append(key, formData[key]);
      }
    });

    data.set("hasVariants", Boolean(formData.hasVariants));

    if (!formData.hasVariants) {
      const stockVal = formData.stock !== "" && formData.stock != null ? Number(formData.stock) : 0;
      data.set("stock", stockVal);
      data.set("totalStock", stockVal);
      data.set("variants", JSON.stringify([]));
    }

    galleryFiles.forEach((file) => data.append("images", file));

    if (deletedImages.length > 0) {
      data.append("deletedImages", JSON.stringify(deletedImages));
    }

    setSaving(true);
    try {
      let res;
      if (editProduct) {
        res = await updateProductApi(editProduct.id, data);
      } else {
        res = await createProductApi(data);
      }

      if (res.errCode === 0) {
        showSuccessToast(
          editProduct ? t("products.updateSuccess") : t("products.createSuccess")
        );
        resetForm();
        if (onSuccess) onSuccess();
        if (onClose) onClose();
      } else {
        showErrorToast(res.errMessage, t("products.saveError"));
      }
    } catch (error) {
      console.error("Submit product form error:", error);
      showErrorToast(error, t("products.saveSystemError"));
    } finally {
      setSaving(false);
    }
  };

  const isDirty = Boolean(
    formData.name !== (editProduct?.name || "") ||
      String(formData.price || "") !== String(editProduct?.basePrice ?? editProduct?.price ?? "") ||
      Boolean(formData.imageFile) ||
      galleryFiles.length > 0 ||
      deletedImages.length > 0
  );

  return {
    formData,
    setFormData,
    imagePreview,
    galleryPreviews,
    saving,
    isDirty,
    isGeneratingDesc,
    modalTab,
    setModalTab,
    errors,
    variants,
    handleChange,
    handleImageChange,
    handleGalleryChange,
    handleDeleteGalleryImage,
    handleGenerateDesc,
    handleSubmit,
    initFormWithProduct,
    fetchVariants,
    resetForm,
  };
};
