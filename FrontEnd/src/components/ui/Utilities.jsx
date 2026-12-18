import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp, Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/useTheme";
import { cn } from "../../utils/cn";

export const Kbd = ({ children, className = "" }) => (
  <kbd
    className={cn(
      "inline-flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]",
      className
    )}
  >
    {children}
  </kbd>
);

export const ThemeToggle = ({ className = "" }) => {
  const { t } = useTranslation("common");
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? t("ui.utilities.switchToLightAria") : t("ui.utilities.switchToDarkAria")}
      className={cn(
        "size-9 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer shrink-0",
        className
      )}
    >
      {isDark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
    </button>
  );
};

export const BackToTop = ({ threshold = 320, className = "" }) => {
  const { t } = useTranslation("common");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > threshold);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label={t("ui.utilities.scrollToTopAria")}
      className={cn(
        "fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-40 size-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:bg-[var(--surface-2)] text-[var(--text-primary)] shadow-md flex items-center justify-center transition-colors cursor-pointer",
        className
      )}
    >
      <ArrowUp className="size-4" aria-hidden="true" />
    </button>
  );
};
