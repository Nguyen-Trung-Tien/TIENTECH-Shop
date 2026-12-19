import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sun,
  Moon,
  Globe,
  FileText,
  ShoppingBag,
  Package,
  User,
} from "lucide-react";
import CommandPalette, {
  CommandGroup,
  CommandItem,
} from "../../../components/ui/CommandPalette";
import { globalSearchApi, exportRevenue } from "../../../api/adminApi";
import { showInfoToast, showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import debounce from "../../../utils/debounce";
import { formatCurrency } from "../../../utils/format";
import { getAdminDomains } from "../../config/adminNavigation";

const CommandPaletteModal = ({ isOpen, onClose, theme, toggleTheme }) => {
  const { t, i18n } = useTranslation(["common", "admin"]);
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ products: [], orders: [], users: [] });
  const [isLoading, setIsLoading] = useState(false);

  const navItems = useMemo(() => {
    const domains = getAdminDomains((key) => t(`admin:${key}`));
    return domains.flatMap((d) =>
      d.items.map((item) => ({
        key: `${d.id}-${item.to}`,
        label: item.label,
        group: d.label,
        path: item.to,
        icon: item.icon,
      })),
    );
  }, [t]);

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
      footerHint="Obsidian Ctrl+K"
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
              onSelect={() =>
                runAndClose(() =>
                  navigate(`/admin/products?search=${encodeURIComponent(p.name)}`),
                )
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)]">
                  {p.name}
                </p>
                <p className="text-xs text-[var(--adm-text-3)] flex items-center gap-2 adm-mono">
                  <span>SKU: {p.sku || "N/A"}</span>
                  <span aria-hidden="true">/</span>
                  <span>
                    {t("admin:commandPalette.stockLabel", { count: p.totalStock ?? 0 })}
                  </span>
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
              onSelect={() =>
                runAndClose(() =>
                  navigate(`/admin/orders?search=${encodeURIComponent(o.orderCode || o.id)}`),
                )
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)] adm-mono">
                  #{o.orderCode || o.id}
                </p>
                <p className="text-xs text-[var(--adm-text-3)] truncate">{o.status}</p>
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
              onSelect={() =>
                runAndClose(() =>
                  navigate(`/admin/users?search=${encodeURIComponent(u.email || u.username)}`),
                )
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)]">
                  {u.username || u.email}
                </p>
                <p className="text-xs text-[var(--adm-text-3)] truncate">{u.email}</p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      <CommandGroup heading={t("commandPalette.groups.navigation")}>
        {navItems.map((item) => (
          <CommandItem
            key={item.key}
            value={`nav-${item.key}-${item.label}-${item.group}`}
            icon={item.icon}
            badge={item.group}
            onSelect={() => runAndClose(() => navigate(item.path))}
          >
            <span>{item.label}</span>
          </CommandItem>
        ))}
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
