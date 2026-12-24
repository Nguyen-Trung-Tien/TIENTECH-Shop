import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import {
  Zap,
  Cpu,
  ShieldCheck,
  ArrowLeftRight,
  Truck,
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Search,
  Heart,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";
import { isStaffRole } from "../../utils/rbac";
import Tooltip from "../ui/Tooltip";

const QuickShortcutDock = () => {
  const { t } = useTranslation("common");
  const location = useLocation();
  const user = useSelector((state) => state.user.user);
  const [collapsed, setCollapsed] = useState(false);

  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const items = [
    ...(user && isStaffRole(user.role)
      ? [
          {
            to: "/admin/dashboard",
            label: t("header.adminShortcut"),
            icon: LayoutDashboard,
            accent: "text-blue-600 dark:text-blue-400",
          },
        ]
      : []),
    {
      to: "/flash-sale",
      label: t("nav.flashSale"),
      icon: Zap,
      accent: "text-rose-500",
    },
    {
      to: "/pc-builder",
      label: t("nav.pcBuilder"),
      icon: Cpu,
      accent: "text-blue-500",
    },
    {
      to: "/warranty-lookup",
      label: t("nav.warranty"),
      icon: ShieldCheck,
      accent: "text-indigo-500",
    },
    {
      to: "/trade-in",
      label: t("nav.tradeIn"),
      icon: ArrowLeftRight,
      accent: "text-emerald-500",
    },
    {
      to: "/track-order",
      label: t("nav.trackOrder"),
      icon: Truck,
      accent: "text-slate-600 dark:text-slate-300",
    },
    {
      to: "/compare",
      label: t("nav.compare"),
      icon: SlidersHorizontal,
      accent: "text-cyan-600 dark:text-cyan-400",
    },
    {
      to: "/wishlist",
      label: t("nav.wishlist"),
      icon: Heart,
      accent: "text-rose-500",
    },
    {
      to: "/my-hub",
      label: t("nav.myHub"),
      icon: UserCheck,
      accent: "text-teal-600 dark:text-teal-400",
    },
  ];

  const openPalette = () => {
    window.dispatchEvent(new CustomEvent("tientech:open_command_palette"));
  };

  return (
    <aside
      aria-label={t("quickDock.ariaLabel")}
      className="hidden lg:flex fixed right-3 top-24 max-h-[calc(100dvh-14rem)] overflow-y-auto z-[85] flex-col items-center gap-1 p-1.5 rounded-2xl bg-white/85 dark:bg-[#0f1523]/85 backdrop-blur-md border border-slate-200/80 dark:border-[#1e2638] shadow-lg"
    >
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? t("quickDock.expand") : t("quickDock.collapse")}
        className="size-8 shrink-0 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
              className="size-9 shrink-0 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              <Search className="size-4" strokeWidth={1.75} />
            </button>
          </Tooltip>
          <div className="w-5 h-px shrink-0 bg-slate-200 dark:bg-slate-800 my-0.5" />
          {items.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Tooltip key={item.to} content={item.label} side="left">
                <Link
                  to={item.to}
                  aria-label={item.label}
                  className={`size-9 shrink-0 rounded-xl flex items-center justify-center transition-colors ${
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
