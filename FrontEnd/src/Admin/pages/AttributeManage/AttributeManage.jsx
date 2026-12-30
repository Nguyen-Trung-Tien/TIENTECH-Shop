import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { Plus, Trash2, SlidersHorizontal, RefreshCw, X, Check, AlertCircle } from "lucide-react";
import { Modal, Button, EmptyState } from "../../../components/ui";
import { SuccessBurst } from "../../../components/ui/SuccessBurst";
import AdminPageShell from "../../components/AdminPageShell";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
import {
  getAllAttributesApi,
  createAttributeApi,
  deleteAttributeApi,
  addAttributeValueApi,
  deleteAttributeValueApi,
} from "../../../api/attributeApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import { catalogQueryKeys } from "../../../features/shared/queries/catalogQueries";

const PAGE_SIZE = 8;
const CODE_PATTERN = /^[a-z0-9_]+$/;

const AttributeManage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { confirm } = useDialog();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [valueErrors, setValueErrors] = useState({});
  const [newValues, setNewValues] = useState({});
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createSuccessBurst, setCreateSuccessBurst] = useState(false);
  const [recentlyCreatedId, setRecentlyCreatedId] = useState(null);
  const [page, setPage] = useState(1);

  const closeTimerRef = useRef(null);
  const highlightTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-attributes"],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAllAttributesApi();
      return res?.data ?? res ?? [];
    },
  });

  const attributes = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const totalPages = Math.max(1, Math.ceil(attributes.length / PAGE_SIZE));
  const pagedAttributes = attributes.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const validateCreateForm = (rawName, rawCode) => {
    const errors = {};
    const trimmedName = rawName.trim();
    const trimmedCode = rawCode.trim();

    if (!trimmedName) {
      errors.name = t("attributes.validation.nameRequired");
    } else if (trimmedName.length < 2) {
      errors.name = t("attributes.validation.nameMin");
    } else if (trimmedName.length > 100) {
      errors.name = t("attributes.validation.nameMax");
    } else if (
      attributes.some((a) => String(a.name || "").trim().toLowerCase() === trimmedName.toLowerCase())
    ) {
      errors.name = t("attributes.validation.nameDuplicate");
    }

    if (trimmedCode) {
      if (trimmedCode.length > 60) {
        errors.code = t("attributes.validation.codeMax");
      } else if (!CODE_PATTERN.test(trimmedCode)) {
        errors.code = t("attributes.validation.codeInvalid");
      } else if (
        attributes.some((a) => String(a.code || "").trim().toLowerCase() === trimmedCode.toLowerCase())
      ) {
        errors.code = t("attributes.validation.codeDuplicate");
      }
    }

    return errors;
  };

  const resetCreateModal = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setName("");
    setCode("");
    setFormErrors({});
    setCreateSuccessBurst(false);
    setIsCreateOpen(false);
  };

  const createMutation = useMutation({
    mutationFn: () => createAttributeApi({ name: name.trim(), code: code.trim() || undefined }),
    onSuccess: (res) => {
      const created = res?.data ?? res;
      showSuccessToast(t("attributes.createSuccess"));
      setCreateSuccessBurst(true);
      setPage(1);

      if (created && typeof created === "object" && created.id) {
        queryClient.setQueryData(["admin-attributes"], (old) => {
          const list = Array.isArray(old) ? old : [];
          return [{ ...created, values: created.values || [] }, ...list];
        });
        setRecentlyCreatedId(created.id);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => setRecentlyCreatedId(null), 2600);
      }
      queryClient.invalidateQueries({ queryKey: catalogQueryKeys.attributes });

      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      closeTimerRef.current = setTimeout(() => {
        setName("");
        setCode("");
        setFormErrors({});
        setCreateSuccessBurst(false);
        setIsCreateOpen(false);
      }, 700);
    },
    onError: (err) => {
      const errCode = err?.response?.data?.error?.code;
      showErrorToast(errCode || t("attributes.createError"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAttributeApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("attributes.deleteSuccess"));
      queryClient.setQueryData(["admin-attributes"], (old) =>
        Array.isArray(old) ? old.filter((attr) => attr.id !== id) : old,
      );
      queryClient.invalidateQueries({ queryKey: catalogQueryKeys.attributes });
    },
    onError: (err) => {
      showErrorToast(
        err?.response?.data?.error?.code === "ATTRIBUTE_IN_USE"
          ? t("attributes.inUseError")
          : t("attributes.deleteError"),
      );
    },
  });

  const addValueMutation = useMutation({
    mutationFn: ({ id, value }) => addAttributeValueApi(id, value),
    onSuccess: (res, vars) => {
      const createdVal = res?.data ?? res;
      setNewValues((prev) => ({ ...prev, [vars.id]: "" }));
      setValueErrors((prev) => ({ ...prev, [vars.id]: "" }));
      showSuccessToast(t("attributes.valueAdded"));
      if (createdVal && typeof createdVal === "object" && createdVal.id) {
        queryClient.setQueryData(["admin-attributes"], (old) =>
          Array.isArray(old)
            ? old.map((attr) =>
                attr.id === vars.id
                  ? { ...attr, values: [...(attr.values || []), createdVal] }
                  : attr,
              )
            : old,
        );
      }
      queryClient.invalidateQueries({ queryKey: catalogQueryKeys.attributes });
    },
    onError: () => showErrorToast(t("attributes.valueAddError")),
  });

  const deleteValueMutation = useMutation({
    mutationFn: (valueId) => deleteAttributeValueApi(valueId),
    onSuccess: (_res, valueId) => {
      showSuccessToast(t("attributes.valueDeleted"));
      queryClient.setQueryData(["admin-attributes"], (old) =>
        Array.isArray(old)
          ? old.map((attr) => ({
              ...attr,
              values: (attr.values || []).filter((v) => v.id !== valueId),
            }))
          : old,
      );
      queryClient.invalidateQueries({ queryKey: catalogQueryKeys.attributes });
    },
    onError: (err) => {
      showErrorToast(
        err?.response?.data?.error?.code === "ATTRIBUTE_VALUE_IN_USE"
          ? t("attributes.valueInUse")
          : t("attributes.valueDeleteError"),
      );
    },
  });

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    if (createMutation.isPending || createSuccessBurst) return;
    const errors = validateCreateForm(name, code);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    createMutation.mutate();
  };

  const handleAddValue = (e, attr) => {
    e.preventDefault();
    const trimmed = (newValues[attr.id] || "").trim();
    if (!trimmed) {
      setValueErrors((prev) => ({ ...prev, [attr.id]: t("attributes.validation.valueRequired") }));
      return;
    }
    if (trimmed.length > 80) {
      setValueErrors((prev) => ({ ...prev, [attr.id]: t("attributes.validation.valueMax") }));
      return;
    }
    const duplicate = (attr.values || []).some(
      (v) => String(v.value || "").trim().toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      setValueErrors((prev) => ({ ...prev, [attr.id]: t("attributes.validation.valueDuplicate") }));
      return;
    }
    setValueErrors((prev) => ({ ...prev, [attr.id]: "" }));
    addValueMutation.mutate({ id: attr.id, value: trimmed });
  };

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg adm-btn-primary flex items-center justify-center shrink-0">
            <SlidersHorizontal className="size-4.5" aria-hidden="true" />
          </span>
          <span>{t("attributes.title")}</span>
        </span>
      }
      subtitle={t("attributes.subtitle")}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="h-9 px-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] hover:border-[var(--adm-accent-border)] text-xs font-semibold text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
            aria-label={t("attributes.refresh")}
          >
            <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
            <span className="hidden sm:inline">{t("attributes.refresh")}</span>
          </button>
          <Motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              setFormErrors({});
              setCreateSuccessBurst(false);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs sm:text-sm font-semibold adm-btn-primary cursor-pointer shadow-sm hover:shadow-md transition-shadow"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>{t("attributes.addBtn")}</span>
          </Motion.button>
        </div>
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)] animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            {t("attributes.loadError")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="h-9 px-4 rounded-lg text-xs font-semibold adm-btn-primary cursor-pointer"
          >
            {t("attributes.retry")}
          </button>
        </div>
      ) : attributes.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title={t("attributes.empty")}
          description={t("attributes.emptyDesc")}
          actionText={t("attributes.addBtn")}
          onAction={() => {
            setFormErrors({});
            setCreateSuccessBurst(false);
            setIsCreateOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pagedAttributes.map((attr) => {
            const isHighlighted = recentlyCreatedId === attr.id;
            const valError = valueErrors[attr.id];
            return (
              <Motion.div
                key={attr.id}
                layout
                initial={isHighlighted ? { scale: 0.97, opacity: 0.7 } : false}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
                className={`adm-panel p-5 space-y-4 min-w-0 transition-all duration-300 ${
                  isHighlighted
                    ? "ring-2 ring-emerald-500/70 bg-emerald-500/[0.04] border-emerald-500/50"
                    : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {attr.name}
                    </h2>
                    <p className="text-xs font-mono text-slate-500">{attr.code}</p>
                  </div>
                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() =>
                      confirm({
                        title: t("attributes.deleteTitle"),
                        message: t("attributes.deleteMessage", { name: attr.name }),
                        confirmText: t("attributes.delete"),
                        variant: "danger",
                        onConfirm: () => deleteMutation.mutateAsync(attr.id),
                      })
                    }
                    className="p-2 rounded-lg text-rose-600 hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer"
                    aria-label={t("attributes.delete")}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(attr.values || []).map((val) => (
                    <span
                      key={val.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    >
                      {val.value}
                      <button
                        type="button"
                        disabled={deleteValueMutation.isPending}
                        onClick={() =>
                          confirm({
                            title: t("attributes.deleteValueTitle"),
                            message: t("attributes.deleteValueMessage", {
                              value: val.value,
                              name: attr.name,
                            }),
                            confirmText: t("attributes.delete"),
                            variant: "danger",
                            onConfirm: () => deleteValueMutation.mutateAsync(val.id),
                          })
                        }
                        className="text-slate-400 hover:text-rose-500 disabled:opacity-40 cursor-pointer"
                        aria-label={t("attributes.removeValueAria", { value: val.value })}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <form onSubmit={(e) => handleAddValue(e, attr)} noValidate className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newValues[attr.id] || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewValues((p) => ({ ...p, [attr.id]: val }));
                        if (valueErrors[attr.id]) {
                          setValueErrors((p) => ({ ...p, [attr.id]: "" }));
                        }
                      }}
                      placeholder={t("attributes.valuePlaceholder")}
                      aria-invalid={Boolean(valError)}
                      className={`flex-1 min-w-0 px-3 py-1.5 text-sm rounded-xl border bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white transition-colors ${
                        valError
                          ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                          : "border-slate-200 dark:border-slate-700"
                      }`}
                    />
                    <Motion.button
                      type="submit"
                      whileTap={{ scale: 0.94 }}
                      disabled={addValueMutation.isPending && addValueMutation.variables?.id === attr.id}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 disabled:opacity-50 cursor-pointer transition-opacity"
                    >
                      {t("attributes.addValueBtn")}
                    </Motion.button>
                  </div>
                  {valError && (
                    <p role="alert" className="text-xs text-rose-500 flex items-center gap-1">
                      <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{valError}</span>
                    </p>
                  )}
                </form>
              </Motion.div>
            );
          })}
        </div>
      )}

      <AppPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        loading={isLoading}
        className="flex items-center justify-center gap-2 mt-4"
      />

      <Modal
        isOpen={isCreateOpen}
        onClose={resetCreateModal}
        title={t("attributes.modalTitle")}
        subtitle={t("attributes.modalSubtitle")}
        size="md"
        loading={createMutation.isPending}
        footer={
          <div className="relative flex items-center justify-end gap-2 w-full">
            <SuccessBurst active={createSuccessBurst} />
            <Button type="button" variant="outline" onClick={resetCreateModal} disabled={createMutation.isPending}>
              {t("attributes.cancel")}
            </Button>
            <Motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.96 }}>
              <Button
                type="submit"
                form="attribute-create-form"
                loading={createMutation.isPending}
                className={
                  createSuccessBurst
                    ? "!bg-emerald-600 hover:!bg-emerald-600 !text-white transition-colors"
                    : "transition-all"
                }
              >
                {createSuccessBurst ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="size-4" aria-hidden="true" />
                    <span>{t("attributes.saved")}</span>
                  </span>
                ) : (
                  t("attributes.save")
                )}
              </Button>
            </Motion.div>
          </div>
        }
      >
        <form id="attribute-create-form" onSubmit={handleCreateSubmit} noValidate className="space-y-4">
          <ModalGuideBanner>
            {t("attributes.guideBeforeRam")}
            <strong>{t("attributes.ramExample")}</strong>
            {t("attributes.guideBetween")}
            <strong>{t("attributes.colorExample")}</strong>
            {t("attributes.guideAfterColor")}
          </ModalGuideBanner>
          <div>
            <label
              htmlFor="attr-name-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1"
            >
              {t("attributes.nameLabel")} <span className="text-rose-500">*</span>
            </label>
            <input
              id="attr-name-input"
              type="text"
              maxLength={100}
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                if (formErrors.name) {
                  setFormErrors((prev) => ({ ...prev, name: validateCreateForm(next, code).name }));
                }
              }}
              placeholder={t("attributes.namePlaceholder")}
              aria-invalid={Boolean(formErrors.name)}
              className={`w-full px-3 py-2 text-sm rounded-xl border bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] transition-colors ${
                formErrors.name
                  ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  : "border-[var(--adm-border)]"
              }`}
            />
            {formErrors.name ? (
              <p role="alert" className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{formErrors.name}</span>
              </p>
            ) : (
              <FieldMeta helperText={t("attributes.nameHelper")} value={name} minLength={2} maxLength={100} />
            )}
          </div>
          <div>
            <label
              htmlFor="attr-code-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1"
            >
              {t("attributes.codeLabel")}
            </label>
            <input
              id="attr-code-input"
              type="text"
              maxLength={60}
              value={code}
              onChange={(e) => {
                const next = e.target.value;
                setCode(next);
                if (formErrors.code) {
                  setFormErrors((prev) => ({ ...prev, code: validateCreateForm(name, next).code }));
                }
              }}
              placeholder={t("attributes.codePlaceholder")}
              aria-invalid={Boolean(formErrors.code)}
              className={`w-full px-3 py-2 text-sm font-mono rounded-xl border bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] transition-colors ${
                formErrors.code
                  ? "border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  : "border-[var(--adm-border)]"
              }`}
            />
            {formErrors.code ? (
              <p role="alert" className="mt-1 text-xs text-rose-500 flex items-center gap-1">
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{formErrors.code}</span>
              </p>
            ) : (
              <FieldMeta helperText={t("attributes.codeHelper")} value={code} maxLength={60} />
            )}
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default AttributeManage;
