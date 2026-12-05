import React, { useState, useCallback, Suspense } from "react";
import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import HeaderAdmin from "./components/HeaderAdminComponent/HeaderAdmin";
import Sidebar from "./components/SidebarComponent/Sidebar";
import { BrandLoader } from "../components/Loading";
import { useTheme } from "../context/useTheme";

const AdminLayout = () => {
  const { t } = useTranslation("admin");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const toggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  }, []);

  const closeMobileSidebar = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div className="h-dvh w-full max-w-full min-w-0 overflow-hidden bg-slate-50 dark:bg-dark-bg text-slate-900 dark:text-dark-text-primary transition-colors duration-300 flex">
      {/* Sidebar - Desktop Sticky + Mobile Off-Canvas Drawer */}
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobileSidebar}
      />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 h-dvh w-full min-w-0 overflow-hidden transition-all duration-300 ease-in-out">
        {/* Top Header */}
        <HeaderAdmin
          toggleSidebar={toggleSidebar}
          isCollapsed={collapsed}
          theme={theme}
          toggleTheme={toggleTheme}
        />

        {/* Dynamic Content Area */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto custom-scrollbar bg-slate-50 dark:bg-dark-bg transition-colors duration-300">
          <div className="p-4 sm:p-6 lg:p-8 mx-auto max-w-[1600px] w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
            <Suspense fallback={<BrandLoader message={t("layout.loadingModule")} subMessage={t("layout.consoleName")} size="md" minHeight="min-h-[360px]" />}>
              <div className="text-slate-900 dark:text-dark-text-primary">
                <Outlet />
              </div>
            </Suspense>
          </div>
        </main>

        {/* Fixed Admin Footer */}
        <footer className="shrink-0 py-3 px-4 sm:px-10 border-t border-slate-200/60 dark:border-dark-border bg-white/80 dark:bg-dark-surface/80 backdrop-blur-sm text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary">
          &copy; {new Date().getFullYear()} TienTech Shop &bull; Mobile Ready
          Dashboard
        </footer>
      </div>
    </div>
  );
};

export default AdminLayout;
