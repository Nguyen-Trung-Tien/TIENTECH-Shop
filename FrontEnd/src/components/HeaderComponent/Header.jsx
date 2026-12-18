import { Search as FiSearch, ShoppingCart as FiShoppingCart, User as FiUser, LogOut as FiLogOut, ChevronDown as FiChevronDown, X as FiX, Menu as FiMenu, Box as FiBox, Package as FiPackage, ShoppingBag as FiShoppingBag, Compass as FiCompass, Sun as FiSun, Moon as FiMoon, Heart as FiHeart, CheckCircle2 as FiCheckCircle, Camera as FiCamera, HelpCircle as FiHelpCircle, PhoneCall as FiPhoneCall, SlidersHorizontal as FiSliders } from "lucide-react";
import React, { useState, useEffect, useMemo, useRef } from "react";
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
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const userMenuRef = useRef(null);
  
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
  }, [location.pathname]);

  // Click outside to close user profile dropdown
  useEffect(() => {
    if (!isUserMenuOpen) return;
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isUserMenuOpen]);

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
      showSuccessToast("Đăng xuất thành công!");
      setIsLoggingOut(false);
    }
  };

  const navLinks = [
    { name: "Trang chủ", path: "/", icon: <FiCompass className="size-3.5" /> },
    { name: "Sản phẩm", path: "/product-list", icon: <FiPackage className="size-3.5" /> },
    { name: "So sánh", path: "/compare", icon: <FiSliders className="size-3.5" /> },
    { name: "Hỗ trợ", path: "/support", icon: <FiHelpCircle className="size-3.5" /> },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-[100] w-full max-w-full overflow-x-clip transition-all duration-200 ${
          isScrolled
            ? "bg-[#fbfbfa]/95 dark:bg-[#090d16]/95 backdrop-blur-md border-b border-slate-200 dark:border-[#1e2638] shadow-xs py-2.5"
            : "bg-[#fbfbfa] dark:bg-[#090d16] border-b border-slate-200/70 dark:border-[#1e2638]/70 py-3"
        }`}
      >
        <div className="tt-shell flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo */}
          <Link
            to="/"
            className="flex-shrink-0 transition-transform duration-200 hover:opacity-90 active:scale-98"
          >
            <Logo size="md" />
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
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {isActive && (
                    <Motion.span
                      layoutId="desktop-nav-active"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#131926] shadow-xs -z-10"
                    />
                  )}
                  <span className="shrink-0 relative z-10 flex items-center">{link.icon}</span>
                  <span className="whitespace-nowrap relative z-10">{link.name}</span>
                </Link>
              );
            })}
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
                placeholder="Tìm sản phẩm, thương hiệu, linh kiện..."
                className="w-full h-10 bg-slate-100/70 dark:bg-[#0f1523] border border-slate-200/80 dark:border-[#1e2638] rounded-2xl pl-10 pr-24 text-xs font-medium cursor-pointer group-hover:border-blue-500/50 group-hover:bg-white dark:group-hover:bg-[#131926] outline-none transition-all duration-200 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-2xs"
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
                <Tooltip content="Tìm kiếm bằng ảnh AI Vision" side="bottom">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsVisualSearchOpen(true);
                    }}
                    className="p-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white rounded-xl shadow-2xs transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                    aria-label="Tìm kiếm bằng ảnh AI Vision"
                  >
                    <FiCamera className="size-3.5" strokeWidth={2} aria-hidden="true" />
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>

          {/* Action Buttons Header */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Quick Search Button for Mobile & Tablet */}
            <Tooltip content="Tìm kiếm nhanh" side="bottom">
              <button
                type="button"
                onClick={() => setIsOmniSearchOpen(true)}
                className="lg:hidden size-10 min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-all flex items-center justify-center cursor-pointer active:scale-95 shadow-xs shrink-0"
                aria-label="Tìm kiếm nhanh AI"
              >
                <FiSearch className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </Tooltip>

            {/* Language Switcher */}
            <LanguageSwitcher compact className="hidden sm:inline-flex" />

            {/* Theme Toggle (Desktop/Tablet) */}
            <Tooltip content={theme === "light" ? t("theme.dark") : t("theme.light")} side="bottom">
              <button
                type="button"
                onClick={toggleTheme}
                className="hidden sm:flex size-10 min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all items-center justify-center cursor-pointer active:scale-95 shadow-xs shrink-0"
                aria-label={t("theme.toggle")}
              >
                {theme === "light" ? (
                  <FiMoon className="size-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <FiSun className="size-5 text-amber-400" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </Tooltip>

            {/* Notification Bell */}
            <NotificationBell />

            {/* Wishlist Icon Button (Desktop/Tablet) */}
            <Tooltip content={t("nav.wishlist")} side="bottom">
              <Link
                to="/wishlist"
                className="hidden sm:flex size-10 min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-600 dark:text-slate-300 hover:text-rose-500 dark:hover:text-rose-400 transition-all items-center justify-center active:scale-95 shadow-xs group shrink-0"
                aria-label={t("nav.wishlist")}
              >
                <FiHeart className="size-5 group-hover:scale-110 transition-transform" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </Tooltip>

            {/* Cart Icon Button - Opens CartDrawer */}
            <Tooltip content={t("nav.cart")} side="bottom">
              <button
                type="button"
                onClick={() => dispatch(openCartDrawer())}
                className="relative size-10 min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-all flex items-center justify-center active:scale-95 shadow-xs group shrink-0 cursor-pointer"
                aria-label={`${t("nav.cart")} (${cartItemCount})`}
              >
                <FiShoppingCart className="size-5 group-hover:scale-110 transition-transform" strokeWidth={1.75} aria-hidden="true" />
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

            {/* User Profile Menu */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-label="Menu tài khoản cá nhân"
                  aria-expanded={isUserMenuOpen}
                  aria-haspopup="true"
                  className="flex items-center gap-1.5 p-1 pr-2 rounded-2xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800/60 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-500/30 transition-all cursor-pointer active:scale-95 shadow-xs shrink-0"
                >
                  <div className="relative size-8 rounded-xl overflow-hidden ring-2 ring-blue-500/20">
                    <img
                      src={avatarUrl}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <FiChevronDown
                    className={`text-slate-400 transition-transform duration-300 text-xs ${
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
                      className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-3 w-auto sm:w-64 max-w-[calc(100vw-1.5rem)] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 p-3 z-[120] overflow-hidden"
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
                        {user.role === "admin" && (
                          <Link
                            to="/admin/dashboard"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                          >
                            <FiBox className="size-4 text-blue-500 shrink-0" /> Dashboard Quản trị
                          </Link>
                        )}

                        <Link
                          to="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <FiUser className="size-4 text-slate-400 shrink-0" /> Thông tin cá nhân
                        </Link>

                        <Link
                          to="/orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <FiShoppingBag className="size-4 text-slate-400 shrink-0" /> Đơn mua của tôi
                        </Link>

                        <Link
                          to="/support-tickets"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl transition-all"
                        >
                          <FiHelpCircle className="size-4 text-slate-400 shrink-0" /> Hỗ trợ & Phản hồi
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
                              <span>ĐANG ĐĂNG XUẤT...</span>
                            </>
                          ) : (
                            <>
                              <FiLogOut className="size-4 shrink-0" />
                              <span>Đăng xuất</span>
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
                className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-[11px] font-bold uppercase tracking-wide shadow-md shadow-blue-500/20 transition-all active:scale-95 whitespace-nowrap shrink-0"
              >
                <FiUser className="size-4 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">ĐĂNG NHẬP</span>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Menu điều hướng chính"
              aria-expanded={isMobileMenuOpen}
              className="lg:hidden size-10 sm:size-11 min-h-[40px] min-w-[40px] rounded-2xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer active:scale-95 shrink-0"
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
              className="lg:hidden bg-white/98 dark:bg-slate-950/98 backdrop-blur-2xl border-t border-slate-100 dark:border-slate-900 overflow-hidden shadow-2xl"
            >
              <div className="container-custom py-4 space-y-4 px-4">
                {/* Mobile OmniSearch Input Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsOmniSearchOpen(true);
                  }}
                  aria-label="Mở tìm kiếm nhanh thông minh"
                  className="w-full min-h-[44px] flex items-center justify-between bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl px-4 text-xs font-bold text-slate-500 dark:text-slate-400 cursor-pointer active:scale-98 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <FiSearch className="size-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Tìm sản phẩm, thương hiệu...</span>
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
                    aria-label={theme === "light" ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng"}
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-400 border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                  >
                    {theme === "light" ? <FiMoon size={18} /> : <FiSun size={18} />}
                    <span className="text-[10px] font-bold mt-1 text-slate-600 dark:text-slate-300">
                      {theme === "light" ? "Giao diện tối" : "Giao diện sáng"}
                    </span>
                  </button>

                  <Link
                    to="/wishlist"
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label="Xem danh sách yêu thích"
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white dark:bg-slate-800 text-rose-500 border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                  >
                    <FiHeart size={18} />
                    <span className="text-[10px] font-bold mt-1 text-slate-600 dark:text-slate-300">Yêu thích</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsVisualSearchOpen(true);
                    }}
                    aria-label="Tìm kiếm bằng ảnh chụp với AI Vision"
                    className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-slate-200/60 dark:border-slate-700/60 active:scale-95 transition-all cursor-pointer"
                  >
                    <FiCamera size={18} />
                    <span className="text-[10px] font-bold mt-1 text-slate-600 dark:text-slate-300">Tìm bằng ảnh</span>
                  </button>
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
