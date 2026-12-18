import { Search as FiSearch, User as FiUser, LogOut as FiLogOut, Home as FiHome, Menu as FiMenu, Sun as FiSun, Moon as FiMoon, Plus as FiPlus, ChevronDown as FiChevronDown } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { logoutUserApi } from "../../../api/userApi";
import { removeUser } from "../../../redux/userSlice";
import { clearCart } from "../../../redux/cartSlice";
import { useDispatch, useSelector } from "react-redux";
import { showSuccessToast } from "../../../utils/toastHelper";
import { useCurrentUser } from "../../../hooks/useUser";
import { useTranslation } from "react-i18next";
import Logo from "../../../components/ui/Logo";
import { LanguageSwitcher } from "../../../components/shared";
import NotificationBell from "../../../components/HeaderComponent/NotificationBell";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import CommandPaletteModal from "./CommandPaletteModal";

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
  "/admin/settings": "header.routes./admin/settings",
  "/admin/search": "header.routes./admin/search",
};

const HeaderAdmin = ({ toggleSidebar, isCollapsed, theme, toggleTheme }) => {
  const { t } = useTranslation(["admin", "common"]);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const reduxUser = useSelector((state) => state.user.user);
  const { data: resUser } = useCurrentUser();
  const user = reduxUser || resUser?.data;

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const profileMenuRef = useRef(null);

  const displayName =
    user?.username?.length > 15
      ? user.username.slice(0, 15) + "..."
      : user?.username || user?.email || "Admin";

  // Close profile menu on route change
  useEffect(() => {
    setShowProfileMenu(false);
  }, [location.pathname]);

  // Click outside listener for Admin profile menu
  useEffect(() => {
    if (!showProfileMenu) return;
    const handleClickOutside = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showProfileMenu]);

  // Global Keyboard shortcut listener (Ctrl+K / Cmd+K & Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
      } else if (e.key === "Escape") {
        setShowProfileMenu(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutUserApi();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      dispatch(removeUser());
      dispatch(clearCart());
      navigate("/admin/login", { replace: true });
      showSuccessToast(t("header.logoutSuccess"));
      setLoggingOut(false);
      setShowProfileMenu(false);
    }
  };

  const getBreadcrumb = () => {
    const path = location.pathname;
    if (ROUTE_LABEL_KEYS[path]) return t(ROUTE_LABEL_KEYS[path]);
    if (path.startsWith("/admin/order")) return t("header.orderDetail");
    if (path.startsWith("/admin/product")) return t("header.editProduct");
    return t("header.overview");
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full max-w-full overflow-x-clip items-center justify-between border-b border-slate-200/80 dark:border-dark-border bg-white/90 dark:bg-dark-surface/90 backdrop-blur-md px-3 sm:px-6 md:px-8 shadow-xs transition-colors duration-300">
      {/* Left Area: Toggle & Breadcrumbs */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={t("header.menuAria")}
          className="flex size-10 items-center justify-center rounded-xl text-slate-500 dark:text-dark-text-secondary hover:bg-slate-100 dark:hover:bg-dark-bg transition-colors cursor-pointer active:scale-95 border border-transparent hover:border-slate-200 dark:hover:border-dark-border shrink-0"
          title={
            isCollapsed
              ? t("header.expandSidebar")
              : t("header.collapseSidebar")
          }
        >
          <FiMenu className="size-5" />
        </button>

        {/* Brand / Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity shrink-0"
          title={t("header.homeTitle")}
        >
          <Logo
            size="sm"
            className="[&>div:last-child]:hidden sm:[&>div:last-child]:flex"
          />
        </Link>

        {/* Dynamic Breadcrumbs */}
        <div className="hidden lg:flex items-center gap-2.5 text-xs font-bold text-slate-400 dark:text-dark-text-secondary pl-3 border-l border-slate-200 dark:border-dark-border">
          <span className="uppercase tracking-widest text-[9px] bg-slate-100 dark:bg-dark-bg text-slate-500 px-2 py-0.5 rounded-md font-mono font-black border border-slate-200/60 dark:border-dark-border">
            ADMIN
          </span>
          <span className="text-slate-300 dark:text-slate-700">/</span>
          <span className="text-slate-900 dark:text-white font-extrabold tracking-tight truncate max-w-[200px]">
            {getBreadcrumb()}
          </span>
        </div>
      </div>

      {/* Center: Command Palette Trigger Input */}
      <div className="flex-1 max-w-md mx-4 hidden md:block">
        <button
          type="button"
          onClick={() => setShowCommandPalette(true)}
          className="w-full flex items-center justify-between h-10 px-3.5 bg-slate-100/70 dark:bg-dark-bg/70 hover:bg-white dark:hover:bg-dark-surface border border-slate-200/70 dark:border-dark-border rounded-xl text-xs text-slate-400 dark:text-dark-text-secondary hover:text-slate-700 dark:hover:text-white hover:border-primary/50 transition-all cursor-pointer shadow-2xs group"
          title={t("header.commandPaletteTitle")}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FiSearch className="size-4 text-slate-400 group-hover:text-primary transition-colors shrink-0" />
            <span className="truncate font-medium">
              {t("header.searchPlaceholder")}
            </span>
          </div>
          <span className="px-1.5 py-0.5 text-[9px] font-mono font-black text-slate-400 dark:text-dark-text-secondary bg-white dark:bg-dark-card rounded border border-slate-200 dark:border-dark-border shadow-xs shrink-0 group-hover:border-primary/40">
            Ctrl K
          </span>
        </button>
      </div>

      {/* Right Area: Actions, Notification, Theme, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Mobile Search Button */}
        <button
          type="button"
          onClick={() => setShowCommandPalette(true)}
          className="flex md:hidden size-10 items-center justify-center rounded-xl bg-slate-100/70 dark:bg-dark-bg/70 text-slate-600 dark:text-dark-text-secondary border border-slate-200/80 dark:border-dark-border hover:text-primary transition-all cursor-pointer active:scale-95 shrink-0"
          title={t("header.searchTitle")}
          aria-label={t("header.searchAria")}
        >
          <FiSearch className="size-4.5" />
        </button>

        {/* Quick Add Product Shortcut */}
        <Link
          to="/admin/products"
          className="hidden xl:flex items-center gap-1.5 h-9 px-3 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-bold transition-all active:scale-95"
          title={t("header.addProductTitle")}
        >
          <FiPlus className="size-4" />
          <span>{t("header.addProductShort")}</span>
        </Link>

        {/* Language Switcher */}
        <LanguageSwitcher compact className="hidden sm:inline-flex" />

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex size-10 items-center justify-center rounded-xl bg-slate-100/70 dark:bg-dark-bg/70 text-slate-600 dark:text-dark-text-secondary border border-slate-200/80 dark:border-dark-border hover:text-primary transition-all cursor-pointer active:scale-95 shrink-0"
          title={
            theme === "dark"
              ? t("header.switchToLight")
              : t("header.switchToDark")
          }
          aria-label={t("header.toggleThemeAria")}
        >
          {theme === "dark" ? (
            <FiSun className="size-4.5 text-amber-400 hover:rotate-90 transition-transform duration-300" />
          ) : (
            <FiMoon className="size-4.5 hover:-rotate-12 transition-transform duration-300" />
          )}
        </button>

        {/* Home Link */}
        <button
          type="button"
          onClick={() => navigate("/")}
          className="hidden sm:flex size-10 items-center justify-center rounded-xl bg-slate-100/70 dark:bg-dark-bg/70 text-slate-600 dark:text-dark-text-secondary border border-slate-200/80 dark:border-dark-border hover:text-primary transition-all cursor-pointer active:scale-95 shrink-0"
          title={t("header.storefrontHomeTitle")}
          aria-label={t("header.storefrontHomeTitle")}
        >
          <FiHome className="size-4.5" />
        </button>

        {/* Realtime Notification Bell */}
        <NotificationBell />

        <div className="hidden sm:block h-6 w-[1px] bg-slate-200 dark:border-dark-border mx-1"></div>

        {/* Admin Profile Dropdown */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            aria-expanded={showProfileMenu}
            aria-haspopup="true"
            className="flex items-center gap-2.5 rounded-xl p-1 pr-2 hover:bg-slate-100/80 dark:hover:bg-dark-bg transition-colors cursor-pointer active:scale-95 border border-transparent hover:border-slate-200 dark:hover:border-dark-border"
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt="Avatar"
                className="size-8 rounded-lg object-cover ring-2 ring-primary/20 shrink-0"
              />
            ) : (
              <div className="size-8 rounded-lg bg-primary text-white flex items-center justify-center text-xs font-black shadow-xs shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                {displayName}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-dark-text-secondary uppercase font-bold tracking-wider">
                {t("header.roleAdmin")}
              </p>
            </div>
            <FiChevronDown className="size-3.5 text-slate-400 hidden md:block" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-surface p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-dark-border mb-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.username || "Admin"}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-dark-text-secondary truncate mt-0.5">
                  {user?.email}
                </p>
              </div>

              <button
                onClick={() => {
                  navigate("/profile");
                  setShowProfileMenu(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-dark-text-primary hover:bg-slate-50 dark:hover:bg-dark-bg hover:text-primary transition-colors cursor-pointer"
              >
                <FiUser className="size-4" />
                <span>{t("header.profile")}</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-dark-border"></div>

              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors disabled:opacity-60 cursor-pointer"
              >
                  {loggingOut ? (
                    <>
                      <UnifiedSpinner size="xs" variant="danger" />
                      <span>{t("header.loggingOut")}</span>
                    </>
                  ) : (
                    <>
                      <FiLogOut className="size-4" />
                      <span>{t("header.logout")}</span>
                    </>
                  )}
                </button>
              </div>
            )}
        </div>
      </div>

      {/* Spotlight Command Palette Modal */}
      <CommandPaletteModal
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    </header>
  );
};

export default HeaderAdmin;
