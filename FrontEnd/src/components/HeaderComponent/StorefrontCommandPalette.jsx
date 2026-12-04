import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
    i18n.changeLanguage(nextLang);
    localStorage.setItem("lang", nextLang);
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
        <CommandItem
          value="nav-products"
          keywords={["products", "san pham", "shop"]}
          icon={ShoppingBag}
          onSelect={() => runAndClose(() => navigate("/product-list"))}
        >
          <span>{t("nav.products")}</span>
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
