import React, { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { X, PanelLeftClose, Store } from "lucide-react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { isAdminNavItemActive } from "../../config/adminNavigation";

const badgeToneClass = (tone) => {
  if (tone === "rose") {
    return "bg-[var(--adm-rose-soft)] text-[var(--adm-rose)] border border-[var(--adm-rose)]/20";
  }
  if (tone === "amber") {
    return "bg-[var(--adm-amber-soft)] text-[var(--adm-amber)] border border-[var(--adm-amber)]/20";
  }
  return "bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] border border-[var(--adm-accent-border)]";
};

const AdminSubNav = ({
  domains,
  activeDomain,
  counters,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { t } = useTranslation("admin");
  const location = useLocation();
  const prevPathRef = useRef(`${location.pathname}${location.search}`);

  useEffect(() => {
    const current = `${location.pathname}${location.search}`;
    if (prevPathRef.current !== current) {
      prevPathRef.current = current;
      onCloseMobile?.();
    }
  }, [location.pathname, location.search, onCloseMobile]);

  const renderNavItems = (domainItems, closeOnClick = false) => (
    <div className="space-y-0.5">
      {domainItems.map((item) => {
        const Icon = item.icon;
        const active = isAdminNavItemActive(item, location.pathname, location.search);
        const badgeCount = item.badgeKey ? Number(counters?.[item.badgeKey]) || 0 : 0;

        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={closeOnClick ? onCloseMobile : undefined}
            aria-current={active ? "page" : undefined}
            className={`group flex items-center justify-between gap-2 px-2.5 h-8 rounded-md text-[12.5px] transition-colors min-w-0 ${
              active
                ? "bg-[var(--adm-accent-soft)] text-[var(--adm-text-1)] font-semibold border border-[var(--adm-accent-border)]"
                : "text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] border border-transparent"
            }`}
          >
            <span className="flex items-center gap-2 min-w-0 flex-1">
              <Icon
                className={`size-3.5 shrink-0 ${
                  active
                    ? "text-[var(--adm-accent)]"
                    : "text-[var(--adm-text-3)] group-hover:text-[var(--adm-text-2)]"
                }`}
                strokeWidth={1.9}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {badgeCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] adm-mono font-semibold leading-none shrink-0 ${badgeToneClass(
                  item.badgeTone,
                )}`}
              >
                {badgeCount > 99 ? "99+" : badgeCount}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop Contextual Sub-Navigation Pane */}
      {!collapsed && activeDomain && (
        <aside
          aria-label={activeDomain.label}
          className="hidden md:flex flex-col w-[212px] h-dvh shrink-0 bg-[var(--adm-surface-1)] border-r border-[var(--adm-border)] z-30"
        >
          <div className="h-12 px-3.5 flex items-center justify-between border-b border-[var(--adm-border)] shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--adm-text-2)] truncate">
              {activeDomain.label}
            </span>
            <button
              type="button"
              onClick={onToggleCollapse}
              title={t("header.collapseSidebar")}
              aria-label={t("header.collapseSidebar")}
              className="size-6 rounded flex items-center justify-center text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="size-3.5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto adm-scrollbar p-2.5 space-y-4">
            {renderNavItems(activeDomain.items)}
          </nav>

          <div className="px-3.5 py-2.5 border-t border-[var(--adm-border)] shrink-0 flex items-center justify-between text-[11px] text-[var(--adm-text-3)]">
            <span className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="size-1.5 rounded-full bg-[var(--adm-emerald)] shrink-0" />
              <span className="truncate adm-mono">Console v2</span>
            </span>
            <Link
              to="/"
              className="text-[var(--adm-text-3)] hover:text-[var(--adm-accent)] transition-colors shrink-0"
              title={t("header.storefrontHomeTitle")}
            >
              <Store className="size-3.5" />
            </Link>
          </div>
        </aside>
      )}

      {/* Mobile Off-Canvas Full Navigation Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60 z-50 md:hidden"
            />
            <Motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed inset-y-0 left-0 w-[272px] max-w-[85vw] h-dvh bg-[var(--adm-surface-1)] border-r border-[var(--adm-border)] z-50 flex flex-col md:hidden shadow-2xl"
            >
              <div className="h-12 px-3.5 flex items-center justify-between border-b border-[var(--adm-border)] shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="size-7 rounded-md bg-[var(--adm-accent-solid)] text-white flex items-center justify-center font-mono font-black text-[10px]">
                    TT
                  </span>
                  <span className="text-xs font-semibold text-[var(--adm-text-1)] truncate">
                    TienTech Admin
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label={t("sidebar.closeAria")}
                  className="size-8 rounded-md bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] flex items-center justify-center cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto adm-scrollbar p-3 space-y-4">
                {domains.map((domain) => (
                  <div key={domain.id} className="space-y-1">
                    <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--adm-text-3)]">
                      {domain.label}
                    </p>
                    {renderNavItems(domain.items, true)}
                  </div>
                ))}
              </nav>
            </Motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdminSubNav;
