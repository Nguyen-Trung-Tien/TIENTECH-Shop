import React, { useState, useCallback, useMemo, Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getAdminCounters } from "../api/adminApi";
import { BrandLoader } from "../components/Loading";
import { useTheme } from "../context/useTheme";
import { getAdminDomains, findActiveDomain, filterAdminDomainsByRole } from "./config/adminNavigation";
import { isStaffRole } from "../utils/rbac";
import Sidebar from "./components/SidebarComponent/Sidebar";
import AdminTopbar from "./components/Shell/AdminTopbar";

const SIDEBAR_STORAGE_KEY = "tientech_admin_sidebar_collapsed_v1";

const readCollapsedPref = () => {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
};

const AdminLayout = () => {
  const { t } = useTranslation("admin");
  const location = useLocation();
  const user = useSelector((state) => state.user.user);
  const { theme, toggleTheme } = useTheme();

  const [collapsed, setCollapsed] = useState(readCollapsedPref);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaffUser = Boolean(user && isStaffRole(user.role));

  const { data: counters = {
    cancelRequestedCount: 0,
    returnRequestedCount: 0,
    lowStockCount: 0,
  } } = useQuery({
    queryKey: ["admin", "counters"],
    queryFn: async () => {
      const res = await getAdminCounters();
      return res?.errCode === 0 && res.data
        ? res.data
        : { cancelRequestedCount: 0, returnRequestedCount: 0, lowStockCount: 0 };
    },
    enabled: isStaffUser,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    staleTime: 30000,
  });

  const domains = useMemo(
    () => filterAdminDomainsByRole(getAdminDomains(t), user?.role),
    [t, user?.role],
  );
  const activeDomain = useMemo(
    () => findActiveDomain(domains, location.pathname, location.search),
    [domains, location.pathname, location.search],
  );

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => {
        const next = !prev;
        try {
          window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
        } catch {
          // Ignore storage errors in restricted browsing modes
        }
        return next;
      });
    }
  }, []);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div
      data-admin-theme=""
      className="h-dvh w-full max-w-full min-w-0 overflow-hidden bg-[var(--adm-surface-0)] text-[var(--adm-text-1)] flex transition-colors duration-200"
    >
      {/* Single Sleek Modern Sidebar */}
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={handleCloseMobile}
        counters={counters}
      />

      {/* Main Workspace */}
      <div className="flex flex-col flex-1 h-dvh w-full min-w-0 overflow-hidden">
        <AdminTopbar
          activeDomain={activeDomain}
          sidebarCollapsed={collapsed}
          onToggleSidebar={handleToggleSidebar}
          onOpenMobileMenu={() => setMobileOpen(true)}
          theme={theme}
          toggleTheme={toggleTheme}
        />

        <main className="flex-1 min-w-0 overflow-y-auto adm-scrollbar bg-[var(--adm-surface-0)]">
          <div className="px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7 mx-auto max-w-[1480px] w-full min-w-0">
            <Suspense
              fallback={
                <BrandLoader
                  message={t("layout.loadingModule")}
                  subMessage={t("layout.consoleName")}
                  size="md"
                  minHeight="min-h-[320px]"
                />
              }
            >
              <div className="min-w-0 text-[var(--adm-text-1)]">
                <Outlet />
              </div>
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
