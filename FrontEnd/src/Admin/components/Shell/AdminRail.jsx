import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Sun, Moon, LogOut, Store, User } from "lucide-react";
import { logoutUserApi } from "../../../api/userApi";
import { removeUser } from "../../../redux/userSlice";
import { clearCart } from "../../../redux/cartSlice";
import { showSuccessToast } from "../../../utils/toastHelper";
import UnifiedSpinner from "../../../components/Loading/UnifiedSpinner";
import MediaThumb from "../MediaThumb";

const AdminRail = ({
  domains,
  activeDomainId,
  onSelectDomain,
  counters,
  theme,
  toggleTheme,
}) => {
  const { t } = useTranslation("admin");
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.user.user);

  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutUserApi();
    } catch {
      // swallow logout API errors and clear client session
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      dispatch(removeUser());
      dispatch(clearCart());
      navigate("/admin/login", { replace: true });
      showSuccessToast(t("sidebar.logoutSuccess"));
      setLoggingOut(false);
      setMenuOpen(false);
    }
  };

  return (
    <aside
      aria-label={t("shell.brandSubtitle")}
      className="hidden md:flex flex-col items-center w-14 h-dvh shrink-0 bg-[var(--adm-rail)] border-r border-[var(--adm-border)] py-2.5 z-40 select-none"
    >
      {/* Brand Monogram */}
      <Link
        to="/admin/dashboard"
        title="TienTech Admin"
        className="size-9 rounded-lg bg-[var(--adm-accent-solid)] text-white flex items-center justify-center font-mono font-black text-xs tracking-tighter shadow-xs hover:bg-[var(--adm-accent-hover)] transition-colors mb-4 shrink-0"
      >
        TT
      </Link>

      {/* Primary Domain Icons */}
      <nav className="flex-1 flex flex-col items-center gap-1.5 w-full px-2">
        {domains.map((domain) => {
          const Icon = domain.icon;
          const isActive = domain.id === activeDomainId;
          const badgeTotal = (domain.badgeKeys || []).reduce(
            (sum, key) => sum + (Number(counters?.[key]) || 0),
            0,
          );

          return (
            <div key={domain.id} className="relative group w-full flex justify-center">
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute -left-2 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[var(--adm-accent)]"
                />
              )}
              <button
                type="button"
                onClick={() => onSelectDomain(domain)}
                aria-label={domain.label}
                aria-current={isActive ? "true" : undefined}
                className={`relative size-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[var(--adm-accent-soft)] text-[var(--adm-accent)] border border-[var(--adm-accent-border)]"
                    : "text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] border border-transparent"
                }`}
              >
                <Icon className="size-[18px]" strokeWidth={1.85} />
                {badgeTotal > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 right-1 size-2 rounded-full bg-[var(--adm-rose)] ring-2 ring-[var(--adm-rail)]"
                  />
                )}
              </button>

              {/* Floating Label Tooltip */}
              <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-full top-1/2 -translate-y-1/2 ml-2.5 px-2.5 py-1 rounded-md bg-[var(--adm-surface-3)] text-[var(--adm-text-1)] border border-[var(--adm-border-strong)] text-[11px] font-medium whitespace-nowrap shadow-lg z-50 flex items-center gap-2">
                <span>{domain.label}</span>
                {badgeTotal > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[var(--adm-rose)] text-white text-[9px] adm-mono font-bold leading-none">
                    {badgeTotal > 99 ? "99+" : badgeTotal}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Utilities */}
      <div className="flex flex-col items-center gap-1.5 pt-2 border-t border-[var(--adm-border)] w-full px-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={t("header.toggleThemeAria")}
          title={theme === "dark" ? t("header.switchToLight") : t("header.switchToDark")}
          className="size-9 rounded-lg flex items-center justify-center text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] transition-colors cursor-pointer"
        >
          {theme === "dark" ? (
            <Sun className="size-4 text-[var(--adm-amber)]" />
          ) : (
            <Moon className="size-4" />
          )}
        </button>

        <Link
          to="/"
          aria-label={t("header.storefrontHomeTitle")}
          title={t("header.storefrontHomeTitle")}
          className="size-9 rounded-lg flex items-center justify-center text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] transition-colors"
        >
          <Store className="size-4" />
        </Link>

        {/* Admin Avatar Popover */}
        {user && (
          <div className="relative mt-1" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={user.username || "Admin"}
              aria-expanded={menuOpen}
              className="relative rounded-full ring-2 ring-transparent hover:ring-[var(--adm-accent-border)] transition-all cursor-pointer block"
            >
              <MediaThumb
                src={user.avatar}
                alt={user.username || "Admin"}
                variant="avatar"
                fallbackType="user"
                fallbackText={user.username || "A"}
                className="size-8 bg-[var(--adm-accent-solid)] text-white border-0"
              />
              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-[var(--adm-emerald)] ring-2 ring-[var(--adm-rail)]" />
            </button>

            {menuOpen && (
              <div className="absolute left-full bottom-0 ml-2.5 w-56 rounded-lg bg-[var(--adm-surface-1)] border border-[var(--adm-border-strong)] p-1.5 shadow-2xl z-50">
                <div className="px-2.5 py-2 border-b border-[var(--adm-border)] mb-1">
                  <p className="text-xs font-semibold text-[var(--adm-text-1)] truncate">
                    {user.username || "Admin"}
                  </p>
                  <p className="text-[11px] text-[var(--adm-text-3)] truncate adm-mono">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigate("/profile");
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] transition-colors cursor-pointer"
                >
                  <User className="size-3.5" />
                  <span>{t("header.profile")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--adm-rose)] hover:bg-[var(--adm-rose-soft)] transition-colors cursor-pointer disabled:opacity-60 mt-0.5"
                >
                  {loggingOut ? (
                    <UnifiedSpinner size="xs" variant="danger" />
                  ) : (
                    <LogOut className="size-3.5" />
                  )}
                  <span>{loggingOut ? t("sidebar.processing") : t("sidebar.logout")}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

export default AdminRail;
