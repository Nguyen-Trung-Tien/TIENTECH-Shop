import React from "react";
import { useTranslation } from "react-i18next";

const computePasswordStrength = (pwd = "") => {
  if (!pwd) return 0;
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
  return score;
};

const STRENGTH_COLOR = [
  "bg-slate-200 dark:bg-slate-700",
  "bg-rose-500",
  "bg-amber-500",
  "bg-blue-500",
  "bg-emerald-500",
];

const STRENGTH_TEXT_COLOR = [
  "text-slate-400",
  "text-rose-600 dark:text-rose-400",
  "text-amber-600 dark:text-amber-400",
  "text-blue-600 dark:text-blue-400",
  "text-emerald-600 dark:text-emerald-400",
];

const PasswordStrengthMeter = ({ password = "" }) => {
  const { t } = useTranslation("auth");
  const score = computePasswordStrength(password);
  if (!password) return null;

  const labelKeys = [
    "",
    "forgotPasswordModal.strengthWeak",
    "forgotPasswordModal.strengthFair",
    "forgotPasswordModal.strengthGood",
    "forgotPasswordModal.strengthStrong",
  ];

  return (
    <div className="space-y-1.5 pt-1" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={`h-1.5 rounded-full transition-colors duration-200 ${
              score >= level ? STRENGTH_COLOR[score] : "bg-slate-200 dark:bg-slate-700"
            }`}
          />
        ))}
      </div>
      <div className="flex items-center justify-end">
        <span className={`text-[11px] font-medium ${STRENGTH_TEXT_COLOR[score]}`}>
          {t(labelKeys[score])}
        </span>
      </div>
    </div>
  );
};

export default PasswordStrengthMeter;
