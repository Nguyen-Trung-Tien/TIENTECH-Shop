import {
  Search as FiSearch,
  ShoppingCart as FiShoppingCart,
  User as FiUser,
  LogOut as FiLogOut,
  ChevronDown as FiChevronDown,
  X as FiX,
  Menu as FiMenu,
  Box as FiBox,
  Package as FiPackage,
  ShoppingBag as FiShoppingBag,
  Compass as FiCompass,
  Sun as FiSun,
  Moon as FiMoon,
  Heart as FiHeart,
  CheckCircle2 as FiCheckCircle,
  Camera as FiCamera,
  HelpCircle as FiHelpCircle,
  PhoneCall as FiPhoneCall,
  SlidersHorizontal as FiSliders,
  Zap,
  Cpu,
  ArrowLeftRight,
  ShieldCheck,
  Award,
  BookOpen,
  Truck,
  Sparkles,
  UserCheck,
  Ticket,
  Compass,
  LayoutDashboard,
  Receipt,
} from "lucide-react";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { isStaffRole } from "../../utils/rbac";
import { Link, useNavigate, useLocation } from "react-router-dom";

import { m as Motion, AnimatePresence } from "framer-motion";
import { useSelector, useDispatch } from "react-redux";

import { removeUser } from "../../redux/userSlice";
import { clearCart, openCartDrawer } from "../../redux/cartSlice";
import { logoutUserApi } from "../../api/userApi";
import { useCurrentUser } from "../../hooks/useUser";
import Logo from "../ui/Logo";
import { LanguageSwitcher } from "../shared";
import { showSuccessToast } from "../../utils/toastHelper";
import NotificationBell from "./NotificationBell";
import VisualSearchModal from "./VisualSearchModal";
import OmniSearchModal from "./OmniSearchModal";
import StorefrontCommandPalette from "./StorefrontCommandPalette";
import Tooltip from "../ui/Tooltip";
import UnifiedSpinner from "../Loading/UnifiedSpinner";
import { useTheme } from "../../context/useTheme";
import { useTranslation } from "react-i18next";

function Header() {
  const { t } = useTranslation("common");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState(false);
  const [isOmniSearchOpen, setIsOmniSearchOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const userMenuRef = useRef(null);
  const toolsMenuRef = useRef(null);
  
  const { theme, toggleTheme } = useTheme();

  const reduxUser = useSelector((state) => state.user.user);
  const { data: resUser } = useCurrentUser();
  const user = reduxUser || resUser?.data;

  const cartItemCount = useSelector(
    (state) =>
      state.cart.cartItems?.reduce((sum, i) => sum + (i.quantity || 0), 0) || 0,
  );

  const avatarUrl = user?.avatar || "/images/no-image.png";

  // Scroll & Location Listeners
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
    setIsToolsMenuOpen(false);
  }, [location.pathname]);

  // Click outside to close dropdowns
  useEffect(() => {
    if (!isUserMenuOpen && !isToolsMenuOpen) return;
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(event.target)) {
        setIsToolsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isUserMenuOpen, isToolsMenuOpen]);

  // Global Ctrl+K / Cmd+K & Escape listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    const openCommand = () => setIsCommandPaletteOpen(true);
    const openVisual = () => setIsVisualSearchOpen(true);
    window.addEventListener("tientech:open_command_palette", openCommand);
    window.addEventListener("tientech:open_visual_search", openVisual);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("tientech:open_command_palette", openCommand);
      window.removeEventListener("tientech:open_visual_search", openVisual);
    };
  }, []);

  // Logout Handler
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutUserApi();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      localStorage.removeItem("accessToken");
      dispatch(removeUser());
      dispatch(clearCart());
      navigate("/login");
      showSuccessToast(t("header.logoutSuccess"));
      setIsLoggingOut(false);
    }
  };

  const navLinks = [
    { name: t("nav.home"), path: "/", icon: <FiCompass className="size-3.5" /> },
    { name: t("nav.products"), path: "/product-list", icon: <FiPackage className="size-3.5" /> },
    { name: t("nav.flashSale"), path: "/flash-sale", icon: <Zap className="size-3.5 text-rose-500" /> },
    { name: t("nav.compare"), path: "/compare", icon: <FiSliders className="size-3.5" /> },
  ];

  const utilityLinks = [
    { name: t("nav.pcBuilder"), path: "/pc-builder", icon: <Cpu className="size-4 text-blue-500" /> },
    { name: t("nav.tradeIn"), path: "/trade-in", icon: <ArrowLeftRight className="size-4 text-emerald-500" /> },
    { name: t("nav.fortuneProducts"), path: "/fortune-products", icon: <Compass className="size-4 text-violet-500" /> },
    { name: t("nav.warranty"), path: "/warranty-lookup", icon: <ShieldCheck className="size-4 text-indigo-500" /> },
    { name: t("nav.loyalty"), path: "/loyalty", icon: <Award className="size-4 text-amber-500" /> },
    { name: t("nav.techHub"), path: "/tech-hub", icon: <BookOpen className="size-4 text-cyan-500" /> },
    { name: t("nav.myHub"), path: "/my-hub", icon: <UserCheck className="size-4 text-teal-500" /> },
    { name: t("nav.supportTickets"), path: "/support-tickets", icon: <Ticket className="size-4 text-rose-500" /> },
    { name: t("nav.trackOrder"), path: "/track-order", icon: <Truck className="size-4 text-slate-500" /> },
    { name: t("nav.support"), path: "/support", icon: <FiHelpCircle className="size-4 text-slate-500" /> },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-[100] w-full max-w-full h-14 flex items-center transition-colors duration-200 ${
          isScrolled
            ? "bg-[#fbfbfa]/95 dark:bg-[#090d16]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1e2638] shadow-xs"
            : "bg-[#fbfbfa] dark:bg-[#090d16] border-b border-slate-200/70 dark:border-[#1e2638]/70"
        }`}
      >
        <div className="tt-shell px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
          {/* Logo */}
          <Link
            to="/"
            className="min-w-0 shrink transition-opacity duration-200 hover:opacity-90"
          >
            <Logo size="sm" />
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 dark:bg-[#0f1523] p-1 rounded-xl border border-slate-200/80 dark:border-[#1e2638] shrink-0">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors duration-150 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    isActive
                      ? "text-blue-600 dark:text-blue-400 bg-white dark:bg-[#131926] shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <span className="shrink-0 relative z-10 flex items-center">{link.icon}</span>
                  <span className="whitespace-nowrap relative z-10">{link.name}</span>
                </Link>
              );
            })}

            {/* Explore / Utilities Dropdown */}
            <div className="relative" ref={toolsMenuRef}>
              <button
                type="button"
                onClick={() => setIsToolsMenuOpen((v) => !v)}
                aria-expanded={isToolsMenuOpen}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors duration-150 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  isToolsMenuOpen
                    ? "text-blue-600 dark:text-blue-400 bg-white dark:bg-[#131926] shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Sparkles className="size-3.5 shrink-0" />
                <span>{t("nav.tools")}</span>
                <FiChevronDown className={`size-3 transition-transform ${isToolsMenuOpen ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {isToolsMenuOpen && (
                  <Motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] shadow-xl p-2 z-[120]"
                  >
                    {utilityLinks.map((u) => (
                      <Link
                        key={u.path}
                        to={u.path}
                        onClick={() => setIsToolsMenuOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                      >
                        <span className="shrink-0">{u.icon}</span>
                        <span className="truncate">{u.name}</span>
                      </Link>
                    ))}
                  </Motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Search Trigger Bar (Desktop) */}
          <div className="hidden lg:block flex-1 max-w-md relative">
            <div
              onClick={() => setIsOmniSearchOpen(true)}
              className="relative group cursor-pointer"
            >
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <FiSearch className="size-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
              </div>

              <input
                type="text"
                readOnly
                placeholder={t("header.searchPlaceholder")}
                className="w-full h-9 bg-slate-100/70 dark:bg-[#0f1523] border border-slate-200/80 dark:border-[#1e2638] rounded-lg pl-9 pr-24 text-xs font-medium cursor-pointer group-hover:border-blue-500/50 group-hover:bg-white dark:group-hover:bg-[#131926] outline-none transition-all duration-200 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />

              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                <Tooltip content={t("commandPalette.title")} side="bottom">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsCommandPaletteOpen(true);
                    }}
                    aria-label={t("commandPalette.title")}
                    className="px-1.5 py-0.5 bg-white dark:bg-[#131926] text-slate-600 dark:text-slate-300 text-[10px] font-semibold rounded-md border border-slate-200 dark:border-[#1e2638] hidden sm:inline-flex shadow-2xs hover:border-primary/50 hover:text-primary dark:hover:text-primary-light transition-colors cursor-pointer"
                  >
                    Ctrl K
                  </button>
                </Tooltip>
                <Tooltip content={t("header.visualSearchAria")} side="bottom">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsVisualSearchOpen(true);
                    }}
                    className="p-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-xl shadow-2xs transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                    aria-label={t("header.visualSearchAria")}
                  >
                    <FiCamera className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>

          {/* Action Buttons Header */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Quick Search Button for Mobile & Tablet */}
            <Tooltip content={t("header.quickSearchAria")} side="bottom">
              <button
                type="button"
                onClick={() => setIsOmniSearchOpen(true)}
                className="lg:hidden size-9 min-h-[36px] min-w-[36px] rounded-md bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center justify-center cursor-pointer shrink-0"
                aria-label={t("header.quickSearchAria")}
              >
                <FiSearch className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </Tooltip>

            {/* Language Switcher */}
            <LanguageSwitcher compact className="hidden sm:inline-flex" />

            {/* Theme Toggle (Desktop/Tablet) */}
            <Tooltip content={theme === "light" ? t("theme.dark") : t("theme.light")} side="bottom">
              <button
                type="button"
                onClick={toggleTheme}
                className="hidden sm:flex size-9 min-h-[36px] min-w-[36px] rounded-md bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors items-center justify-center cursor-pointer shrink-0"
                aria-label={t("theme.toggle")}
              >
                {theme === "light" ? (
                  <FiMoon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <FiSun className="size-4 text-amber-400" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </Tooltip>

            {/* Notification Bell */}
            <NotificationBell />

            {/* Wishlist Icon Button (Desktop/Tablet) */}
            <Tooltip content={t("nav.wishlist")} side="bottom">
              <Link
                to="/wishlist"
                className="hidden sm:flex size-9 min-h-[36px] min-w-[36px] rounded-md bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-600 dark:text-slate-300 hover:text-rose-500 dark:hover:text-rose-400 transition-colors items-center justify-center group shrink-0"
                aria-label={t("nav.wishlist")}
              >
                <FiHeart className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </Tooltip>

            {/* Cart Icon Button - Opens CartDrawer */}
            <Tooltip content={t("nav.cart")} side="bottom">
              <button
                type="button"
                onClick={() => dispatch(openCartDrawer())}
                className="relative size-9 min-h-[36px] min-w-[36px] rounded-md bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center justify-center group shrink-0 cursor-pointer"
                aria-label={`${t("nav.cart")} (${cartItemCount})`}
              >
                <FiShoppingCart className="size-4" strokeWidth={1.75} aria-hidden="true" />
                {cartItemCount > 0 && (
                  <Motion.span
                    key={cartItemCount}
                    initial={{ scale: 0.65 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 520, damping: 18 }}
                    className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-lime-500 text-slate-950 text-[10px] font-black ring-2 ring-[#fbfbfa] dark:ring-[#090d16] shadow-xs tabular-nums"
                  >
                    {cartItemCount > 99 ? "99+" : cartItemCount}
                  </Motion.span>
                )}
              </button>
            </Tooltip>

            {/* Admin Portal Shortcut (Staff/Admin only) */}
            {user && isStaffRole(user.role) && (
              <Tooltip content={t("header.adminDashboard")} side="bottom">
                <Link
                  to="/admin/dashboard"
                  aria-label={t("header.adminDashboard")}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 min-h-[36px] px-2.5 rounded-md bg-blue-50 dark:bg-blue-900/20 border border-blue-200/70 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-colors text-xs font-bold whitespace-nowrap shrink-0"
                >
                  <LayoutDashboard className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="hidden md:inline">{t("header.adminShortcut")}</span>
                </Link>
              </Tooltip>
            )}

            {/* User Profile Menu */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-label={t("header.accountMenuAria")}
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="true"
                  className="h-9 flex items-center gap-1.5 px-1.5 rounded-md bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] hover:border-blue-500/40 transition-colors cursor-pointer shrink-0"
                >
                  <div className="relative size-6 rounded-sm overflow-hidden">
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <FiChevronDown
                    className={`size-3.5 text-slate-400 transition-transform duration-200 ${
                      isUserMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isUserMenuOpen && (
                    <Motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 10 }}
                      className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-3 w-auto sm:w-64 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 p-3 z-[120]"
                    >
                      <div className="p-3 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800/60 dark:to-slate-800/30 rounded-2xl mb-2 border border-blue-100/50 dark:border-slate-700/40">
                        <p className="text-[13px] font-black text-slate-900 dark:text-white truncate">
                          {user.username || user.email}
                        </p>
                        <span className="inline-block mt-1 px-2.5 py-0.5 bg-blue-600 text-white text-[9px] font-black uppercase rounded-lg tracking-widest shadow-xs">
                          {user.role}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {isStaffRole(user.role) && (
                          <Link
                            to="/admin/dashboard"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                          >
                            <FiBox className="size-4 text-blue-500 shrink-0" /> {t("header.adminDashboard")}
                          </Link>
                        )}

                        <Link
                          to="/my-hub"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <ShieldCheck className="size-4 text-indigo-500 shrink-0" /> {t("nav.myHub")}
                        </Link>

                        <Link
                          to="/loyalty"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <Award className="size-4 text-amber-500 shrink-0" /> {t("nav.loyalty")}
                        </Link>

                        <Link
                          to="/track-order"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <Truck className="size-4 text-slate-400 shrink-0" /> {t("nav.trackOrder")}
                        </Link>

                        <Link
                          to="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <FiUser className="size-4 text-slate-400 shrink-0" /> {t("header.profile")}
                        </Link>

                        <Link
                          to="/orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <FiShoppingBag className="size-4 text-slate-400 shrink-0" /> {t("header.myOrders")}
                        </Link>

                        <Link
                          to="/warranty-lookup"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <ShieldCheck className="size-4 text-slate-400 shrink-0" /> {t("nav.warranty")}
                        </Link>

                        <Link
                          to="/trade-in"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <ArrowLeftRight className="size-4 text-slate-400 shrink-0" /> {t("nav.tradeIn")}
                        </Link>

                        <Link
                          to="/my-invoices"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <Receipt className="size-4 text-slate-400 shrink-0" /> {t("nav.myInvoices", { defaultValue: "Hóa đơn VAT" })}
                        </Link>

                        <Link
                          to="/support-tickets"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <FiHelpCircle className="size-4 text-slate-400 shrink-0" /> {t("header.supportFeedback")}
                        </Link>

                        <div className="my-2 border-t border-slate-100 dark:border-slate-800" />

                        <button
                          onClick={handleLogout}
                          disabled={isLoggingOut}
                          className="flex w-full items-center gap-3 px-3.5 py-2.5 text-xs font-black text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all cursor-pointer disabled:opacity-60"
                        >
                          {isLoggingOut ? (
                            <>
                              <UnifiedSpinner size="xs" variant="danger" />
                              <span>{t("header.loggingOut")}</span>
                            </>
                          ) : (
                            <>
                              <FiLogOut className="size-4 shrink-0" />
                              <span>{t("header.logout")}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </Motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 h-9 min-h-[36px] px-2.5 sm:px-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-[11px] font-bold uppercase tracking-wide shadow-md shadow-blue-500/20 transition-all active:scale-95 whitespace-nowrap shrink-0"
              >
                <FiUser className="size-4 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{t("header.login")}</span>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={t("header.mobileNavAria")}
              aria-expanded={isMobileMenuOpen}
              className="lg:hidden size-9 sm:size-10 min-h-[36px] min-w-[36px] rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
              title="Menu"
            >
              {isMobileMenuOpen ? (
                <FiX className="size-5" />
              ) : (
                <FiMenu className="size-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <Motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden absolute top-full inset-x-0 z-[110] max-h-[calc(100dvh-3.5rem)] overflow-y-auto bg-white/98 dark:bg-slate-950/98 backdrop-blur-2xl border-t border-slate-100 dark:border-slate-900 shadow-2xl"
            >
              <div className="container-custom py-4 space-y-4 px-4">
                {/* Mobile OmniSearch Input Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsOmniSearchOpen(true);
                  }}
                  aria-label={t("header.openQuickSearchAria")}
                  className="w-full min-h-[44px] flex items-center justify-between bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-4 text-xs font-bold text-slate-500 dark:text-slate-400 cursor-pointer active:scale-98 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <FiSearch className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>{t("header.searchProductsBrands")}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-black rounded-lg uppercase">
                    AI Search
                  </span>
                </button>

                {/* Quick Tools Row (Theme Toggle, Wishlist, Visual Vision Search) */}
                <div className="grid grid-cols-3 gap-2 p-2 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={theme === "light" ? t("header.switchToDarkAria") : t("header.switchToLightAria")}
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-400 border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                  >
                    {theme === "light" ? <FiMoon size={18} /> : <FiSun size={18} />}
                    <span className="text-[10px] font-bold mt-1 text-slate-600 dark:text-slate-300">
                      {theme === "light" ? t("header.darkTheme") : t("header.lightTheme")}
                    </span>
                  </button>

                  <Link
                    to="/wishlist"
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label={t("header.wishlistAria")}
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white dark:bg-slate-800 text-rose-500 border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                  >
                    <FiHeart size={18} />
                    <span className="text-[10px] font-bold mt-1 text-slate-600 dark:text-slate-300">{t("header.wishlist")}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsVisualSearchOpen(true);
                    }}
                    aria-label={t("header.visualSearchMobileAria")}
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                  >
                    <FiCamera size={18} />
                    <span className="text-[10px] font-bold mt-1 text-slate-600 dark:text-slate-300">{t("header.visualSearchLabel")}</span>
                  </button>
                </div>

                {/* Mobile Language Switcher */}
                <div className="sm:hidden flex items-center justify-between px-3 py-2 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t("language.label", { defaultValue: "Ngôn ngữ" })}
                  </span>
                  <LanguageSwitcher compact />
                </div>

                {/* Mobile Nav Links */}
                <div className="grid grid-cols-1 gap-1.5 pt-1">
                  {navLinks.map((link) => {
                    const isActive = location.pathname === link.path;
                    return (
                      <Link
                        key={link.path}
                        to={link.path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex items-center gap-3 min-h-[44px] px-4 py-3 rounded-2xl transition-all font-bold text-xs uppercase tracking-wider ${
                          isActive
                            ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30"
                            : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
                        }`}
                      >
                        <span className="text-base text-blue-600 dark:text-blue-400">{link.icon}</span>
                        {link.name}
                      </Link>
                    );
                  })}
                  <div className="pt-2 pb-1 px-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {t("nav.tools")}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {utilityLinks.map((u) => (
                      <Link
                        key={u.path}
                        to={u.path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        <span className="shrink-0">{u.icon}</span>
                        <span className="truncate">{u.name}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Modals */}
      <VisualSearchModal
        isOpen={isVisualSearchOpen}
        onClose={() => setIsVisualSearchOpen(false)}
      />
      <OmniSearchModal
        isOpen={isOmniSearchOpen}
        onClose={() => setIsOmniSearchOpen(false)}
        onOpenVisualSearch={() => setIsVisualSearchOpen(true)}
      />
      <StorefrontCommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenCart={() => dispatch(openCartDrawer())}
        onOpenVisualSearch={() => setIsVisualSearchOpen(true)}
      />
    </>
  );
}

export default Header;
