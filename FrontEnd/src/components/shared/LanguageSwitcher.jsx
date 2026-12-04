import React from "react";
import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { setAppLanguage } from "../../i18n";

const LanguageSwitcher = ({ className = "", compact = false }) => {
  const { i18n, t } = useTranslation("common");
  const currentLang = (i18n.language || "vi").startsWith("en") ? "en" : "vi";

  const handleSwitch = (lang) => {
    if (lang !== currentLang) {
      setAppLanguage(lang);
    }
  };

  return (
    <div
      role="group"
      aria-label={t("language.switchLabel")}
      className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-100/80 dark:bg-dark-card p-0.5 ${className}`}
    >
      {!compact && (
        <Globe className="size-3.5 text-slate-400 dark:text-slate-500 ml-1.5 mr-0.5 hidden sm:block" />
      )}
      {["vi", "en"].map((lang) => {
        const active = currentLang === lang;
        return (
          <button
            key={lang}
            type="button"
            onClick={() => handleSwitch(lang)}
            aria-pressed={active}
            className={`px-2 py-1 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
              active
                ? "bg-white dark:bg-dark-surface text-primary shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {lang.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSwitcher;
