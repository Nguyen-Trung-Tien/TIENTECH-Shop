import { useTranslation } from "react-i18next";
import React from "react";
import { m as Motion } from "framer-motion";
import { User, Mail, Phone, MapPin, Check, X, Save } from "lucide-react";
import { Button } from "../../../components/ui";
import { PROFILE_FORM_FIELDS } from "./profileConstants";

const FieldIcon = ({ iconType }) => {
  switch (iconType) {
    case "mail":
      return <Mail className="size-4" />;
    case "phone":
      return <Phone className="size-4" />;
    case "map":
      return <MapPin className="size-4" />;
    default:
      return <User className="size-4" />;
  }
};

const ProfileInfoTab = ({
  formData,
  isEditing,
  onChange,
  onCancelEdit,
  onSave,
  loading,
  receiveEmail,
  emailToggleLoading,
  onToggleEmailNotification,
}) => {
  const { t } = useTranslation("auth");
  return (
    <Motion.div
      key="info"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.18 }}
      className="bg-white dark:bg-[#111c33] rounded-2xl border border-slate-200/80 dark:border-slate-700/70 shadow-xs overflow-hidden"
    >
      <div className="p-5 sm:p-6 space-y-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              {t("profilePage.infoDetailsTitle")}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t("profilePage.infoDetailsSub")}
            </p>
          </div>

          {isEditing && (
            <span className="px-2.5 py-1 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30 text-xs font-semibold rounded-full shrink-0">
              {t("profilePage.editingBadge")}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {PROFILE_FORM_FIELDS.map((field) => (
            <div
              key={field.name}
              className={`${field.colSpan ? "md:col-span-2" : ""} space-y-1.5`}
            >
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {field.label}
              </label>
              <div className="relative">
                <span
                  className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                    isEditing
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  <FieldIcon iconType={field.iconType} />
                </span>
                <input
                  type={field.type || "text"}
                  name={field.name}
                  value={formData[field.name] || ""}
                  onChange={onChange}
                  disabled={!isEditing}
                  placeholder={field.placeholder}
                  className={`w-full h-11 pl-10 pr-3.5 rounded-xl text-sm font-medium outline-none transition-all border ${
                    isEditing
                      ? "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 text-slate-900 dark:text-white"
                      : "bg-slate-50 dark:bg-slate-900/50 border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300 cursor-not-allowed"
                  }`}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Email Notification Preference */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span
              className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${
                receiveEmail
                  ? "bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400"
                  : "bg-slate-200 dark:bg-slate-800 text-slate-400"
              }`}
            >
              <Mail className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {t("profilePage.emailNotifTitle")}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words [overflow-wrap:anywhere]">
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
              receiveEmail ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700"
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
                <Check className="size-3 text-blue-600 stroke-[3]" />
              ) : (
                <X className="size-3 text-slate-400 stroke-[2.5]" />
              )}
            </Motion.span>
          </button>
        </div>
      </div>

      {/* Sticky Save / Cancel Action Bar */}
      {isEditing && (
        <div className="sticky bottom-0 px-5 sm:px-6 py-3.5 bg-slate-50/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-700/70 flex items-center justify-end gap-2.5">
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
            className="h-10 px-5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700"
            icon={Save}
            loading={loading}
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
