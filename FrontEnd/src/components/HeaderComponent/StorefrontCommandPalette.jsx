import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { setAppLanguage } from "../../i18n";
import { isStaffRole } from "../../utils/rbac";
import {
  ShoppingBag,
  Layers,
  Sun,
  Moon,
  Globe,
  ShoppingCart,
  Heart,
  SlidersHorizontal,
  ClipboardList,
  User,
  Sparkles,
  LayoutDashboard,
  Zap,
  Cpu,
  ShieldCheck,
  ArrowLeftRight,
  Truck,
  BookOpen,
  Award,
  Ticket,
  UserCheck,
  HelpCircle,
  Receipt,
  Compass,
  Phone,
  Info,
} from "lucide-react";
import CommandPalette, {
  CommandGroup,
  CommandItem,
} from "../ui/CommandPalette";
import { searchSuggestionsApi } from "../../api/productApi";
import { getAllCategoryApi } from "../../api/categoryApi";
import debounce from "../../utils/debounce";
import { formatCurrency } from "../../utils/format";
import { useTheme } from "../../context/useTheme";

const StorefrontCommandPalette = ({
  isOpen,
  onClose,
  onOpenCart,
  onOpenVisualSearch,
}) => {
  const { t, i18n } = useTranslation("common");
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const user = useSelector((state) => state.user.user);

  const [query, setQuery] = useState("");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setProducts([]);
    if (categories.length === 0) {
      getAllCategoryApi(1, 8, "")
        .then((res) => {
          const list = res?.data?.categories || res?.categories || res?.data || [];
          if (Array.isArray(list)) setCategories(list.slice(0, 6));
        })
        .catch(() => {});
    }
  }, [isOpen, categories.length]);

  const debouncedSearch = useMemo(
    () =>
      debounce(async (val) => {
        if (!val.trim()) {
          setProducts([]);
          setLoading(false);
          return;
        }
        try {
          const res = await searchSuggestionsApi(val.trim());
          const list = res?.data?.products || res?.products || res?.data || [];
          setProducts(Array.isArray(list) ? list.slice(0, 6) : []);
        } catch {
          setProducts([]);
        } finally {
          setLoading(false);
        }
      }, 250),
    [],
  );

  const handleSearchChange = (val) => {
    setQuery(val);
    if (val.trim()) {
      setLoading(true);
      debouncedSearch(val);
    } else {
      setProducts([]);
      setLoading(false);
    }
  };

  const runAndClose = (fn) => {
    fn();
    onClose?.();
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
      placeholder={t("commandPalette.storefrontPlaceholder")}
      loading={loading}
      shouldFilter={!query.trim()}
      emptyMessage={t("commandPalette.empty")}
      footerHint="Ctrl+K"
      ariaLabel={t("commandPalette.title")}
    >
      {products.length > 0 && (
        <CommandGroup heading={t("commandPalette.groups.products")}>
          {products.map((p) => (
            <CommandItem
              key={`prod-${p.id}`}
              value={`product-${p.id}-${p.name}`}
              icon={ShoppingBag}
              badge={formatCurrency(p.displayPrice ?? p.basePrice ?? p.price, i18n.language)}
              onSelect={() =>
                runAndClose(() => navigate(`/product-detail/${p.slug || p.id}`))
              }
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {p.name}
                </p>
                {p.brand?.name && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    {p.brand.name}
                  </p>
                )}
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {categories.length > 0 && (
        <CommandGroup heading={t("commandPalette.groups.categories")}>
          {categories.map((cat) => (
            <CommandItem
              key={`cat-${cat.id}`}
              value={`category-${cat.name}`}
              icon={Layers}
              onSelect={() =>
                runAndClose(() =>
                  navigate(`/product-list?category=${encodeURIComponent(cat.slug || cat.id)}`),
                )
              }
            >
              <span className="truncate">{cat.name}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      <CommandGroup heading={t("commandPalette.groups.quickActions")}>
        <CommandItem
          value="action-theme-toggle"
          keywords={["theme", "dark", "light", "giao dien"]}
          icon={theme === "dark" ? Sun : Moon}
          onSelect={() => runAndClose(toggleTheme)}
        >
          <span>
            {theme === "dark" ? t("theme.light") : t("theme.dark")}
          </span>
        </CommandItem>

        <CommandItem
          value="action-language-toggle"
          keywords={["language", "vi", "en", "ngon ngu"]}
          icon={Globe}
          badge={i18n.language?.startsWith("vi") ? "VI / EN" : "EN / VI"}
          onSelect={() => runAndClose(toggleLanguage)}
        >
          <span>{t("commandPalette.actions.switchLanguage")}</span>
        </CommandItem>

        {onOpenVisualSearch && (
          <CommandItem
            value="action-visual-search"
            keywords={["ai", "image", "visual", "camera", "tim anh"]}
            icon={Sparkles}
            onSelect={() => runAndClose(onOpenVisualSearch)}
          >
            <span>{t("commandPalette.actions.visualSearch")}</span>
          </CommandItem>
        )}
      </CommandGroup>

      <CommandGroup heading={t("commandPalette.groups.navigation")}>
        {user && isStaffRole(user.role) && (
          <CommandItem
            value="nav-admin-dashboard"
            keywords={["admin", "dashboard", "quan tri", "panel"]}
            icon={LayoutDashboard}
            badge="Admin"
            onSelect={() => runAndClose(() => navigate("/admin/dashboard"))}
          >
            <span>{t("header.adminDashboard")}</span>
          </CommandItem>
        )}
        <CommandItem
          value="nav-products"
          keywords={["products", "san pham", "shop"]}
          icon={ShoppingBag}
          onSelect={() => runAndClose(() => navigate("/product-list"))}
        >
          <span>{t("nav.products")}</span>
        </CommandItem>
        <CommandItem
          value="nav-flash-sale"
          keywords={["flash sale", "khuyen mai", "giam gia", "deal"]}
          icon={Zap}
          onSelect={() => runAndClose(() => navigate("/flash-sale"))}
        >
          <span>{t("nav.flashSale")}</span>
        </CommandItem>
        <CommandItem
          value="nav-pc-builder"
          keywords={["pc builder", "build pc", "cau hinh"]}
          icon={Cpu}
          onSelect={() => runAndClose(() => navigate("/pc-builder"))}
        >
          <span>{t("nav.pcBuilder")}</span>
        </CommandItem>
        <CommandItem
          value="nav-warranty-lookup"
          keywords={["warranty", "imei", "serial", "bao hanh"]}
          icon={ShieldCheck}
          onSelect={() => runAndClose(() => navigate("/warranty-lookup"))}
        >
          <span>{t("nav.warranty")}</span>
        </CommandItem>
        <CommandItem
          value="nav-trade-in"
          keywords={["trade in", "thu cu", "doi moi"]}
          icon={ArrowLeftRight}
          onSelect={() => runAndClose(() => navigate("/trade-in"))}
        >
          <span>{t("nav.tradeIn")}</span>
        </CommandItem>
        <CommandItem
          value="nav-track-order"
          keywords={["track order", "theo doi", "van chuyen"]}
          icon={Truck}
          onSelect={() => runAndClose(() => navigate("/track-order"))}
        >
          <span>{t("nav.trackOrder")}</span>
        </CommandItem>
        <CommandItem
          value="nav-tech-hub"
          keywords={["tech hub", "blog", "article", "tin tuc"]}
          icon={BookOpen}
          onSelect={() => runAndClose(() => navigate("/tech-hub"))}
        >
          <span>{t("nav.techHub")}</span>
        </CommandItem>
        <CommandItem
          value="nav-loyalty"
          keywords={["loyalty", "diem thuong", "hang thanh vien"]}
          icon={Award}
          onSelect={() => runAndClose(() => navigate("/loyalty"))}
        >
          <span>{t("nav.loyalty")}</span>
        </CommandItem>
        <CommandItem
          value="nav-my-hub"
          keywords={["my hub", "khach hang", "trung tam"]}
          icon={UserCheck}
          onSelect={() => runAndClose(() => navigate("/my-hub"))}
        >
          <span>{t("nav.myHub")}</span>
        </CommandItem>
        <CommandItem
          value="nav-support-tickets"
          keywords={["ticket", "support", "ho tro", "khieu nai"]}
          icon={Ticket}
          onSelect={() => runAndClose(() => navigate("/support-tickets"))}
        >
          <span>{t("nav.supportTickets")}</span>
        </CommandItem>
        <CommandItem
          value="nav-my-invoices"
          keywords={["invoice", "vat", "hoa don", "tax"]}
          icon={Receipt}
          onSelect={() => runAndClose(() => navigate("/my-invoices"))}
        >
          <span>{t("nav.myInvoices", { defaultValue: "Hóa đơn VAT của tôi" })}</span>
        </CommandItem>
        <CommandItem
          value="nav-fortune-products"
          keywords={["fortune", "phong thuy", "van menh", "ai"]}
          icon={Compass}
          onSelect={() => runAndClose(() => navigate("/fortune-products"))}
        >
          <span>{t("nav.fortuneProducts")}</span>
        </CommandItem>
        <CommandItem
          value="nav-contact"
          keywords={["contact", "lien he", "hotline"]}
          icon={Phone}
          onSelect={() => runAndClose(() => navigate("/contact"))}
        >
          <span>{t("nav.contact", { defaultValue: "Liên hệ" })}</span>
        </CommandItem>
        <CommandItem
          value="nav-about"
          keywords={["about", "gioi thieu", "tientech"]}
          icon={Info}
          onSelect={() => runAndClose(() => navigate("/about"))}
        >
          <span>{t("nav.about", { defaultValue: "Giới thiệu" })}</span>
        </CommandItem>
        <CommandItem
          value="nav-support"
          keywords={["help", "faq", "huong dan", "ho tro"]}
          icon={HelpCircle}
          onSelect={() => runAndClose(() => navigate("/support"))}
        >
          <span>{t("nav.support")}</span>
        </CommandItem>
        <CommandItem
          value="nav-cart"
          keywords={["cart", "gio hang"]}
          icon={ShoppingCart}
          onSelect={() => runAndClose(() => (onOpenCart ? onOpenCart() : navigate("/cart")))}
        >
          <span>{t("nav.cart")}</span>
        </CommandItem>
        <CommandItem
          value="nav-orders"
          keywords={["orders", "don hang"]}
          icon={ClipboardList}
          onSelect={() => runAndClose(() => navigate("/orders"))}
        >
          <span>{t("nav.orders")}</span>
        </CommandItem>
        <CommandItem
          value="nav-wishlist"
          keywords={["wishlist", "yeu thich"]}
          icon={Heart}
          onSelect={() => runAndClose(() => navigate("/wishlist"))}
        >
          <span>{t("nav.wishlist")}</span>
        </CommandItem>
        <CommandItem
          value="nav-compare"
          keywords={["compare", "so sanh"]}
          icon={SlidersHorizontal}
          onSelect={() => runAndClose(() => navigate("/compare"))}
        >
          <span>{t("nav.compare")}</span>
        </CommandItem>
        <CommandItem
          value="nav-profile"
          keywords={["account", "profile", "tai khoan"]}
          icon={User}
          onSelect={() => runAndClose(() => navigate("/profile"))}
        >
          <span>{t("nav.account")}</span>
        </CommandItem>
      </CommandGroup>
    </CommandPalette>
  );
};

export default StorefrontCommandPalette;
