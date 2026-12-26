import { useTranslation } from "react-i18next";
import React, { useMemo } from "react";
import { m as Motion } from "framer-motion";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Check,
  X,
  Save,
  Edit3,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "../../../components/ui";
import { PROFILE_FORM_FIELDS } from "./profileConstants";

const VN_PHONE_REGEX = /^(\+84|0)[35789]\d{8}$/;

const FieldIcon = ({ iconType }) => {
  switch (iconType) {
    case "mail":
      return <Mail className="size-4" aria-hidden="true" />;
    case "phone":
      return <Phone className="size-4" aria-hidden="true" />;
    case "map":
      return <MapPin className="size-4" aria-hidden="true" />;
    default:
      return <User className="size-4" aria-hidden="true" />;
  }
};

const ProfileInfoTab = ({
  user,
  formData,
  isEditing,
  onStartEdit,
  onSwitchTab,
  onChange,
  onCancelEdit,
  onSave,
  loading,
  receiveEmail,
  emailToggleLoading,
  onToggleEmailNotification,
}) => {
  const { t } = useTranslation("auth");

  const completeness = useMemo(() => {
    const checks = [
      Boolean(formData.avatar),
      Boolean(formData.username?.trim()),
      Boolean(formData.email?.trim()),
      Boolean(formData.phone?.trim()),
      Boolean(formData.address?.trim()),
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [formData]);

  const fieldErrors = useMemo(() => {
    if (!isEditing) return {};
    const errs = {};
    const name = String(formData.username || "").trim();
    if (name.length < 2) {
      errs.username = t("profilePage.validation.usernameMin");
    }
    const phone = String(formData.phone || "").trim();
    if (phone && !VN_PHONE_REGEX.test(phone.replace(/\s+/g, ""))) {
      errs.phone = t("profilePage.validation.phoneInvalid");
    }
    return errs;
  }, [formData.username, formData.phone, isEditing, t]);

  const hasChanges = useMemo(() => {
    if (!user) return true;
    return (
      (formData.username || "") !== (user.username || "") ||
      (formData.phone || "") !== (user.phone || "") ||
      (formData.address || "") !== (user.address || "")
    );
  }, [formData.username, formData.phone, formData.address, user]);

  const hasValidationErrors = Object.keys(fieldErrors).length > 0;

  return (
    <Motion.div
      key="info"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.18 }}
      className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] shadow-xs overflow-hidden"
    >
      <div className="p-5 sm:p-6 space-y-6">
        {/* Header + Edit CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
              {t("profilePage.infoDetailsTitle")}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              {t("profilePage.infoDetailsSub")}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isEditing ? (
              <span className="px-2.5 py-1 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold rounded-full">
                {hasChanges
                  ? t("profilePage.unsavedChangesBadge")
                  : t("profilePage.editingBadge")}
              </span>
            ) : (
              onStartEdit && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={Edit3}
                  onClick={onStartEdit}
                  className="h-9 rounded-xl text-xs font-semibold"
                >
                  {t("profilePage.editProfile")}
                </Button>
              )
            )}
          </div>
        </div>

        {/* Profile Completeness Meter */}
        <div className="p-3.5 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              {t("profilePage.completenessTitle")}
            </span>
            <span className="font-mono font-bold text-[var(--accent-primary)] tabular-nums">
              {completeness}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--surface-2)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                completeness === 100 ? "bg-emerald-500" : "bg-[var(--accent-primary)]"
              }`}
              style={{ width: `${completeness}%` }}
            />
          </div>
          {completeness < 100 && (
            <p className="text-[11px] text-[var(--text-muted)]">
              {t("profilePage.completenessHint")}
            </p>
          )}
        </div>

        {/* Profile Form Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {PROFILE_FORM_FIELDS.map((field) => {
            const isLocked = Boolean(field.readOnly);
            const isFieldDisabled = !isEditing || isLocked;
            const errMsg = fieldErrors[field.name];
            return (
              <div
                key={field.name}
                className={`${field.colSpan ? "md:col-span-2" : ""} space-y-1.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`profile-field-${field.name}`}
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    {t(field.labelKey)}
                  </label>
                  {isLocked && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="size-3" aria-hidden="true" />
                      {t("profilePage.verifiedEmailBadge")}
                    </span>
                  )}
                  {field.name === "address" && onSwitchTab && (
                    <button
                      type="button"
                      onClick={() => onSwitchTab("address")}
                      className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      {t("profilePage.manageAddressesLink")}
                    </button>
                  )}
                </div>

                <div className="relative">
                  <span
                    className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                      !isFieldDisabled
                        ? "text-[var(--accent-primary)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    <FieldIcon iconType={field.iconType} />
                  </span>
                  <input
                    id={`profile-field-${field.name}`}
                    type={field.type || "text"}
                    name={field.name}
                    value={formData[field.name] || ""}
                    onChange={onChange}
                    disabled={isFieldDisabled}
                    readOnly={isLocked}
                    aria-invalid={Boolean(errMsg)}
                    placeholder={t(field.placeholderKey)}
                    className={`w-full h-11 pl-10 pr-3.5 rounded-xl text-base sm:text-sm font-medium outline-none transition-all border ${
                      errMsg
                        ? "bg-[var(--surface-0)] border-rose-500 text-[var(--text-primary)]"
                        : !isFieldDisabled
                          ? "bg-[var(--surface-0)] border-[var(--border-strong)] focus:border-[var(--accent-primary)] focus:ring-4 focus:ring-blue-500/10 text-[var(--text-primary)]"
                          : "bg-[var(--surface-0)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-not-allowed"
                    }`}
                  />
                </div>

                {errMsg && (
                  <p
                    role="alert"
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{errMsg}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Email Notification Preference */}
        <div className="p-4 rounded-xl bg-[var(--surface-0)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`size-10 rounded-lg flex items-center justify-center shrink-0 ${
                receiveEmail
                  ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]"
                  : "bg-[var(--surface-2)] text-[var(--text-muted)]"
              }`}
            >
              <Mail className="size-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {t("profilePage.emailNotifTitle")}
              </p>
              <p className="text-xs text-[var(--text-secondary)] break-words [overflow-wrap:anywhere]">
                {receiveEmail
                  ? t("profilePage.emailNotifOnDesc")
                  : t("profilePage.emailNotifOffDesc")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleEmailNotification}
            disabled={emailToggleLoading}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
              receiveEmail ? "bg-[var(--accent-primary)]" : "bg-[var(--surface-2)]"
            } ${emailToggleLoading ? "opacity-60 cursor-wait" : ""}`}
            aria-label={t("profilePage.emailToggleAria")}
          >
            <Motion.span
              animate={{ x: receiveEmail ? 20 : 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 32 }}
              className="pointer-events-none flex size-6 items-center justify-center rounded-full bg-white shadow-xs"
            >
              {emailToggleLoading ? (
                <div className="size-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              ) : receiveEmail ? (
                <Check className="size-3 text-blue-600 stroke-[3]" aria-hidden="true" />
              ) : (
                <X className="size-3 text-slate-400 stroke-[2.5]" aria-hidden="true" />
              )}
            </Motion.span>
          </button>
        </div>
      </div>

      {/* Sticky Save / Cancel Action Bar */}
      {isEditing && (
        <div className="sticky bottom-0 px-5 sm:px-6 py-3.5 bg-[var(--surface-1)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            className="h-10 px-4 rounded-xl font-semibold"
            onClick={onCancelEdit}
          >
            {t("profilePage.cancelBtn")}
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="h-10 px-5 rounded-xl font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]"
            icon={Save}
            loading={loading}
            disabled={hasValidationErrors || !hasChanges}
            onClick={onSave}
          >
            {t("profilePage.saveChangesBtn")}
          </Button>
        </div>
      )}
    </Motion.div>
  );
};

export default ProfileInfoTab;
