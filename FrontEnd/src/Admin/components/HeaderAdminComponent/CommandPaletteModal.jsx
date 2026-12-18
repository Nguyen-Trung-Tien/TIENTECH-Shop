import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Box,
  Layers,
  ClipboardList,
  Users,
  Warehouse,
  History,
  TicketPercent,
  BarChart2,
  DollarSign,
  Settings,
  Sun,
  Moon,
  Globe,
  FileText,
  ShoppingBag,
  Package,
  User,
  Tag,
} from "lucide-react";
import CommandPalette, {
  CommandGroup,
  CommandItem,
} from "../../../components/ui/CommandPalette";
import { globalSearchApi, exportRevenue } from "../../../api/adminApi";
import { showInfoToast, showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import debounce from "../../../utils/debounce";
import { formatCurrency } from "../../../utils/format";

const ADMIN_NAV_ITEMS = [
  { key: "dashboard", labelKey: "admin:commandPalette.navItems.dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { key: "products", labelKey: "admin:commandPalette.navItems.products", path: "/admin/products", icon: Box },
  { key: "orders", labelKey: "admin:commandPalette.navItems.orders", path: "/admin/orders", icon: ClipboardList },
  { key: "inventory", labelKey: "admin:commandPalette.navItems.inventory", path: "/admin/inventory", icon: Warehouse },
  { key: "users", labelKey: "admin:commandPalette.navItems.users", path: "/admin/users", icon: Users },
  { key: "vouchers", labelKey: "admin:commandPalette.navItems.vouchers", path: "/admin/vouchers", icon: TicketPercent },
  { key: "categories", labelKey: "admin:commandPalette.navItems.categories", path: "/admin/categories", icon: Layers },
  { key: "brands", labelKey: "admin:commandPalette.navItems.brands", path: "/admin/brands", icon: Tag },
  { key: "revenue", labelKey: "admin:commandPalette.navItems.revenue", path: "/admin/revenue", icon: BarChart2 },
  { key: "payment", labelKey: "admin:commandPalette.navItems.payment", path: "/admin/payment", icon: DollarSign },
  { key: "audit", labelKey: "admin:commandPalette.navItems.audit", path: "/admin/audit-logs", icon: History },
  { key: "settings", labelKey: "admin:commandPalette.navItems.settings", path: "/admin/settings", icon: Settings },
];

const CommandPaletteModal = ({ isOpen, onClose, theme, toggleTheme }) => {
  const { t, i18n } = useTranslation(["common", "admin"]);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ products: [], orders: [], users: [] });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setResults({ products: [], orders: [], users: [] });
    setIsLoading(false);
  }, [isOpen]);

  const debouncedSearch = useMemo(
    () =>
      debounce(async (val) => {
        if (!val.trim()) {
          setResults({ products: [], orders: [], users: [] });
          setIsLoading(false);
          return;
        }
        try {
          const res = await globalSearchApi(val.trim());
          if (res?.errCode === 0) {
            setResults({
              products: res.data?.products || [],
              orders: res.data?.orders || [],
              users: res.data?.users || [],
            });
          }
        } catch {
          setResults({ products: [], orders: [], users: [] });
        } finally {
          setIsLoading(false);
        }
      }, 280),
    [],
  );

  const handleSearchChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setIsLoading(true);
      debouncedSearch(val);
    } else {
      setResults({ products: [], orders: [], users: [] });
      setIsLoading(false);
    }
  };

  const runAndClose = (fn) => {
    fn();
    onClose?.();
  };

  const handleExportExcel = async () => {
    try {
      showInfoToast(t("admin:commandPalette.exportGenerating"));
      const blob = await exportRevenue();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Bao-cao-doanh-thu-${new Date().toLocaleDateString("vi-VN")}.xlsx`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showSuccessToast(t("admin:commandPalette.exportSuccess"));
    } catch {
      showErrorToast(t("admin:commandPalette.exportError"));
    }
  };

  const toggleLanguage = () => {
    const nextLang = i18n.language?.startsWith("vi") ? "en" : "vi";
    i18n.changeLanguage(nextLang);
    localStorage.setItem("lang", nextLang);
  };

  return (
    <CommandPalette
      isOpen={isOpen}
      onClose={onClose}
      searchValue={query}
      onSearchChange={handleSearchChange}
      placeholder={t("commandPalette.adminPlaceholder")}
      loading={isLoading}
      shouldFilter={!query.trim()}
      emptyMessage={t("commandPalette.empty")}
      footerHint="Admin Ctrl+K"
      ariaLabel={t("commandPalette.title")}
    >
      {results.products.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.products")}>
          {results.products.map((p) => (
            <CommandItem
              key={`admin-prod-${p.id}`}
              value={`prod-${p.id}-${p.name}`}
              icon={ShoppingBag}
              badge={formatCurrency(p.basePrice, i18n.language)}
              onSelect={() => runAndClose(() => navigate(`/admin/products?search=${encodeURIComponent(p.name)}`))}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {p.name}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 tabular-nums">
                  <span>SKU: {p.sku || "N/A"}</span>
                  <span aria-hidden="true">/</span>
                  <span>{t("admin:commandPalette.stockLabel", { count: p.totalStock ?? 0 })}</span>
                </p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.orders.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.orders")}>
          {results.orders.map((o) => (
            <CommandItem
              key={`admin-order-${o.id}`}
              value={`order-${o.id}-${o.orderCode || ""}`}
              icon={Package}
              badge={formatCurrency(o.totalPrice, i18n.language)}
              onSelect={() => runAndClose(() => navigate(`/admin/orders?search=${encodeURIComponent(o.orderCode || o.id)}`))}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  #{o.orderCode || o.id}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  {o.status}
                </p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.users.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.users")}>
          {results.users.map((u) => (
            <CommandItem
              key={`admin-user-${u.id}`}
              value={`user-${u.id}-${u.email}`}
              icon={User}
              badge={u.role}
              onSelect={() => runAndClose(() => navigate(`/admin/users?search=${encodeURIComponent(u.email || u.username)}`))}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {u.username || u.email}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                  {u.email}
                </p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      <CommandGroup heading={t("commandPalette.groups.navigation")}>
        {ADMIN_NAV_ITEMS.map((item) => {
          const itemLabel = t(item.labelKey);
          return (
            <CommandItem
              key={item.key}
              value={`nav-${item.key}-${itemLabel}`}
              icon={item.icon}
              onSelect={() => runAndClose(() => navigate(item.path))}
            >
              <span>{itemLabel}</span>
            </CommandItem>
          );
        })}
      </CommandGroup>

      <CommandGroup heading={t("commandPalette.groups.quickActions")}>
        <CommandItem
          value="admin-action-theme"
          keywords={["theme", "dark", "light"]}
          icon={theme === "dark" ? Sun : Moon}
          onSelect={() => runAndClose(() => toggleTheme?.())}
        >
          <span>{theme === "dark" ? t("theme.light") : t("theme.dark")}</span>
        </CommandItem>
        <CommandItem
          value="admin-action-language"
          keywords={["language", "vi", "en"]}
          icon={Globe}
          badge={i18n.language?.startsWith("vi") ? "VI / EN" : "EN / VI"}
          onSelect={() => runAndClose(toggleLanguage)}
        >
          <span>{t("commandPalette.actions.switchLanguage")}</span>
        </CommandItem>
        <CommandItem
          value="admin-action-export-revenue"
          keywords={["export", "excel", "revenue"]}
          icon={FileText}
          onSelect={() => runAndClose(handleExportExcel)}
        >
          <span>{t("admin:commandPalette.exportReportLabel")}</span>
        </CommandItem>
      </CommandGroup>
    </CommandPalette>
  );
};

export default CommandPaletteModal;
