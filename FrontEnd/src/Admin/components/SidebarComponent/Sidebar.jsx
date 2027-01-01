import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { LogOut, X, Store } from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { logoutUserApi } from "../../../api/userApi";
import { removeUser } from "../../../redux/userSlice";
import { clearCart } from "../../../redux/cartSlice";
import { showSuccessToast } from "../../../utils/toastHelper";
import { getAdminDomains, filterAdminDomainsByRole, isAdminNavItemActive } from "../../config/adminNavigation";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import MediaThumb from "../MediaThumb";
import { useFocusTrap } from "../../../hooks/useFocusTrap";

const badgeToneClass = (tone, active) => {
  if (active) {
    return "bg-white/20 text-white border border-white/25";
  }
  if (tone === "rose") {
    return "bg-[var(--adm-rose-soft)] text-[var(--adm-rose)]";
  }
  if (tone === "amber") {
    return "bg-[var(--adm-amber-soft)] text-[var(--adm-amber)]";
  }
  return "bg-[var(--adm-accent-soft)] text-[var(--adm-accent)]";
};

const Sidebar = ({ collapsed, mobileOpen, onCloseMobile, counters = {} }) => {
  const { t } = useTranslation("admin");
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);
  const domains = useMemo(
    () => filterAdminDomainsByRole(getAdminDomains(t), user?.role),
    [t, user?.role],
  );

  const [loggingOut, setLoggingOut] = useState(false);
  const prevPathRef = useRef(`${location.pathname}${location.search}`);
  const asideRef = useRef(null);

  useFocusTrap(asideRef, Boolean(mobileOpen));

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCloseMobile?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  useEffect(() => {
    const current = `${location.pathname}${location.search}`;
    if (prevPathRef.current !== current) {
      prevPathRef.current = current;
      onCloseMobile?.();
    }
  }, [location.pathname, location.search, onCloseMobile]);

  const handleLogout = async () => {
    if (loggingOut || !user) return;
    setLoggingOut(true);
    try {
      await logoutUserApi();
    } catch {
      // ignore logout API failure and clear local session
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      dispatch(removeUser());
      dispatch(clearCart());
      navigate("/admin/login", { replace: true });
      showSuccessToast(t("sidebar.logoutSuccess"));
      setLoggingOut(false);
    }
  };

  if (!user) return null;

  const isExpanded = mobileOpen || !collapsed;

  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-50 md:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        ref={asideRef}
        tabIndex={mobileOpen ? -1 : undefined}
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen ? "true" : undefined}
        aria-label={mobileOpen ? t("sidebar.navigation", "Admin Navigation") : undefined}
        className={`fixed md:sticky top-0 left-0 h-dvh bg-[var(--adm-surface-1)] border-r border-[var(--adm-border)] shadow-sm md:shadow-none flex flex-col z-50 transition-all duration-200 ease-out shrink-0 ${
          mobileOpen
            ? "translate-x-0 w-[280px] max-w-[85vw] shadow-2xl"
            : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "md:w-[76px]" : "md:w-[256px]"}`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-[var(--adm-border)] shrink-0 ${
            isExpanded ? "justify-between px-5" : "justify-center px-2"
          }`}
        >
          <Link
            to="/admin/dashboard"
            className="flex items-center gap-3 min-w-0"
          >
            <span className="size-9 rounded-xl adm-btn-primary flex items-center justify-center font-mono font-extrabold text-xs tracking-tight shrink-0">
              TT
            </span>
            {isExpanded && (
              <div className="min-w-0">
                <p className="text-sm font-bold tracking-tight text-[var(--adm-text-1)] leading-tight truncate">
                  TienTech
                </p>
                <p className="text-[11px] font-medium text-[var(--adm-text-3)] truncate">
                  Admin Console
                </p>
              </div>
            )}
          </Link>

          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t("sidebar.closeAria")}
              className="md:hidden size-9 rounded-xl bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto adm-scrollbar px-3 py-4 space-y-5">
          {domains.map((domain) => (
            <div key={domain.id} className="space-y-1">
              {isExpanded ? (
                <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--adm-text-3)]">
                  {domain.label}
                </p>
              ) : (
                <div className="w-8 h-px bg-[var(--adm-border)] mx-auto my-2" />
              )}

              {domain.items.map((item) => {
                const Icon = item.icon;
                const active = isAdminNavItemActive(
                  item,
                  location.pathname,
                  location.search,
                );
                const badgeCount = item.badgeKey
                  ? Number(counters?.[item.badgeKey]) || 0
                  : 0;

                return (
                  <div key={item.to} className="relative group">
                    <Link
                      to={item.to}
                      onClick={mobileOpen ? onCloseMobile : undefined}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between gap-2.5 rounded-xl h-10 transition-all duration-150 ${
                        isExpanded ? "px-3" : "justify-center px-0"
                      } ${
                        active
                          ? "adm-btn-primary font-semibold"
                          : "text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] font-medium"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`size-[18px] shrink-0 ${
                            active
                              ? "text-white"
                              : "text-[var(--adm-text-3)] group-hover:text-[var(--adm-accent)]"
                          }`}
                          strokeWidth={active ? 2.1 : 1.85}
                        />
                        {isExpanded && (
                          <span className="text-[13.5px] truncate">
                            {item.label}
                          </span>
                        )}
                      </span>

                      {isExpanded && badgeCount > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold adm-mono leading-none shrink-0 ${badgeToneClass(
                            item.badgeTone,
                            active,
                          )}`}
                        >
                          {badgeCount > 99 ? "99+" : badgeCount}
                        </span>
                      )}

                      {!isExpanded && badgeCount > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-2 size-2 rounded-full bg-[var(--adm-rose)] ring-2 ring-[var(--adm-surface-1)]"
                        />
                      )}
                    </Link>

                    {/* Tooltip when collapsed */}
                    {!isExpanded && (
                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border-strong)] text-[var(--adm-text-1)] text-xs font-semibold shadow-lg whitespace-nowrap z-50">
                        {item.label}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer: Storefront + User + Logout */}
        <div className="p-3 border-t border-[var(--adm-border)] space-y-2.5 shrink-0 bg-[var(--adm-surface-2)]/40">
          {isExpanded && (
            <Link
              to="/"
              className="flex items-center gap-2.5 h-9 px-3 rounded-xl text-xs font-medium text-[var(--adm-text-2)] hover:text-[var(--adm-accent)] hover:bg-[var(--adm-surface-1)] border border-transparent hover:border-[var(--adm-border)] transition-all"
            >
              <Store className="size-4 shrink-0" />
              <span className="truncate">{t("header.storefrontHomeTitle")}</span>
            </Link>
          )}

          {isExpanded && (
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--adm-surface-1)] border border-[var(--adm-border)]">
              <div className="relative shrink-0">
                <MediaThumb
                  src={user.avatar}
                  alt={user.username || "Admin"}
                  variant="avatar"
                  fallbackType="user"
                  fallbackText={user.username || "A"}
                  className="size-9 bg-[var(--adm-accent-solid)] text-white border-0"
                />
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-[var(--adm-emerald)] ring-2 ring-[var(--adm-surface-1)]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--adm-text-1)] truncate">
                  {user.username || "Admin"}
                </p>
                <p className="text-[11px] text-[var(--adm-text-3)] truncate">
                  {user.email}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label={t("sidebar.logoutAria")}
            className={`flex items-center gap-2.5 h-10 w-full rounded-xl text-[var(--adm-rose)] bg-[var(--adm-rose-soft)] hover:bg-[var(--adm-rose)] hover:text-white transition-all cursor-pointer text-xs font-semibold disabled:opacity-60 ${
              isExpanded ? "px-3 justify-start" : "justify-center px-0"
            }`}
          >
            {loggingOut ? (
              <UnifiedSpinner size="xs" variant="danger" />
            ) : (
              <LogOut className="size-4 shrink-0" />
            )}
            {isExpanded && (
              <span className="truncate">
                {loggingOut ? t("sidebar.processing") : t("sidebar.logout")}
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
