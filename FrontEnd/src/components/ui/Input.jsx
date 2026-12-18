import { Eye as FiEye, EyeOff as FiEyeOff, AlertCircle as FiAlertCircle } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { m as Motion, AnimatePresence } from "framer-motion";
import { cn } from "../../utils/cn";

const Input = ({ className, containerClassName, type, error, label, required, icon: Icon, ref, ...props }) => {
  const { t } = useTranslation("common");
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && showPassword ? "text" : type;

  const inputEl = (
    <div className="relative w-full">
      {Icon && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500">
          {React.isValidElement(Icon) ? Icon : <Icon size={16} aria-hidden="true" />}
        </span>
      )}
      <input
        type={resolvedType}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          "flex h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-1)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15 outline-none transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
          Icon && "pl-10",
          isPassword && "pr-11",
          error && "border-[var(--semantic-danger)] focus:border-[var(--semantic-danger)] focus:ring-[var(--semantic-danger)]/15",
          className
        )}
        ref={ref}
        {...props}
      />
      {isPassword && (
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          aria-label={showPassword ? t("ui.input.hidePasswordAria") : t("ui.input.showPasswordAria")}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
        </button>
      )}
    </div>
  );

  return (
    <div className={cn("w-full min-w-0", (label || error) && "space-y-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={props.id}
          className="block text-xs font-bold text-surface-700 dark:text-dark-text-secondary"
        >
          {label}
          {required && <span className="text-danger ml-0.5">*</span>}
        </label>
      )}
      {inputEl}
      <AnimatePresence>
        {error && (
          <Motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            role="alert"
            className="flex items-center gap-1.5 text-xs font-medium text-danger dark:text-danger-light"
          >
            <FiAlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words">{error}</span>
          </Motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};
Input.displayName = "Input";

export { Input };
export default Input;
