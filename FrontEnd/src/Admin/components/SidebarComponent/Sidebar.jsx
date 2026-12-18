import { Home as FiHome, ShoppingCart as FiShoppingCart, Box as FiBox, Users as FiUsers, Layers as FiLayers, LogOut as FiLogOut, BarChart as FiBarChart, DollarSign as FiDollarSign, MessageSquare as FiMessageSquare, MessageCircle as FiMessageCircle, Tag as FiTag, ChevronDown as FiChevronDown, X as FiX, Settings as FiSettings, Mail as FiMail } from "lucide-react";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { logoutUserApi } from "../../../api/userApi";
import { getAdminCounters } from "../../../api/adminApi";
import { removeUser } from "../../../redux/userSlice";
import { clearCart } from "../../../redux/cartSlice";
import { showSuccessToast } from "../../../utils/toastHelper";
import { m as Motion, AnimatePresence } from "framer-motion";

import Logo from "../../../components/ui/Logo";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";

const getMenuSections = (t) => [
  {
    title: t("sidebar.sections.overview"),
    items: [
      { to: "/admin/dashboard", icon: <FiHome className="size-4.5" />, label: t("sidebar.items.dashboard") },
      { to: "/admin/revenue", icon: <FiBarChart className="size-4.5" />, label: t("sidebar.items.revenue") },
    ],
  },
  {
    title: t("sidebar.sections.sales"),
    items: [
      {
        id: "orders",
        label: t("sidebar.items.orders"),
        icon: <FiShoppingCart className="size-4.5" />,
        subItems: [
          { to: "/admin/orders", label: t("sidebar.items.allOrders") },
          {
            to: "/admin/orders?tab=cancel_requested",
            label: t("sidebar.items.cancelRequests"),
            badgeKey: "cancelRequestedCount",
          },
          {
            to: "/admin/orders?tab=return_requested",
            label: t("sidebar.items.returnRequests"),
            badgeKey: "returnRequestedCount",
          },
        ],
      },
      { to: "/admin/payment", icon: <FiDollarSign className="size-4.5" />, label: t("sidebar.items.payment") },
    ],
  },
  {
    title: t("sidebar.sections.catalog"),
    items: [
      {
        to: "/admin/products",
        icon: <FiBox className="size-4.5" />,
        label: t("sidebar.items.products"),
        badgeKey: "lowStockCount",
      },
      { to: "/admin/categories", icon: <FiLayers className="size-4.5" />, label: t("sidebar.items.categories") },
      { to: "/admin/brands", icon: <FiTag className="size-4.5" />, label: t("sidebar.items.brands") },
    ],
  },
  {
    title: t("sidebar.sections.customers"),
    items: [
      { to: "/admin/users", icon: <FiUsers className="size-4.5" />, label: t("sidebar.items.users") },
      { to: "/admin/vouchers", icon: <FiTag className="size-4.5" />, label: t("sidebar.items.vouchers") },
      { to: "/admin/reviews", icon: <FiMessageSquare className="size-4.5" />, label: t("sidebar.items.reviews") },
      { to: "/admin/contacts", icon: <FiMail className="size-4.5" />, label: t("sidebar.items.contacts") },
      { to: "/admin/live-chat", icon: <FiMessageCircle className="size-4.5" />, label: t("sidebar.items.liveChat") },
    ],
  },
  {
    title: t("sidebar.sections.config"),
    items: [
      {
        to: "/admin/settings",
        icon: <FiSettings className="size-4.5" />,
        label: t("sidebar.items.settings"),
      },
    ],
  },
];

const Sidebar = ({ collapsed, mobileOpen, onCloseMobile }) => {
  const { t } = useTranslation("admin");
  const menuSections = useMemo(() => getMenuSections(t), [t]);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);

  const [loggingOut, setLoggingOut] = useState(false);
  const [expandedMenus, setExpandedMenus] = useState(["orders"]);
  const [counters, setCounters] = useState({
    cancelRequestedCount: 0,
    returnRequestedCount: 0,
    lowStockCount: 0,
  });

  const prevPathnameRef = useRef(location.pathname);

  // Tự động đóng mobile drawer CHỈ khi pathname thực sự thay đổi (chuyển trang)
  useEffect(() => {
    if (prevPathnameRef.current !== location.pathname) {
      prevPathnameRef.current = location.pathname;
      if (onCloseMobile) {
        onCloseMobile();
      }
    }
  }, [location.pathname, onCloseMobile]);

  useEffect(() => {
    const fetchCounters = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await getAdminCounters();
        if (res.errCode === 0) {
          setCounters(res.data);
        }
      } catch {
        console.error("Error fetching admin counters");
      }
    };

    if (user && ["admin", "root"].includes(user.role)) {
      fetchCounters();
      const interval = setInterval(fetchCounters, 40000);
      const handleVisibilityChange = () => {
        if (!document.hidden) fetchCounters();
      };
      document.addEventListener("visibilitychange", handleVisibilityChange);
      return () => {
        clearInterval(interval);
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      };
    }
  }, [user]);

  const toggleMenu = (label) => {
    setExpandedMenus((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label],
    );
  };

  const handleLogout = async () => {
    if (loggingOut || !user) return;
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
      showSuccessToast(t("sidebar.logoutSuccess"));
      setLoggingOut(false);
    }
  };

  if (!user) return null;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 md:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed md:sticky top-0 left-0 h-dvh bg-white/95 dark:bg-[#0f1523]/95 backdrop-blur-xl text-slate-600 dark:text-dark-text-secondary transition-all duration-300 ease-in-out z-50 flex flex-col border-r border-slate-200/80 dark:border-dark-border/80 ${
          mobileOpen
            ? "translate-x-0 w-[280px] max-w-[85vw] shadow-2xl"
            : "-translate-x-full md:translate-x-0"
        } ${collapsed ? "md:w-20" : "md:w-64"}`}
      >
        {/* Brand Logo Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100 dark:border-dark-border/60 shrink-0 bg-white/40 dark:bg-dark-surface/40 backdrop-blur-sm">
          <Link
            to="/admin/dashboard"
            className="flex items-center gap-2 w-full min-w-0"
          >
            <Logo showText={mobileOpen || !collapsed} size="sm" />
          </Link>
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t("sidebar.closeAria")}
              className="md:hidden size-10 rounded-xl bg-slate-100 dark:bg-dark-bg text-slate-500 dark:text-dark-text-secondary flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <FiX className="size-5" />
            </button>
          )}
        </div>

        {/* Navigation Menu (Grouped by Category) */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar">
          {menuSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {(mobileOpen || !collapsed) && (
                <div className="px-3 mb-1.5 flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">
                    {section.title}
                  </span>
                </div>
              )}
              {collapsed && !mobileOpen && (
                <div className="w-8 h-[1px] bg-slate-200/60 dark:bg-dark-border/60 mx-auto my-2" />
              )}

              {section.items.map((item) => {
                // Sub-menu logic
                if (item.subItems) {
                  const menuKey = item.id || item.label;
                  const isExpanded = expandedMenus.includes(menuKey);
                  const currentFullPath = location.pathname + location.search;
                  const isSubActive = item.subItems.some((sub) =>
                    sub.to.includes("?")
                      ? currentFullPath === sub.to
                      : location.pathname === sub.to &&
                        !location.search.includes("tab="),
                  );
                  const totalBadges =
                    counters.cancelRequestedCount +
                    counters.returnRequestedCount;

                  return (
                    <div key={menuKey} className="space-y-1 relative group">
                      <button
                        type="button"
                        onClick={() => toggleMenu(menuKey)}
                        aria-label={item.label}
                        aria-expanded={isExpanded}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg transition-all duration-150 cursor-pointer ${
                          isSubActive
                            ? "text-primary dark:text-blue-400 bg-primary/10 dark:bg-primary/20 font-bold border-l-2 border-primary"
                            : "hover:bg-slate-100/80 dark:hover:bg-dark-bg text-slate-700 dark:text-dark-text-secondary"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`text-base flex-shrink-0 transition-colors ${
                              isSubActive
                                ? "text-primary dark:text-blue-400"
                                : "text-slate-400 dark:text-dark-text-secondary group-hover:text-primary"
                            }`}
                          >
                            {item.icon}
                          </span>
                          {(mobileOpen || !collapsed) && (
                            <span className="text-xs font-bold truncate">
                              {item.label}
                            </span>
                          )}
                        </div>

                        {(mobileOpen || !collapsed) && (
                          <div className="flex items-center gap-1.5">
                            {totalBadges > 0 && (
                              <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 bg-rose-600 text-white text-[9px] font-mono font-black rounded shadow-xs">
                                {totalBadges > 99 ? "99+" : totalBadges}
                              </span>
                            )}
                            <FiChevronDown
                              className={`text-slate-400 text-xs transition-transform duration-200 ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </div>
                        )}
                      </button>

                      {/* Tooltip when collapsed */}
                      {collapsed && !mobileOpen && (
                        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1 bg-slate-900 dark:bg-dark-card border border-transparent dark:border-dark-border text-white text-xs font-mono font-bold rounded shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 whitespace-nowrap">
                          {item.label}
                        </div>
                      )}

                      {/* Sub-items dropdown */}
                        <AnimatePresence>
                          {(!collapsed || mobileOpen) && isExpanded && (
                            <Motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden ml-3 pl-3 border-l border-slate-200 dark:border-dark-border space-y-0.5 pt-0.5"
                            >
                              {item.subItems.map((sub) => {
                                const badgeCount = sub.badgeKey
                                  ? counters[sub.badgeKey]
                                  : 0;
                                const isItemActive = sub.to.includes("?")
                                  ? currentFullPath === sub.to
                                  : location.pathname === sub.to &&
                                    !location.search.includes("tab=");
                                return (
                                  <Link
                                    key={sub.to}
                                    to={sub.to}
                                    onClick={onCloseMobile}
                                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-all ${
                                      isItemActive
                                        ? "text-primary dark:text-blue-400 bg-primary/10 dark:bg-primary/20 font-bold"
                                        : "text-slate-500 dark:text-dark-text-secondary hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-dark-bg"
                                    }`}
                                  >
                                    <span className="truncate">
                                      {sub.label}
                                    </span>
                                    {badgeCount > 0 && (
                                      <span className="flex items-center justify-center min-w-[16px] h-[16px] px-1 bg-rose-600 text-white text-[9px] font-mono font-black rounded shadow-xs">
                                        {badgeCount > 99 ? "99+" : badgeCount}
                                      </span>
                                    )}
                                  </Link>
                                );
                              })}
                            </Motion.div>
                          )}
                        </AnimatePresence>
                    </div>
                  );
                }

                // Regular Single Link
                const isActive = location.pathname.startsWith(item.to);
                const itemBadgeCount = item.badgeKey
                  ? counters[item.badgeKey] || 0
                  : 0;

                return (
                  <div key={item.to} className="relative group">
                    <Link
                      to={item.to}
                      onClick={onCloseMobile}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg transition-all duration-150 ${
                        isActive
                          ? "bg-primary text-white font-bold shadow-xs"
                          : "hover:bg-slate-100/80 dark:hover:bg-dark-bg text-slate-700 dark:text-dark-text-secondary"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`text-base flex-shrink-0 ${
                            isActive
                              ? "text-white"
                              : "text-slate-400 dark:text-dark-text-secondary group-hover:text-primary"
                          }`}
                        >
                          {item.icon}
                        </span>
                        {(mobileOpen || !collapsed) && (
                          <span className="text-xs truncate">{item.label}</span>
                        )}
                      </div>
                      {(mobileOpen || !collapsed) && itemBadgeCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none shrink-0 ${
                            isActive
                              ? "bg-white text-primary"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {itemBadgeCount}
                        </span>
                      )}
                    </Link>

                    {/* Tooltip when collapsed */}
                    {collapsed && !mobileOpen && (
                      <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2.5 py-1 bg-slate-900 dark:bg-dark-card border border-transparent dark:border-dark-border text-white text-xs font-mono font-bold rounded shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50 whitespace-nowrap">
                        {item.label}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Info & Quick Logout Footer */}
        <div className="p-3 border-t border-slate-200/80 dark:border-dark-border/80 shrink-0 bg-slate-50/60 dark:bg-dark-bg/40">
          {(mobileOpen || !collapsed) && (
            <div className="flex items-center gap-2.5 p-2.5 mb-2 rounded-xl bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border/80 shadow-2xs">
              <div className="relative shrink-0">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.username}
                    className="size-8 rounded-lg object-cover ring-1 ring-primary/30"
                  />
                ) : (
                  <div className="size-8 rounded-lg bg-primary/10 text-primary font-mono font-black flex items-center justify-center text-xs">
                    {user.username?.charAt(0).toUpperCase() || "A"}
                  </div>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-dark-surface" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user.username || "Admin"}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label={t("sidebar.logoutAria")}
            className={`flex items-center gap-2.5 px-3 py-2 w-full rounded-lg text-rose-600 dark:text-rose-400 bg-rose-50/60 dark:bg-rose-950/20 hover:bg-rose-600 hover:text-white transition-all duration-150 group disabled:opacity-60 cursor-pointer text-xs font-semibold border border-rose-200/60 dark:border-rose-900/40 ${
              collapsed && !mobileOpen ? "justify-center" : ""
            }`}
            title={collapsed ? t("sidebar.logout") : ""}
          >
            {loggingOut ? (
              <UnifiedSpinner size="xs" variant="danger" />
            ) : (
              <FiLogOut className="size-4 flex-shrink-0 group-hover:-translate-x-0.5 transition-transform" />
            )}
            {(mobileOpen || !collapsed) && (
              <span className="truncate">
                {loggingOut ? t("sidebar.processing") : t("sidebar.logout")}
              </span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
