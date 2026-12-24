import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { setAppLanguage } from "../../../i18n";
import {
  Sun,
  Moon,
  Globe,
  FileText,
  ShoppingBag,
  Package,
  User,
  Plus,
  TicketPercent,
  Boxes,
  ShieldCheck,
  DatabaseZap,
  RefreshCw,
  Store,
  Tag,
  Receipt,
  MessageSquareText,
  ArrowLeftRight,
  Newspaper,
  FolderTree,
} from "lucide-react";
import CommandPalette, {
  CommandGroup,
  CommandItem,
} from "../../../components/ui/CommandPalette";
import {
  globalSearchApi,
  exportRevenue,
  syncEmbeddings,
  reloadVectorIndexApi,
} from "../../../api/adminApi";
import { showInfoToast, showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import debounce from "../../../utils/debounce";
import { formatCurrency } from "../../../utils/format";
import { getAdminDomains, filterAdminDomainsByRole } from "../../config/adminNavigation";
import { useSelector } from "react-redux";
import { hasPermission, isAdminRole, PERMISSIONS } from "../../../utils/rbac";

const EMPTY_SEARCH_RESULTS = {
  products: [],
  orders: [],
  users: [],
  warranties: [],
  vouchers: [],
  articles: [],
  brands: [],
  categories: [],
  invoices: [],
  tickets: [],
  tradeIns: [],
};

const CommandPaletteModal = ({ isOpen, onClose, theme, toggleTheme }) => {
  const { t, i18n } = useTranslation(["common", "admin"]);
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState(EMPTY_SEARCH_RESULTS);
  const [isLoading, setIsLoading] = useState(false);

  const navItems = useMemo(() => {
    const domains = filterAdminDomainsByRole(
      getAdminDomains((key) => t(`admin:${key}`)),
      user?.role,
    );
    return domains.flatMap((d) =>
      d.items.map((item) => ({
        key: `${d.id}-${item.to}`,
        label: item.label,
        group: d.label,
        path: item.to,
        icon: item.icon,
      })),
    );
  }, [t, user?.role]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setResults(EMPTY_SEARCH_RESULTS);
    setIsLoading(false);
  }, [isOpen]);

  const debouncedSearch = useMemo(
    () =>
      debounce(async (val) => {
        if (!val.trim()) {
          setResults(EMPTY_SEARCH_RESULTS);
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
              warranties: res.data?.warranties || [],
              vouchers: res.data?.vouchers || [],
              articles: res.data?.articles || [],
              brands: res.data?.brands || [],
              categories: res.data?.categories || [],
              invoices: res.data?.invoices || [],
              tickets: res.data?.tickets || [],
              tradeIns: res.data?.tradeIns || [],
            });
          }
        } catch {
          setResults(EMPTY_SEARCH_RESULTS);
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
      setResults(EMPTY_SEARCH_RESULTS);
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
        `Bao-cao-doanh-thu-${new Date().toLocaleDateString(i18n.language === "en" ? "en-US" : "vi-VN")}.xlsx`,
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
    setAppLanguage(nextLang);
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

      {results.warranties.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.warranties")}>
          {results.warranties.map((w) => (
            <CommandItem
              key={`admin-warranty-${w.id}`}
              value={`warranty-${w.id}-${w.serialOrImei}`}
              icon={ShieldCheck}
              badge={w.status}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/warranties?search=${encodeURIComponent(w.serialOrImei || "")}`))
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)] adm-mono">{w.serialOrImei}</p>
                <p className="text-xs text-[var(--adm-text-3)] truncate">#{w.orderId}</p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.vouchers.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.vouchers")}>
          {results.vouchers.map((v) => (
            <CommandItem
              key={`admin-voucher-${v.id}`}
              value={`voucher-${v.id}-${v.code}`}
              icon={TicketPercent}
              badge={v.code}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/vouchers?search=${encodeURIComponent(v.code || "")}`))
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)]">{v.name || v.code}</p>
                <p className="text-xs text-[var(--adm-text-3)] truncate">{v.type}</p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.articles.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.articles")}>
          {results.articles.map((a) => (
            <CommandItem
              key={`admin-article-${a.id}`}
              value={`article-${a.id}-${a.title}`}
              icon={Newspaper}
              badge={a.status}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/articles?search=${encodeURIComponent(a.title || "")}`))
              }
            >
              <p className="truncate font-medium text-[var(--adm-text-1)]">{a.title}</p>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.brands.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.brands")}>
          {results.brands.map((b) => (
            <CommandItem
              key={`admin-brand-${b.id}`}
              value={`brand-${b.id}-${b.name}`}
              icon={Tag}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/brands?search=${encodeURIComponent(b.name || "")}`))
              }
            >
              <p className="truncate font-medium text-[var(--adm-text-1)]">{b.name}</p>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.categories.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.categories")}>
          {results.categories.map((c) => (
            <CommandItem
              key={`admin-category-${c.id}`}
              value={`category-${c.id}-${c.name}`}
              icon={FolderTree}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/categories?search=${encodeURIComponent(c.name || "")}`))
              }
            >
              <p className="truncate font-medium text-[var(--adm-text-1)]">{c.name}</p>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.invoices.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.invoices")}>
          {results.invoices.map((inv) => (
            <CommandItem
              key={`admin-invoice-${inv.id}`}
              value={`invoice-${inv.id}-${inv.taxCode}`}
              icon={Receipt}
              badge={inv.status}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/invoices?search=${encodeURIComponent(inv.taxCode || inv.companyName || "")}`))
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)]">{inv.companyName}</p>
                <p className="text-xs text-[var(--adm-text-3)] adm-mono">{inv.taxCode}</p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.tickets.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.tickets")}>
          {results.tickets.map((tk) => (
            <CommandItem
              key={`admin-ticket-${tk.id}`}
              value={`ticket-${tk.id}-${tk.ticketCode}`}
              icon={MessageSquareText}
              badge={tk.status}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/contacts?search=${encodeURIComponent(tk.ticketCode || "")}`))
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)]">{tk.subject}</p>
                <p className="text-xs text-[var(--adm-text-3)] truncate">{tk.ticketCode} — {tk.name}</p>
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {results.tradeIns.length > 0 && (
        <CommandGroup heading={t("admin:commandPalette.groups.tradeIns")}>
          {results.tradeIns.map((ti) => (
            <CommandItem
              key={`admin-tradein-${ti.id}`}
              value={`tradein-${ti.id}-${ti.requestCode}`}
              icon={ArrowLeftRight}
              badge={ti.status}
              onSelect={() =>
                runAndClose(() => navigate(`/admin/trade-in?search=${encodeURIComponent(ti.requestCode || "")}`))
              }
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[var(--adm-text-1)]">{ti.deviceModel}</p>
                <p className="text-xs text-[var(--adm-text-3)] truncate">{ti.requestCode} — {ti.customerName}</p>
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

      {(hasPermission(user?.role, PERMISSIONS.PRODUCTS_MANAGE) ||
        hasPermission(user?.role, PERMISSIONS.VOUCHERS_MANAGE) ||
        hasPermission(user?.role, PERMISSIONS.ARTICLES_MANAGE) ||
        hasPermission(user?.role, PERMISSIONS.INVENTORY_MANAGE) ||
        hasPermission(user?.role, PERMISSIONS.WARRANTY_MANAGE)) && (
        <CommandGroup heading={t("features:adminSmart.quickCreate.groupTitle", "Quick Create")}>
          {hasPermission(user?.role, PERMISSIONS.PRODUCTS_MANAGE) && (
            <CommandItem
              value="quick-create-product"
              keywords={["new product", "create product", "tạo sản phẩm"]}
              icon={Plus}
              onSelect={() => runAndClose(() => navigate("/admin/products"))}
            >
              <span>{t("features:adminSmart.quickCreate.newProduct", "Tạo sản phẩm mới")}</span>
            </CommandItem>
          )}
          {hasPermission(user?.role, PERMISSIONS.VOUCHERS_MANAGE) && (
            <>
              <CommandItem
                value="quick-create-voucher"
                keywords={["new voucher", "coupon", "tạo voucher", "mã giảm giá"]}
                icon={TicketPercent}
                onSelect={() => runAndClose(() => navigate("/admin/vouchers"))}
              >
                <span>{t("features:adminSmart.quickCreate.newVoucher", "Tạo mã giảm giá (Voucher)")}</span>
              </CommandItem>
              <CommandItem
                value="quick-create-recovery-voucher"
                keywords={["abandoned cart", "recovery", "cứu giỏ hàng"]}
                icon={TicketPercent}
                badge="Smart"
                onSelect={() => runAndClose(() => navigate("/admin/vouchers?preset=recovery"))}
              >
                <span>{t("features:adminSmart.quickCreate.recoveryVoucher", "Tạo Voucher cứu giỏ hàng bỏ quên")}</span>
              </CommandItem>
            </>
          )}
          {hasPermission(user?.role, PERMISSIONS.ARTICLES_MANAGE) && (
            <CommandItem
              value="quick-create-article"
              keywords={["article", "blog", "tech hub", "bài viết"]}
              icon={FileText}
              onSelect={() => runAndClose(() => navigate("/admin/articles"))}
            >
              <span>{t("features:adminSmart.quickCreate.newArticle", "Tạo bài viết Tech Hub")}</span>
            </CommandItem>
          )}
          {hasPermission(user?.role, PERMISSIONS.INVENTORY_MANAGE) && (
            <CommandItem
              value="quick-create-restock"
              keywords={["inventory", "restock", "nhập kho"]}
              icon={Boxes}
              onSelect={() => runAndClose(() => navigate("/admin/inventory?action=restock"))}
            >
              <span>{t("features:adminSmart.quickCreate.newRestock", "Tạo phiếu nhập kho")}</span>
            </CommandItem>
          )}
          {hasPermission(user?.role, PERMISSIONS.WARRANTY_MANAGE) && (
            <CommandItem
              value="quick-create-warranty"
              keywords={["warranty", "imei", "bảo hành"]}
              icon={ShieldCheck}
              onSelect={() => runAndClose(() => navigate("/admin/warranties?action=create"))}
            >
              <span>{t("features:adminSmart.quickCreate.newWarranty", "Tạo phiếu bảo hành")}</span>
            </CommandItem>
          )}
        </CommandGroup>
      )}

      {isAdminRole(user?.role) && (
        <CommandGroup heading={t("features:adminSmart.quickCreate.smartGroupTitle", "Smart Actions")}>
          <CommandItem
            value="smart-sync-vector"
            keywords={["ai", "vector", "embedding", "sync", "đồng bộ"]}
            icon={DatabaseZap}
            badge="AI"
            onSelect={() =>
              runAndClose(async () => {
                showInfoToast(t("features:adminSmart.vectorStatus.syncing", "Đang đồng bộ Vector AI..."));
                try {
                  await syncEmbeddings("missing");
                  showSuccessToast(t("features:adminSmart.vectorStatus.syncSuccess", "Đã đồng bộ Vector Embeddings!"));
                } catch {
                  showErrorToast(t("features:adminSmart.vectorStatus.syncError", "Không thể đồng bộ Vector Embeddings."));
                }
              })
            }
          >
            <span>{t("features:adminSmart.quickCreate.syncVector", "Đồng bộ Vector Embeddings AI")}</span>
          </CommandItem>
          <CommandItem
            value="smart-reload-vector"
            keywords={["ai", "vector", "reload", "index"]}
            icon={RefreshCw}
            badge="AI"
            onSelect={() =>
              runAndClose(async () => {
                showInfoToast(t("features:adminSmart.vectorStatus.reloading", "Đang tải lại Vector Index..."));
                try {
                  await reloadVectorIndexApi();
                  showSuccessToast(t("features:adminSmart.vectorStatus.reloadSuccess", "Đã tải lại Vector Index!"));
                } catch {
                  showErrorToast(t("features:adminSmart.vectorStatus.reloadError", "Không thể tải lại Vector Index."));
                }
              })
            }
          >
            <span>{t("features:adminSmart.quickCreate.reloadVector", "Tải lại AI Vector Index")}</span>
          </CommandItem>
        </CommandGroup>
      )}

      <CommandGroup heading={t("commandPalette.groups.quickActions")}>
        <CommandItem
          value="admin-action-global-search-page"
          keywords={["search", "global", "tim kiem", "toan cuc"]}
          icon={FileText}
          onSelect={() => runAndClose(() => navigate("/admin/search"))}
        >
          <span>{t("admin:search.title")}</span>
        </CommandItem>
        <CommandItem
          value="admin-action-back-storefront"
          keywords={["store", "home", "shop", "storefront", "cua hang", "trang chu"]}
          icon={Store}
          onSelect={() => runAndClose(() => navigate("/"))}
        >
          <span>{t("admin:commandPalette.backToStore")}</span>
        </CommandItem>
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
        {hasPermission(user?.role, PERMISSIONS.REVENUE_VIEW) && (
          <CommandItem
            value="admin-action-export-revenue"
            keywords={["export", "excel", "revenue"]}
            icon={FileText}
            onSelect={() => runAndClose(handleExportExcel)}
          >
            <span>{t("admin:commandPalette.exportReportLabel")}</span>
          </CommandItem>
        )}
      </CommandGroup>
    </CommandPalette>
  );
};

export default CommandPaletteModal;
