import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { AnimatePresence, m as Motion } from "framer-motion";
import {
  Compass,
  Package,
  Zap,
  SlidersHorizontal,
  Sparkles,
  Award,
  BookOpen,
  UserCheck,
  HelpCircle,
  Cpu,
  ShieldCheck,
  ArrowLeftRight,
  Truck,
  Heart,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { isStaffRole } from "../../utils/rbac";
import Tooltip from "../ui/Tooltip";

const QuickShortcutDock = () => {
  const { t } = useTranslation("common");
  const location = useLocation();
  const user = useSelector((state) => state.user.user);
  const [collapsed, setCollapsed] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef(null);

  useEffect(() => {
    setToolsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!toolsOpen) return;
    const handleClickOutside = (e) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target)) {
        setToolsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setToolsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [toolsOpen]);

  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const primaryNav = [
    { to: "/", label: t("nav.home"), icon: Compass, accent: "text-slate-600 dark:text-slate-300" },
    { to: "/product-list", label: t("nav.products"), icon: Package, accent: "text-slate-600 dark:text-slate-300" },
    { to: "/flash-sale", label: t("nav.flashSale"), icon: Zap, accent: "text-rose-500" },
    { to: "/compare", label: t("nav.compare"), icon: SlidersHorizontal, accent: "text-cyan-600 dark:text-cyan-400" },
  ];

  const utilityLinks = [
    { to: "/fortune-products", label: t("nav.fortuneProducts"), icon: Compass, accent: "text-violet-500" },
    { to: "/loyalty", label: t("nav.loyalty"), icon: Award, accent: "text-amber-500" },
    { to: "/tech-hub", label: t("nav.techHub"), icon: BookOpen, accent: "text-cyan-500" },
    { to: "/my-hub", label: t("nav.myHub"), icon: UserCheck, accent: "text-teal-500" },
    { to: "/support", label: t("nav.support"), icon: HelpCircle, accent: "text-slate-500" },
  ];

  const toolShortcuts = [
    { to: "/pc-builder", label: t("nav.pcBuilder"), icon: Cpu, accent: "text-blue-500" },
    { to: "/warranty-lookup", label: t("nav.warranty"), icon: ShieldCheck, accent: "text-indigo-500" },
    { to: "/trade-in", label: t("nav.tradeIn"), icon: ArrowLeftRight, accent: "text-emerald-500" },
    { to: "/track-order", label: t("nav.trackOrder"), icon: Truck, accent: "text-slate-600 dark:text-slate-300" },
    { to: "/wishlist", label: t("nav.wishlist"), icon: Heart, accent: "text-rose-500" },
  ];

  const openPalette = () => {
    window.dispatchEvent(new CustomEvent("tientech:open_command_palette"));
  };

  return (
    <aside
      aria-label={t("quickDock.ariaLabel")}
      className="hidden lg:flex fixed right-3 top-24 z-[85] flex-col items-center gap-0.5 p-1.5 rounded-2xl bg-white/85 dark:bg-[#0f1523]/85 backdrop-blur-md border border-slate-200/80 dark:border-[#1e2638] shadow-lg"
    >
      <button
        type="button"
        onClick={() => {
          setCollapsed((v) => !v);
          setToolsOpen(false);
        }}
        aria-label={collapsed ? t("quickDock.expand") : t("quickDock.collapse")}
        className="size-7 shrink-0 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        {collapsed ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
      </button>

      {!collapsed && (
        <>
          <Tooltip content={t("commandPalette.title")} side="left">
            <button
              type="button"
              onClick={openPalette}
              aria-label={t("commandPalette.title")}
              className="size-8 shrink-0 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              <Search className="size-4" strokeWidth={1.75} />
            </button>
          </Tooltip>

          {user && isStaffRole(user.role) && (
            <Tooltip content={t("header.adminShortcut")} side="left">
              <Link
                to="/admin/dashboard"
                aria-label={t("header.adminShortcut")}
                className="size-8 shrink-0 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
              >
                <LayoutDashboard className="size-4" strokeWidth={1.75} />
              </Link>
            </Tooltip>
          )}

          <div className="w-5 h-px shrink-0 bg-slate-200 dark:bg-slate-800 my-0.5" />

          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Tooltip key={item.to} content={item.label} side="left">
                <Link
                  to={item.to}
                  aria-label={item.label}
                  className={`size-8 shrink-0 rounded-xl flex items-center justify-center transition-colors ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : `${item.accent} hover:bg-slate-100 dark:hover:bg-slate-800`
                  }`}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                </Link>
              </Tooltip>
            );
          })}

          {/* Utilities Popover Trigger */}
          <div className="relative" ref={toolsRef}>
            <Tooltip content={t("nav.tools")} side="left">
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                aria-label={t("nav.tools")}
                aria-expanded={toolsOpen}
                className={`size-8 shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  toolsOpen
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-violet-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Sparkles className="size-4" strokeWidth={1.75} />
              </button>
            </Tooltip>

            <AnimatePresence>
              {toolsOpen && (
                <Motion.div
                  initial={{ opacity: 0, x: 8, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 8, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-full top-0 mr-2 w-56 rounded-2xl bg-white dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] shadow-xl p-2 z-[120]"
                >
                  <p className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {t("nav.tools")}
                  </p>
                  {utilityLinks.map((u) => {
                    const UIcon = u.icon;
                    return (
                      <Link
                        key={u.to}
                        to={u.to}
                        onClick={() => setToolsOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <UIcon className={`size-4 shrink-0 ${u.accent}`} strokeWidth={1.75} />
                        <span className="truncate">{u.label}</span>
                      </Link>
                    );
                  })}
                </Motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-5 h-px shrink-0 bg-slate-200 dark:bg-slate-800 my-0.5" />

          {toolShortcuts.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Tooltip key={item.to} content={item.label} side="left">
                <Link
                  to={item.to}
                  aria-label={item.label}
                  className={`size-8 shrink-0 rounded-xl flex items-center justify-center transition-colors ${
                    active
                      ? "bg-blue-600 text-white shadow-xs"
                      : `${item.accent} hover:bg-slate-100 dark:hover:bg-slate-800`
                  }`}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                </Link>
              </Tooltip>
            );
          })}
        </>
      )}
    </aside>
  );
};

export default QuickShortcutDock;
