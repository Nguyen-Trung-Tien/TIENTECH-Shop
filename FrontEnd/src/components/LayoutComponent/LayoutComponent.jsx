import { Wrench as FiTool, RefreshCw as FiRefreshCw, PhoneCall as FiPhoneCall, Mail as FiMail } from "lucide-react";
import React, { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import Header from "../HeaderComponent/Header";
import AnnouncementBar from "../HeaderComponent/AnnouncementBar";
import CartReminderBanner from "../Cart/CartReminderBanner";
import Footer from "../FooterComponent/Footer";
import MobileBottomNav from "./MobileBottomNav";
import QuickShortcutDock from "./QuickShortcutDock";
import FloatingCompareBar from "../../features/compare/components/FloatingCompareBar";
import CartDrawer from "../Cart/CartDrawer";
import BackToTopButton from "../ui/BackToTopButton";
import CookieConsentBanner from "../ui/CookieConsentBanner";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectCompareItems } from "../../features/compare/compareSlice";
import { useSystemSettings } from "../../context/useSystemSettings";

const ChatBot = lazy(() => import("../ChatBot/ChatBot"));

const LayoutComponent = ({
  children,
  isShowHeader = true,
  isShowFooter = true,
}) => {
  const { t } = useTranslation("common");
  const location = useLocation();
  const user = useSelector((state) => state.user.user);
  const compareItems = useSelector(selectCompareItems);
  const isCompareBarVisible =
    compareItems.length > 0 &&
    !["/compare", "/checkout", "/admin"].some((prefix) =>
      location.pathname.startsWith(prefix),
    );
  const { isMaintenance, maintenanceMessage, storeHotline, storeEmail } = useSystemSettings();
  const isAdmin = user?.role === "admin" || user?.role === "root";

  if (isMaintenance && !isAdmin) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--surface-0)] text-[var(--text-primary)] p-4 sm:p-6 transition-colors duration-200">
        <div className="max-w-md w-full text-center space-y-5 bg-[var(--surface-1)] border border-[var(--border-subtle)] p-6 rounded-lg">
          <div className="size-12 mx-auto rounded-lg bg-primary/10 border border-primary/20 text-primary dark:text-blue-400 flex items-center justify-center">
            <FiTool className="size-6" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <span className="size-1.5 rounded-full bg-amber-500" />
              <span>{t("app.maintenanceBadge")}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {t("app.maintenanceTitle")}
            </h1>
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed break-words">
            {maintenanceMessage || t("app.maintenanceFallback")}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-9 px-4 rounded-md bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <FiRefreshCw className="size-3.5" aria-hidden="true" />
            <span>{t("app.maintenanceRetry")}</span>
          </button>

          <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[var(--text-secondary)]">
            {storeHotline && (
              <a
                href={`tel:${storeHotline}`}
                className="flex items-center justify-center gap-2 h-9 px-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] hover:bg-[var(--surface-2)] transition-colors font-semibold text-[var(--text-primary)]"
              >
                <FiPhoneCall className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                <span className="truncate">{storeHotline}</span>
              </a>
            )}
            {storeEmail && (
              <a
                href={`mailto:${storeEmail}`}
                className="flex items-center justify-center gap-2 h-9 px-3 rounded-md bg-[var(--surface-0)] border border-[var(--border-subtle)] hover:bg-[var(--surface-2)] transition-colors font-semibold text-[var(--text-primary)] min-w-0"
              >
                <FiMail className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                <span className="truncate">{storeEmail}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  const hideFooterPaths = [
    "/checkout",
    "/checkout-success",
    "/checkout-failed",
  ];

  const shouldHideFooter = hideFooterPaths.some((path) =>
    location.pathname.startsWith(path),
  );

  const hasMobileBottomNav =
    isShowHeader &&
    !["/product-detail", "/checkout", "/cart"].some((path) =>
      location.pathname.startsWith(path),
    );

  return (
    <div className={`flex flex-col min-h-[100dvh] min-w-0 overflow-x-clip bg-[var(--bg-main)] transition-colors duration-300 selection:bg-primary/10 selection:text-primary ${hasMobileBottomNav ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0" : ""}`}>
      {isShowHeader && <AnnouncementBar />}
      {isShowHeader && <Header />}
      {isShowHeader && <CartReminderBanner />}
      
      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex flex-col min-w-0 focus:outline-none"
      >
        <div className="flex-1 flex flex-col min-w-0">
          {children}
        </div>
      </main>

      {isShowFooter && !shouldHideFooter && <Footer />}
      <FloatingCompareBar />
      {!shouldHideFooter &&
        !location.pathname.startsWith("/admin") &&
        !location.pathname.startsWith("/fortune-products") && (
        <Suspense fallback={null}>
          <ChatBot />
        </Suspense>
      )}
      {isShowHeader && <MobileBottomNav />}
      {isShowHeader && <QuickShortcutDock />}
      <BackToTopButton isCompareBarVisible={isCompareBarVisible} />
      <CookieConsentBanner />
      <CartDrawer />
    </div>
  );
};

export default LayoutComponent;
