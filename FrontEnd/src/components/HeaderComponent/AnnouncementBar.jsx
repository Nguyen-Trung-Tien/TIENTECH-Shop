import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Megaphone, X, ArrowRight } from "lucide-react";
import { useSystemSettings } from "../../context/useSystemSettings";

const DISMISS_KEY = "tientech_announcement_dismissed";

export const AnnouncementBar = () => {
  const { t } = useTranslation("common");
  const { settings } = useSystemSettings() || {};
  const [dismissed, setDismissed] = useState(() => {
    try {
      return typeof window !== "undefined" && window.sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  const text = settings?.announcementText || settings?.promoBannerText || "";
  const link = settings?.announcementLink || "/flash-sale";
  const enabled = Boolean(settings?.announcementEnabled && text);

  if (!enabled || dismissed) return null;

  const handleDismiss = () => {
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setDismissed(true);
  };

  return (
    <div className="bg-slate-900 dark:bg-blue-950 text-white text-xs border-b border-white/10">
      <div className="container-custom h-9 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Megaphone className="size-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="truncate font-medium">{text}</span>
          <Link
            to={link}
            className="hidden sm:inline-flex items-center gap-1 text-amber-300 hover:underline font-semibold shrink-0"
          >
            <span>{t("app.announcementViewNow")}</span>
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t("app.announcementDismiss")}
          className="text-white/70 hover:text-white p-1 shrink-0 cursor-pointer"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementBar;
