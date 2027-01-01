import { useTranslation } from "react-i18next";
import React from "react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import UnifiedSpinner from "../../../../components/Loading/UnifiedSpinner";
import {
  isBooleanSetting,
  isTextareaSettingKey,
  isNumericSettingKey,
} from "./settingsConstants";

const SettingFieldCard = ({
  item,
  currentValue,
  initialValue,
  savingKey,
  readOnly = false,
  onFieldChange,
  onToggleSetting,
  onSaveSingle,
  onRevertSingle,
}) => {
  const { t, i18n } = useTranslation("admin");
  const isBoolean = isBooleanSetting(item, currentValue);
  const isTextarea = isTextareaSettingKey(item.key);
  const isMaintenanceKey = item.key === "MAINTENANCE_MODE";
  const isDirty = currentValue !== initialValue;
  const isRowSaving = savingKey === item.key;

  return (
    <div
      className={`adm-panel p-4 transition-colors space-y-2.5 ${
        isMaintenanceKey && currentValue
          ? "border-[var(--adm-rose)]/40 bg-[var(--adm-rose-soft)]/30"
          : isDirty
            ? "border-[var(--adm-amber)]/40 bg-[var(--adm-amber-soft)]/20"
            : "hover:border-[var(--adm-border-strong)]"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="adm-mono text-xs font-semibold text-[var(--adm-accent)] break-all">
              {item.key}
            </span>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-3)]">
              {item.category}
            </span>
            {item.isPublic && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)]">
                Public API
              </span>
            )}
            {readOnly && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                Root only
              </span>
            )}
            {isDirty && !isBoolean && !readOnly && (
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[var(--adm-amber-soft)] text-[var(--adm-amber)]">
                {t("settings.modifiedUnsaved")}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--adm-text-2)] break-words [overflow-wrap:anywhere]">
            {item.description}
          </p>
        </div>

        {isBoolean && (
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                currentValue
                  ? isMaintenanceKey
                    ? "bg-[var(--adm-rose-soft)] text-[var(--adm-rose)]"
                    : "bg-[var(--adm-emerald-soft)] text-[var(--adm-emerald)]"
                  : "bg-[var(--adm-surface-2)] text-[var(--adm-text-3)]"
              }`}
            >
              {currentValue ? t("settings.toggleOn") : t("settings.toggleOff")}
            </span>
            <button
              type="button"
              onClick={() => !readOnly && onToggleSetting(item)}
              disabled={isRowSaving || readOnly}
              title={t("settings.toggleTitle")}
              aria-label={t("settings.toggleAria", { key: item.key })}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ${
                readOnly ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
              } ${
                currentValue
                  ? isMaintenanceKey
                    ? "bg-[var(--adm-rose)]"
                    : "bg-[var(--adm-accent-solid)]"
                  : "bg-[var(--adm-surface-3)]"
              }`}
            >
              <span
                className={`pointer-events-none inline-flex items-center justify-center size-5 rounded-full bg-white shadow transform transition duration-200 ${
                  currentValue ? "translate-x-5" : "translate-x-0"
                }`}
              >
                {isRowSaving && <UnifiedSpinner size="xs" variant="primary" />}
              </span>
            </button>
          </div>
        )}
      </div>

      {!isBoolean && (
        <div className="pt-0.5 space-y-1.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {item.key === "AI_MODEL_NAME" ? (
              <select
                value={currentValue}
                disabled={readOnly}
                onChange={(e) => onFieldChange(item.key, e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-xs font-semibold text-[var(--adm-text-1)] focus:outline-none focus:border-[var(--adm-accent)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="gemini-3.8-flash">gemini-3.8-flash (Recommended)</option>
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fast / Low-Cost)</option>
                {currentValue && !["gemini-3.8-flash", "gemini-3.5-flash-lite"].includes(currentValue) && (
                  <option value={currentValue}>{currentValue}</option>
                )}
              </select>
            ) : isTextarea ? (
              <textarea
                rows={3}
                value={currentValue}
                disabled={readOnly}
                onChange={(e) => onFieldChange(item.key, e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-xs font-medium text-[var(--adm-text-1)] focus:outline-none focus:border-[var(--adm-accent)] leading-relaxed disabled:opacity-60 disabled:cursor-not-allowed"
              />
            ) : (
              <input
                type={isNumericSettingKey(item.key) ? "number" : "text"}
                value={currentValue}
                disabled={readOnly}
                onChange={(e) => onFieldChange(item.key, e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-xs font-medium text-[var(--adm-text-1)] focus:outline-none focus:border-[var(--adm-accent)] disabled:opacity-60 disabled:cursor-not-allowed"
              />
            )}

            {isDirty && !readOnly && (
              <div className="flex items-center justify-end gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onSaveSingle(item)}
                  disabled={isRowSaving}
                  title={t("settings.saveItemTitle")}
                  className="h-9 px-3 rounded-md bg-[var(--adm-accent-solid)] hover:bg-[var(--adm-accent-hover)] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  {isRowSaving ? (
                    <UnifiedSpinner size="xs" variant="white" />
                  ) : (
                    <Check className="size-3.5" />
                  )}
                  <span>{t("settings.save")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRevertSingle(item.key)}
                  disabled={isRowSaving}
                  title={t("settings.revertTitle")}
                  aria-label={t("settings.revertAria", { key: item.key })}
                  className="size-9 rounded-md bg-[var(--adm-surface-2)] border border-[var(--adm-border)] hover:bg-[var(--adm-surface-3)] text-[var(--adm-text-2)] transition-colors flex items-center justify-center cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                </button>
              </div>
            )}
          </div>

          {(item.key.includes("FEE") || item.key.includes("MIN_ORDER")) &&
            !isNaN(currentValue) &&
            currentValue !== "" && (
              <p className="text-[11px] font-medium adm-mono text-[var(--adm-accent)] inline-flex items-center gap-1">
                <ArrowRight className="size-3 shrink-0" aria-hidden="true" />
                <span>
                  {t("settings.convertedVnd", {
                    amount: (Number(currentValue) || 0).toLocaleString(i18n.language === "en" ? "en-US" : "vi-VN"),
                  })}
                </span>
              </p>
            )}
        </div>
      )}
    </div>
  );
};

export default SettingFieldCard;
