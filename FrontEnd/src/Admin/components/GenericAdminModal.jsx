import { Image as FiImage, SquarePen as FiEdit3, PlusCircle as FiPlusCircle } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { Button, Modal } from "../../components/UI";

/**
 * Generic Modal for Add/Edit forms in Admin pages
 * Optimized for 6.5" mobile devices (Bottom-Sheet layout) & desktop glassmorphism
 */
const GenericAdminModal = ({
  show,
  onClose,
  title,
  editingItem,
  fields = [],
  onSave,
  saving,
}) => {
  const [formData, setFormData] = useState({});
  const [previews, setPreviews] = useState({});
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
      } else {
        const resetData = {};
        activeFields.forEach((field) => {
          resetData[field.name] =
            field.defaultValue !== undefined ? field.defaultValue : "";
        });
        setFormData(resetData);
        setPreviews({});
      }
    }
  }, [show, editingItem]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e, fieldName) => {
    const file = e.target.files[0];
    if (file) {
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

  const formId = "generic-admin-modal-form";

  return (
    <Modal
      isOpen={Boolean(show)}
      onClose={() => !saving && onClose?.()}
      size="2xl"
      loading={saving}
      loadingMessage="Đang lưu dữ liệu..."
      title={
        <span className="flex items-center gap-3 min-w-0">
          <span className="size-9 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center text-lg shrink-0">
            {editingItem ? <FiEdit3 /> : <FiPlusCircle />}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {editingItem ? `Chỉnh sửa ${title}` : `Thêm mới ${title}`}
          </span>
        </span>
      }
      subtitle="Quản trị hệ thống TienTech"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="secondary" disabled={saving} onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            loading={saving}
            loadingText="Đang lưu..."
          >
            {editingItem ? "Cập Nhật Ngay" : "Tạo Mới Ngay"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {fields.map((field) => (
                  <div
                    key={field.name}
                    className={field.fullWidth ? "md:col-span-2" : ""}
                  >
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2 ml-1">
                      {field.label}{" "}
                      {field.required && <span className="text-rose-500">*</span>}
                    </label>

                    {field.type === "textarea" ? (
                      <textarea
                        name={field.name}
                        value={formData[field.name] || ""}
                        onChange={handleChange}
                        placeholder={field.placeholder}
                        className="w-full bg-slate-50 dark:bg-dark-bg/60 border border-slate-200 dark:border-dark-border rounded-2xl p-4 text-sm font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none min-h-[110px] text-slate-900 dark:text-white placeholder:text-slate-400"
                        required={field.required}
                      />
                    ) : field.type === "select" ? (
                      <select
                        name={field.name}
                        value={formData[field.name] || ""}
                        onChange={handleChange}
                        className="w-full min-h-[44px] bg-slate-50 dark:bg-dark-bg/60 border border-slate-200 dark:border-dark-border rounded-2xl px-4 text-sm font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none appearance-none text-slate-900 dark:text-white dark:[color-scheme:dark] [&>option]:bg-white [&>option]:text-slate-900 dark:[&>option]:bg-dark-surface dark:[&>option]:text-slate-100"
                        required={field.required}
                      >
                        <option value="" className="bg-white text-slate-900 dark:bg-dark-surface dark:text-slate-100">-- Chọn {field.label} --</option>
                        {field.options?.map((opt) => (
                          <option key={opt.value} value={opt.value} className="bg-white text-slate-900 dark:bg-dark-surface dark:text-slate-100">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "image" ? (
                      <div className="space-y-3">
                        <div className="relative group w-full aspect-video bg-slate-50 dark:bg-dark-bg/60 rounded-2xl overflow-hidden border-2 border-dashed border-slate-200 dark:border-dark-border hover:border-blue-500 transition-colors">
                          {previews[field.name] ? (
                            <img
                              src={previews[field.name]}
                              alt="Preview"
                              className="w-full h-full object-contain p-2"
                            />
                          ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                              <FiImage className="text-3xl mb-2 text-blue-500/80" />
                              <span className="text-xs font-bold uppercase tracking-wider">
                                Click hoặc kéo thả ảnh vào đây
                              </span>
                            </div>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleImageChange(e, field.name)}
                            className="absolute inset-0 opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    ) : field.type === "checkbox" ? (
                      <div className="flex items-center gap-3 min-h-[44px] p-3.5 bg-slate-50 dark:bg-dark-bg/60 rounded-2xl border border-slate-200 dark:border-dark-border">
                        <input
                          type="checkbox"
                          name={field.name}
                          checked={!!formData[field.name]}
                          onChange={handleChange}
                          className="size-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {field.placeholder || "Kích hoạt"}
                        </span>
                      </div>
                    ) : (
                      <input
                        type={field.type || "text"}
                        name={field.name}
                        value={formData[field.name] || ""}
                        onChange={handleChange}
                        placeholder={field.placeholder}
                        className="w-full min-h-[44px] bg-slate-50 dark:bg-dark-bg/60 border border-slate-200 dark:border-dark-border rounded-2xl px-4 text-sm font-medium focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                        required={field.required}
                      />
                    )}
                  </div>
                ))}
              </div>
      </form>
    </Modal>
  );
};

export default GenericAdminModal;
