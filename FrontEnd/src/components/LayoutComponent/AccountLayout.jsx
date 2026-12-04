import React from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { User, KeyRound, MapPin, Package, Award } from "lucide-react";

const AccountLayout = ({ title, subtitle, children }) => {
  const { t } = useTranslation("common");
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.user.user);

  const rawTab = searchParams.get("tab") || "info";
  const normalizedTab = rawTab === "security" ? "password" : rawTab;

  const activeKey = location.pathname.startsWith("/orders")
    ? "orders"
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
  ];

  const initials = (user?.username || user?.email || "U")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 min-w-0">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-white tracking-tight break-words [overflow-wrap:anywhere]">
          {title || t("account.title")}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-surface-500 dark:text-dark-text-secondary break-words [overflow-wrap:anywhere]">
          {subtitle || t("account.subtitle")}
        </p>
      </div>

      {/* Mobile Horizontal Scrollable Tabs */}
      <nav
        aria-label={t("account.title")}
        className="lg:hidden flex items-center gap-2 overflow-x-auto touch-pan-x pb-3 mb-4 -mx-1 px-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          return (
            <Link
              key={item.key}
              to={item.to}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                isActive
                  ? "bg-primary text-white border-primary"
                  : "bg-white dark:bg-dark-surface text-surface-600 dark:text-dark-text-secondary border-surface-200 dark:border-dark-border hover:text-surface-900 dark:hover:text-white"
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24">
          <div className="bg-white dark:bg-dark-surface rounded-2xl border border-surface-200 dark:border-dark-border p-4 space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-surface-200 dark:border-dark-border min-w-0">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user?.username || "Avatar"}
                  className="size-11 rounded-full object-cover border border-surface-200 dark:border-dark-border shrink-0"
                />
              ) : (
                <div className="size-11 rounded-full bg-primary/10 text-primary dark:text-primary-light font-bold text-sm flex items-center justify-center shrink-0">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-surface-900 dark:text-white truncate">
                  {user?.username || "Member"}
                </p>
                <p className="text-xs text-surface-500 dark:text-dark-text-secondary truncate">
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
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary dark:text-primary-light"
                        : "text-surface-600 dark:text-dark-text-secondary hover:bg-surface-100 dark:hover:bg-dark-bg hover:text-surface-900 dark:hover:text-white"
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
        <section className="lg:col-span-9 min-w-0 w-full">{children}</section>
      </div>
    </div>
  );
};

export default AccountLayout;
