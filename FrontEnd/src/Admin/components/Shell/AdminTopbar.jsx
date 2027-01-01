import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Menu,
  Search,
  Plus,
  ChevronRight,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Store,
  Keyboard,
} from "lucide-react";
import { LanguageSwitcher, RoleGate } from "../../../components/shared";
import { PERMISSIONS } from "../../../utils/rbac";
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
  "/admin/attributes": "sidebar.items.attributes",
  "/admin/inventory": "sidebar.items.inventory",
  "/admin/articles": "sidebar.items.articles",
  "/admin/users": "header.routes./admin/users",
  "/admin/vouchers": "header.routes./admin/vouchers",
  "/admin/loyalty": "sidebar.items.loyalty",
  "/admin/abandoned-carts": "sidebar.items.abandonedCarts",
  "/admin/trade-in": "sidebar.items.tradeIn",
  "/admin/warranties": "sidebar.items.warranties",
  "/admin/reviews": "header.routes./admin/reviews",
  "/admin/payment": "header.routes./admin/payment",
  "/admin/invoices": "sidebar.items.invoices",
  "/admin/contacts": "sidebar.items.contacts",
  "/admin/live-chat": "sidebar.items.liveChat",
  "/admin/audit-logs": "sidebar.items.auditLogs",
  "/admin/settings": "header.routes./admin/settings",
  "/admin/search": "header.routes./admin/search",
};

const AdminTopbar = ({
  activeDomain,
  sidebarCollapsed,
  onToggleSidebar,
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
    <header className="sticky top-0 z-30 h-16 w-full max-w-full overflow-x-clip flex items-center justify-between gap-3 px-4 sm:px-6 bg-[var(--adm-surface-1)]/90 backdrop-blur-md border-b border-[var(--adm-border)] shrink-0">
      {/* Left: Toggle + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t("header.menuAria")}
          className="md:hidden size-10 rounded-xl flex items-center justify-center bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] cursor-pointer shrink-0 transition-colors"
        >
          <Menu className="size-4.5" />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={
            sidebarCollapsed ? t("header.expandSidebar") : t("header.collapseSidebar")
          }
          title={
            sidebarCollapsed ? t("header.expandSidebar") : t("header.collapseSidebar")
          }
          className="hidden md:flex size-9 rounded-xl items-center justify-center text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] cursor-pointer shrink-0 transition-colors"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="size-4.5" />
          ) : (
            <PanelLeftClose className="size-4.5" />
          )}
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          {activeDomain && (
            <>
              <span className="hidden sm:inline text-[var(--adm-text-3)] font-medium truncate max-w-[160px]">
                {activeDomain.label}
              </span>
              <ChevronRight className="hidden sm:inline size-3.5 text-[var(--adm-text-3)] shrink-0" />
            </>
          )}
          <span className="font-semibold text-[var(--adm-text-1)] truncate max-w-[170px] sm:max-w-[260px]">
            {currentPageLabel}
          </span>
        </nav>
      </div>

      {/* Center: Spacious Search / Command Trigger */}
      <div className="hidden md:flex flex-1 max-w-md mx-4">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="w-full h-10 px-3.5 rounded-xl flex items-center justify-between gap-2.5 bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-1)] border border-[var(--adm-border)] hover:border-[var(--adm-accent-border)] text-[var(--adm-text-3)] hover:text-[var(--adm-text-1)] text-sm transition-all cursor-pointer shadow-2xs"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Search className="size-4 shrink-0 text-[var(--adm-text-3)]" />
            <span className="truncate">{t("header.searchPlaceholder")}</span>
          </span>
          <kbd className="px-2 py-0.5 rounded-md bg-[var(--adm-surface-1)] border border-[var(--adm-border)] text-[11px] adm-mono text-[var(--adm-text-3)] shrink-0">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          aria-label={t("header.searchAria")}
          className="md:hidden size-10 rounded-xl flex items-center justify-center bg-[var(--adm-surface-2)] border border-[var(--adm-border)] text-[var(--adm-text-2)] cursor-pointer shrink-0"
        >
          <Search className="size-4" />
        </button>

        <RoleGate requiredPermission={PERMISSIONS.PRODUCTS_MANAGE}>
          <Link
            to="/admin/products?action=create"
            title={t("header.addProductTitle")}
            className="hidden lg:inline-flex items-center gap-1.5 h-10 px-4 rounded-xl adm-btn-primary text-xs font-semibold transition-all shrink-0"
          >
            <Plus className="size-4" />
            <span>{t("header.addProductShort")}</span>
          </Link>
        </RoleGate>

        <Link
          to="/"
          title={t("header.storefrontHomeTitle")}
          aria-label={t("header.storefrontHomeTitle")}
          className="hidden sm:flex size-9 rounded-xl items-center justify-center bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:text-[var(--adm-accent)] cursor-pointer shrink-0 transition-colors"
        >
          <Store className="size-4" />
        </Link>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("tientech:open_shortcuts"))}
          title={t("common:shortcuts.title")}
          aria-label={t("common:shortcuts.title")}
          className="hidden sm:flex size-9 rounded-xl items-center justify-center bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] border border-[var(--adm-border)] text-[var(--adm-text-2)] hover:text-[var(--adm-accent)] cursor-pointer shrink-0 transition-colors"
        >
          <Keyboard className="size-4" />
        </button>

        <LanguageSwitcher compact className="hidden sm:inline-flex" />

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={t("header.toggleThemeAria")}
          title={theme === "dark" ? t("header.switchToLight") : t("header.switchToDark")}
          className="size-10 sm:size-9 rounded-xl flex items-center justify-center bg-[var(--adm-surface-2)] hover:bg-[var(--adm-surface-3)] border border-[var(--adm-border)] text-[var(--adm-text-2)] cursor-pointer shrink-0 transition-colors"
        >
          {theme === "dark" ? (
            <Sun className="size-4 text-[var(--adm-amber)]" />
          ) : (
            <Moon className="size-4" />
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
