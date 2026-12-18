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
    <div className="h-dvh w-full max-w-full min-w-0 overflow-hidden bg-[var(--surface-0)] text-[var(--text-primary)] transition-colors duration-200 flex">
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
        <main className="flex-1 min-w-0 h-full overflow-y-auto custom-scrollbar bg-[var(--surface-0)] transition-colors duration-200">
          <div className="p-4 sm:p-6 lg:p-8 mx-auto max-w-[1600px] w-full">
            <Suspense fallback={<BrandLoader message={t("layout.loadingModule")} subMessage={t("layout.consoleName")} size="md" minHeight="min-h-[360px]" />}>
              <div className="text-[var(--text-primary)]">
                <Outlet />
              </div>
            </Suspense>
          </div>
        </main>

        {/* Fixed Admin Footer */}
        <footer className="shrink-0 py-3 px-4 sm:px-10 border-t border-[var(--border-subtle)] bg-[var(--surface-1)] text-center text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-widest text-[var(--text-muted)]">
          &copy; {new Date().getFullYear()} TienTech Shop &bull; Precision Enterprise Console
        </footer>
      </div>
    </div>
  );
};

export default AdminLayout;
