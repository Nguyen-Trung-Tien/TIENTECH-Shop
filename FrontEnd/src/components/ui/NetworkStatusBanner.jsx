import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";

const NetworkStatusBanner = () => {
  const { t } = useTranslation("common");
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 w-full bg-amber-500 text-slate-950 px-4 py-2 text-xs sm:text-sm font-semibold shadow-sm"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 min-w-0">
        <WifiOff className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">{t("network.offline")}</span>
      </div>
    </div>
  );
};

export default NetworkStatusBanner;
