import { Image as FiImage, SquarePen as FiEdit3, PlusCircle as FiPlusCircle, Upload as FiUpload, Trash2 as FiTrash2 } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { FormModal, DirtyFormBanner } from "../../components/shared";
import { ModalGuideBanner, FieldMeta } from "../../components/shared/ModalFieldHelpers";

/**
 * Generic Modal for Add/Edit forms in Admin pages
 * Obsidian Command styling built on shared FormModal (max-h-[90dvh], submit lock on saving).
 */
const GenericAdminModal = ({
  show,
  onClose,
  title,
  subtitle,
  guideNote,
  editingItem,
  fields = [],
  onSave,
  saving,
}) => {
  const { t } = useTranslation(["admin", "common"]);
  const [formData, setFormData] = useState({});
  const [previews, setPreviews] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const fieldsRef = useRef(fields);

  useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  useEffect(() => {
    if (show) {
      const activeFields = fieldsRef.current || [];
      if (editingItem) {
        const initialData = {};
        const initialPreviews = {};
        activeFields.forEach((field) => {
          initialData[field.name] =
            editingItem[field.name] ??
            (field.defaultValue !== undefined ? field.defaultValue : "");
          if (field.type === "image" && editingItem[field.name]) {
            initialPreviews[field.name] = editingItem[field.name];
          }
        });
        setFormData(initialData);
        setPreviews(initialPreviews);
        setIsDirty(false);
      } else {
        const resetData = {};
        activeFields.forEach((field) => {
          resetData[field.name] =
            field.defaultValue !== undefined ? field.defaultValue : "";
        });
        setFormData(resetData);
        setPreviews({});
        setIsDirty(false);
      }
    }
  }, [show, editingItem]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setIsDirty(true);
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e, fieldName) => {
    const file = e.target.files[0];
    if (file) {
      setIsDirty(true);
      setFormData((prev) => ({ ...prev, [`${fieldName}File`]: file }));
      const prevUrl = previews?.[fieldName];
      if (typeof prevUrl === "string" && prevUrl.startsWith("blob:")) {
        URL.revokeObjectURL(prevUrl);
      }
      setPreviews((prev) => ({
        ...prev,
        [fieldName]: URL.createObjectURL(file),
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const inputCls =
    "w-full min-h-[42px] bg-[var(--adm-surface-2)] border border-[var(--adm-border)] hover:border-[var(--adm-border-strong)] rounded-xl px-3.5 text-sm font-medium focus:bg-[var(--adm-surface-1)] focus:border-[var(--adm-accent)] focus:ring-2 focus:ring-[var(--adm-accent-soft)] transition-all outline-none text-[var(--adm-text-1)] placeholder:text-[var(--adm-text-3)]";

  return (
    <FormModal
      isOpen={Boolean(show)}
      onClose={onClose}
      size="2xl"
      formId="generic-admin-modal-form"
      onSubmit={handleSubmit}
      isSubmitting={Boolean(saving)}
      submitLabel={
        editingItem ? t("admin:crud.updateSubmit") : t("admin:crud.createSubmit")
      }
      submittingLabel={t("common:actions.saving")}
      title={
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="size-8 bg-[var(--adm-accent-soft)] border border-[var(--adm-accent-border)] text-[var(--adm-accent)] rounded-lg flex items-center justify-center shrink-0">
            {editingItem ? <FiEdit3 className="size-4" /> : <FiPlusCircle className="size-4" />}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {editingItem
              ? t("admin:crud.editTitle", { entity: title })
              : t("admin:crud.createTitle", { entity: title })}
          </span>
        </span>
      }
      subtitle={
        subtitle ||
        (editingItem
          ? t("admin:crud.editSubtitle", { entity: String(title || "").toLowerCase() })
          : t("admin:crud.createSubtitle", { entity: String(title || "").toLowerCase() }))
      }
    >
      <div className="mb-4 space-y-2.5">
        <DirtyFormBanner visible={isDirty} saving={saving} />
        {guideNote && <ModalGuideBanner>{guideNote}</ModalGuideBanner>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {fields.map((field) => (
          <div
            key={field.name}
            className={field.fullWidth ? "sm:col-span-2" : "min-w-0"}
          >
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1.5">
              {field.label}{" "}
              {field.required && <span className="text-[var(--adm-rose)]">*</span>}
            </label>

            {field.type === "textarea" ? (
              <textarea
                name={field.name}
                value={formData[field.name] ?? ""}
                onChange={handleChange}
                placeholder={field.placeholder}
                minLength={field.minLength}
                maxLength={field.maxLength}
                className={`${inputCls} p-3 min-h-[104px]`}
                required={field.required}
              />
            ) : field.type === "select" ? (
              <select
                name={field.name}
                value={formData[field.name] ?? ""}
                onChange={handleChange}
                className={`${inputCls} cursor-pointer dark:[color-scheme:dark]`}
                required={field.required}
              >
                <option value="">-- {field.label} --</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === "image" ? (
              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[var(--adm-surface-2)]/70 border border-[var(--adm-border)]">
                <div
                  className={`relative group size-20 aspect-square shrink-0 bg-[var(--adm-surface-1)] ${
                    field.variant === "avatar" ? "rounded-full" : "rounded-xl"
                  } overflow-hidden border border-dashed border-[var(--adm-border-strong)] hover:border-[var(--adm-accent)] transition-colors shadow-xs`}
                >
                  {previews[field.name] ? (
                    <img
                      src={previews[field.name]}
                      alt="Preview"
                      className={`w-full h-full ${
                        field.variant === "avatar" ? "object-cover" : "object-contain p-1.5"
                      }`}
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[var(--adm-text-3)]">
                      <FiImage className="size-6 text-[var(--adm-accent)] opacity-75" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white pointer-events-none">
                    <FiUpload className="size-4" />
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageChange(e, field.name)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    aria-label={field.label}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-semibold text-[var(--adm-text-1)]">
                    {previews[field.name] ? t("admin:crud.clickToChangeImage") : t("admin:crud.chooseImageToUpload")}
                  </p>
                  <p className="text-[11px] text-[var(--adm-text-3)]">
                    {field.placeholder || t("admin:crud.imageSupportHint")}
                  </p>
                  {previews[field.name] && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsDirty(true);
                        setPreviews((prev) => {
                          const next = { ...prev };
                          delete next[field.name];
                          return next;
                        });
                        setFormData((prev) => ({
                          ...prev,
                          [field.name]: "",
                          [`${field.name}File`]: null,
                        }));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer pt-0.5"
                    >
                      <FiTrash2 className="size-3" />
                      {t("admin:crud.removeImage")}
                    </button>
                  )}
                </div>
              </div>
            ) : field.type === "checkbox" ? (
              <div className="flex items-center gap-3 min-h-[42px] px-3.5 bg-[var(--adm-surface-2)] rounded-xl border border-[var(--adm-border)]">
                <input
                  type="checkbox"
                  name={field.name}
                  checked={!!formData[field.name]}
                  onChange={handleChange}
                  className="size-4 rounded border-[var(--adm-border-strong)] text-[var(--adm-accent-solid)] focus:ring-[var(--adm-accent)] cursor-pointer"
                />
                <span className="text-xs font-medium text-[var(--adm-text-1)]">
                  {field.placeholder || field.label}
                </span>
              </div>
            ) : (
              <input
                type={field.type || "text"}
                name={field.name}
                value={formData[field.name] ?? ""}
                onChange={handleChange}
                placeholder={field.placeholder}
                minLength={field.minLength}
                maxLength={field.maxLength}
                min={field.min}
                max={field.max}
                step={field.step}
                pattern={field.pattern}
                className={inputCls}
                required={field.required}
              />
            )}
            <FieldMeta
              helperText={field.helperText}
              value={formData[field.name] ?? ""}
              minLength={field.minLength}
              maxLength={field.showCounter !== false ? field.maxLength : undefined}
            />
          </div>
        ))}
      </div>
    </FormModal>
  );
};

export default GenericAdminModal;
