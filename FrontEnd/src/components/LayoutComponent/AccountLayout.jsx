import React from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { User, KeyRound, MapPin, Package, Award, Heart, Bell, LifeBuoy } from "lucide-react";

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
          : ["info", "password", "address"].includes(normalizedTab)
            ? normalizedTab
            : "info";

  const navItems = [
    {
      key: "info",
      label: t("account.info"),
      to: "/profile?tab=info",
      icon: User,
    },
    {
      key: "password",
      label: t("account.password"),
      to: "/profile?tab=password",
      icon: KeyRound,
    },
    {
      key: "address",
      label: t("account.address"),
      to: "/profile?tab=address",
      icon: MapPin,
    },
    {
      key: "orders",
      label: t("account.orders"),
      to: "/orders",
      icon: Package,
    },
    {
      key: "wishlist",
      label: t("account.wishlist"),
      to: "/wishlist",
      icon: Heart,
    },
    {
      key: "notifications",
      label: t("account.notifications"),
      to: "/notifications",
      icon: Bell,
    },
    {
      key: "tickets",
      label: t("account.tickets"),
      to: "/support-tickets",
      icon: LifeBuoy,
    },
  ];

  const initials = (user?.username || user?.email || "U")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w-full max-w-[1280px] mx-auto px-3 sm:px-6 py-4 sm:py-6 min-w-0">
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight break-words [overflow-wrap:anywhere]">
            {title || t("account.title")}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-muted)] break-words [overflow-wrap:anywhere]">
            {subtitle || t("account.subtitle")}
          </p>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {/* Mobile Horizontal Scrollable Tabs */}
      <nav
        aria-label={t("account.title")}
        className="lg:hidden flex items-center gap-1.5 overflow-x-auto touch-pan-x pb-2.5 mb-3 -mx-1 px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          return (
            <Link
              key={item.key}
              to={item.to}
              className={`shrink-0 h-9 inline-flex items-center gap-1.5 px-3 rounded-md text-xs font-semibold border transition-colors ${
                isActive
                  ? "bg-primary text-white border-primary"
                  : "bg-[var(--surface-1)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col lg:flex-row gap-4 sm:gap-5 items-start min-w-0">
        {/* Desktop Fixed-Width Sidebar (232px) */}
        <aside className="hidden lg:block w-[232px] shrink-0 sticky top-20">
          <div className="bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)] p-3 space-y-3">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)] min-w-0">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user?.username || "Avatar"}
                  className="size-10 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
                />
              ) : (
                <div className="size-10 rounded-full bg-primary/10 text-primary dark:text-primary-light font-bold text-xs flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                  {user?.username || "Member"}
                </p>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {user?.email || ""}
                </p>
                {user?.rank && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    <Award className="size-3 shrink-0" aria-hidden="true" />
                    <span>{user.rank}</span>
                  </span>
                )}
              </div>
            </div>

            <nav aria-label={t("account.title")} className="space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeKey === item.key;
                return (
                  <Link
                    key={item.key}
                    to={item.to}
                    className={`h-9 flex items-center gap-2.5 px-2.5 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary dark:text-primary-light"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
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
