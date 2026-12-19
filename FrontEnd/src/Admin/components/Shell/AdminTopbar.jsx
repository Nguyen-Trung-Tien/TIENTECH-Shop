import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Menu,
  PanelLeftOpen,
  Search,
  Plus,
  ChevronRight,
  Sun,
  Moon,
} from "lucide-react";
import { LanguageSwitcher } from "../../../components/shared";
import NotificationBell from "../../../components/HeaderComponent/NotificationBell";
import CommandPaletteModal from "../HeaderAdminComponent/CommandPaletteModal";

const ROUTE_LABEL_KEYS = {
  "/admin": "header.routes./admin",
  "/admin/dashboard": "header.routes./admin/dashboard",
  "/admin/orders": "header.routes./admin/orders",
  "/admin/products": "header.routes./admin/products",
  "/admin/revenue": "header.routes./admin/revenue",
  "/admin/categories": "header.routes./admin/categories",
  "/admin/brands": "header.routes./admin/brands",
  "/admin/users": "header.routes./admin/users",
  "/admin/vouchers": "header.routes./admin/vouchers",
  "/admin/reviews": "header.routes./admin/reviews",
  "/admin/payment": "header.routes./admin/payment",
  "/admin/contacts": "sidebar.items.contacts",
  "/admin/live-chat": "sidebar.items.liveChat",
  "/admin/settings": "header.routes./admin/settings",
  "/admin/search": "header.routes./admin/search",
};

const AdminTopbar = ({
  activeDomain,
  subNavCollapsed,
  onToggleSubNav,
  onOpenMobileMenu,
  theme,
  toggleTheme,
}) => {
  const { t } = useTranslation(["admin", "common"]);
  const location = useLocation();
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentPageLabel = (() => {
    const path = location.pathname;
    if (ROUTE_LABEL_KEYS[path]) return t(ROUTE_LABEL_KEYS[path]);
    if (path.startsWith("/admin/order")) return t("header.orderDetail");
    if (path.startsWith("/admin/product")) return t("header.editProduct");
    return t("header.overview");
  })();

  return (
    <header className="sticky top-0 z-30 h-12 w-full max-w-full overflow-x-clip flex items-center justify-between gap-2 px-3 sm:px-4 bg-[var(--adm-surface-1)]/95 backdrop-blur-md border-b border-[var(--adm-border)] shrink-0">
      {/* Left: Mobile Menu / Desktop SubNav Expand + Breadcrumb */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t("header.menuAria")}
          className="md:hidden size-8 rounded-md flex items-center justify-center text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] cursor-pointer shrink-0"
        >
          <Menu className="size-4" />
        </button>

        {subNavCollapsed && (
          <button
            type="button"
            onClick={onToggleSubNav}
            aria-label={t("header.expandSidebar")}
            title={t("header.expandSidebar")}
            className="hidden md:flex size-8 rounded-md items-center justify-center text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] cursor-pointer shrink-0"
          >
            <PanelLeftOpen className="size-4" />
          </button>
        )}

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
          {activeDomain && (
            <>
              <span className="hidden sm:inline text-[var(--adm-text-3)] font-medium truncate max-w-[140px]">
                {activeDomain.label}
              </span>
              <ChevronRight className="hidden sm:inline size-3 text-[var(--adm-text-3)] shrink-0" />
            </>
          )}
          <span className="font-semibold text-[var(--adm-text-1)] truncate max-w-[160px] sm:max-w-[240px]">
            {currentPageLabel}
          </span>
        </nav>
      </div>

      {/* Center: Raycast-style Command Trigger */}
      <div className="hidden md:flex flex-1 max-w-sm mx-3">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="w-full h-8 px-2.5 rounded-md flex items-center justify-between gap-2 bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)]/80 border border-[var(--adm-border)] hover:border-[var(--adm-accent-border)] text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] text-xs transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="size-3.5 shrink-0" />
            <span className="truncate">{t("header.searchPlaceholder")}</span>
          </span>
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--adm-surface-1)] border border-[var(--adm-border)] text-[10px] adm-mono text-[var(--adm-text-3)] shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label={t("header.searchAria")}
          className="md:hidden size-8 rounded-md flex items-center justify-center bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] cursor-pointer shrink-0"
        >
          <Search className="size-3.5" />
        </button>

        <Link
          to="/admin/products"
          title={t("header.addProductTitle")}
          className="hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md bg-[var(--adm-accent-solid)] hover:bg-[var(--adm-accent-hover)] text-white text-xs font-medium transition-colors shrink-0"
        >
          <Plus className="size-3.5" />
          <span>{t("header.addProductShort")}</span>
        </Link>

        <LanguageSwitcher compact className="hidden sm:inline-flex" />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={t("header.toggleThemeAria")}
          className="md:hidden size-8 rounded-md flex items-center justify-center bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] cursor-pointer shrink-0"
        >
          {theme === "dark" ? (
            <Sun className="size-3.5 text-[var(--adm-amber)]" />
          ) : (
            <Moon className="size-3.5" />
          )}
        </button>

        <NotificationBell />
      </div>

      <CommandPaletteModal
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    </header>
  );
};

export default AdminTopbar;
