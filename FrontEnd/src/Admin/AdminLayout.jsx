import React, { useState, useCallback, useEffect, useMemo, Suspense } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { getAdminCounters } from "../api/adminApi";
import { BrandLoader } from "../components/Loading";
import { useTheme } from "../context/useTheme";
import { getAdminDomains, findActiveDomain } from "./config/adminNavigation";
import AdminRail from "./components/Shell/AdminRail";
import AdminSubNav from "./components/Shell/AdminSubNav";
import AdminTopbar from "./components/Shell/AdminTopbar";

const AdminLayout = () => {
  const { t } = useTranslation("admin");
  const location = useLocation();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const { theme, toggleTheme } = useTheme();

  const [subNavCollapsed, setSubNavCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [counters, setCounters] = useState({
    cancelRequestedCount: 0,
    returnRequestedCount: 0,
    lowStockCount: 0,
  });

  const domains = useMemo(() => getAdminDomains(t), [t]);
  const activeDomain = useMemo(
    () => findActiveDomain(domains, location.pathname, location.search),
    [domains, location.pathname, location.search],
  );

  useEffect(() => {
    const fetchCounters = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await getAdminCounters();
        if (res?.errCode === 0 && res.data) {
          setCounters(res.data);
        }
      } catch {
        // non-blocking counter badge fetch
      }
    };

    if (user && ["admin", "root"].includes(user.role)) {
      fetchCounters();
      const interval = setInterval(fetchCounters, 40000);
      const onVisibility = () => {
        if (!document.hidden) fetchCounters();
      };
      document.addEventListener("visibilitychange", onVisibility);
      return () => {
        clearInterval(interval);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }
  }, [user]);

  const handleSelectDomain = useCallback(
    (domain) => {
      setSubNavCollapsed(false);
      if (domain.id !== activeDomain?.id && domain.defaultTo) {
        navigate(domain.defaultTo);
      }
    },
    [activeDomain?.id, navigate],
  );

  const handleToggleSubNav = useCallback(() => {
    setSubNavCollapsed((prev) => !prev);
  }, []);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  return (
    <div
      data-admin-theme=""
      className="h-dvh w-full max-w-full min-w-0 overflow-hidden bg-[var(--adm-surface-0)] text-[var(--adm-text-1)] flex transition-colors duration-150"
    >
      <AdminRail
        domains={domains}
        activeDomainId={activeDomain?.id}
        onSelectDomain={handleSelectDomain}
        counters={counters}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      <AdminSubNav
        domains={domains}
        activeDomain={activeDomain}
        counters={counters}
        collapsed={subNavCollapsed}
        onToggleCollapse={handleToggleSubNav}
        mobileOpen={mobileOpen}
        onCloseMobile={handleCloseMobile}
      />

      <div className="flex flex-col flex-1 h-dvh w-full min-w-0 overflow-hidden">
        <AdminTopbar
          activeDomain={activeDomain}
          subNavCollapsed={subNavCollapsed}
          onToggleSubNav={handleToggleSubNav}
          onOpenMobileMenu={() => setMobileOpen(true)}
          theme={theme}
          toggleTheme={toggleTheme}
        />

        <main className="flex-1 min-w-0 overflow-y-auto adm-scrollbar bg-[var(--adm-surface-0)]">
          <div className="px-4 py-4 sm:px-6 sm:py-5 mx-auto max-w-[1600px] w-full min-w-0">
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
