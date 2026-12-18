import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { cn } from "../../utils/cn";

const STRENGTH_LEVELS = [
  { key: "ui.passwordInput.weak", color: "bg-[var(--semantic-danger)]", text: "text-[var(--semantic-danger)]" },
  { key: "ui.passwordInput.medium", color: "bg-[var(--semantic-warning)]", text: "text-[var(--semantic-warning)]" },
  { key: "ui.passwordInput.fair", color: "bg-[var(--accent-primary)]", text: "text-[var(--accent-primary)]" },
  { key: "ui.passwordInput.strong", color: "bg-[var(--semantic-success)]", text: "text-[var(--semantic-success)]" },
];

const computeStrength = (val = "") => {
  if (!val) return 0;
  let score = 0;
  if (val.length >= 8) score += 1;
  if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
  if (/\d/.test(val)) score += 1;
  if (/[^A-Za-z0-9]/.test(val)) score += 1;
  return score;
};

/**
 * PasswordInput with show/hide toggle and optional 4-segment strength meter.
 */
export const PasswordInput = ({
  value = "",
  onChange,
  label,
  error,
  required,
  showStrength = true,
  className = "",
  containerClassName = "",
  id,
  ...props
}) => {
  const { t } = useTranslation("common");
  const [visible, setVisible] = useState(false);
  const strength = useMemo(() => computeStrength(String(value || "")), [value]);
  const level = strength > 0 ? STRENGTH_LEVELS[Math.min(strength - 1, 3)] : null;

  return (
    <div className={cn("w-full min-w-0 space-y-1.5", containerClassName)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-bold text-[var(--text-secondary)]">
          {label}
          {required && <span className="text-[var(--semantic-danger)] ml-0.5">*</span>}
        </label>
      )}
      <div className="relative w-full">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          className={cn(
            "flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3.5 pr-10 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15 outline-none transition-colors",
            error && "border-[var(--semantic-danger)]",
            className
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((p) => !p)}
          aria-label={visible ? t("ui.input.hidePasswordAria") : t("ui.input.showPasswordAria")}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>

      {showStrength && value && (
        <div className="space-y-1 pt-0.5" aria-live="polite">
          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={cn(
                  "h-1 rounded-full transition-colors",
                  strength >= step && level ? level.color : "bg-[var(--surface-3)]"
                )}
              />
            ))}
          </div>
          {level && (
            <p className={cn("text-[11px] font-semibold", level.text)}>
              {t("ui.passwordInput.strengthLabel", { label: t(level.key) })}
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-[var(--semantic-danger)]">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{error}</span>
        </p>
      )}
    </div>
  );
};

export default PasswordInput;
