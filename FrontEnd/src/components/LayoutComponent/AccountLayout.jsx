import React from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import {
  User,
  KeyRound,
  MapPin,
  Package,
  Award,
  Heart,
  Bell,
  LifeBuoy,
  ReceiptText,
} from "lucide-react";

const AccountLayout = ({ title, subtitle, actions, children }) => {
  const { t } = useTranslation("common");
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.user.user);

  const rawTab = searchParams.get("tab") || "info";
  const normalizedTab = rawTab === "security" ? "password" : rawTab;

  const activeKey = location.pathname.startsWith("/orders")
    ? "orders"
    : location.pathname.startsWith("/wishlist")
      ? "wishlist"
      : location.pathname.startsWith("/notifications")
        ? "notifications"
        : location.pathname.startsWith("/support-tickets")
          ? "tickets"
          : location.pathname.startsWith("/my-invoices")
            ? "invoices"
            : ["info", "password", "address"].includes(normalizedTab)
              ? normalizedTab
              : "info";

  const navItems = [
    { key: "info", label: t("account.info"), to: "/profile?tab=info", icon: User },
    { key: "password", label: t("account.password"), to: "/profile?tab=password", icon: KeyRound },
    { key: "address", label: t("account.address"), to: "/profile?tab=address", icon: MapPin },
    { key: "orders", label: t("account.orders"), to: "/orders", icon: Package },
    { key: "invoices", label: t("account.invoices"), to: "/my-invoices", icon: ReceiptText },
    { key: "wishlist", label: t("account.wishlist"), to: "/wishlist", icon: Heart },
    { key: "notifications", label: t("account.notifications"), to: "/notifications", icon: Bell },
    { key: "tickets", label: t("account.tickets"), to: "/support-tickets", icon: LifeBuoy },
  ];

  const initials = (user?.username || user?.email || "U")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 py-6 sm:py-8 min-w-0">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight break-words [overflow-wrap:anywhere]">
            {title || t("account.title")}
          </h1>
          <p className="text-sm text-[var(--text-muted)] break-words [overflow-wrap:anywhere]">
            {subtitle || t("account.subtitle")}
          </p>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {/* Mobile & Tablet Horizontal Scrollable Pill Tabs */}
      <nav
        aria-label={t("account.title")}
        className="lg:hidden flex items-center gap-2 overflow-x-auto scrollbar-hide touch-pan-x pb-3 mb-4 -mx-1 px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          return (
            <Link
              key={item.key}
              to={item.to}
              className={`shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold border transition-all ${
                isActive
                  ? "bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs"
                  : "bg-[var(--surface-1)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)]"
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-7 items-start min-w-0">
        {/* Desktop Elevated Sticky Sidebar (248px) */}
        <aside className="hidden lg:block w-[248px] shrink-0 sticky top-20">
          <div className="bg-[var(--surface-1)] rounded-2xl border border-[var(--border-subtle)] shadow-xs p-3.5 space-y-4">
            <div className="flex items-center gap-3 pb-3.5 border-b border-[var(--border-subtle)] min-w-0">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user?.username || "Avatar"}
                  className="size-11 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
                />
              ) : (
                <div className="size-11 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {user?.username || "Member"}
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {user?.email || ""}
                </p>
                {user?.rank && (
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    <Award className="size-3 shrink-0" aria-hidden="true" />
                    <span>{user.rank}</span>
                  </span>
                )}
              </div>
            </div>

            <nav aria-label={t("account.title")} className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeKey === item.key;
                return (
                  <Link
                    key={item.key}
                    to={item.to}
                    className={`h-10 flex items-center gap-2.5 px-3 rounded-xl text-[13.5px] font-medium transition-all ${
                      isActive
                        ? "bg-[var(--accent-primary)] text-white font-semibold shadow-xs"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon
                      className={`size-4 shrink-0 ${
                        isActive ? "text-white" : "text-[var(--text-muted)]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <section className="flex-1 min-w-0 w-full">{children}</section>
      </div>
    </div>
  );
};

export default AccountLayout;
