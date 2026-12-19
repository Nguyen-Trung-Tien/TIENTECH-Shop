import { useTranslation } from "react-i18next";
import React from "react";
import { Link } from "react-router-dom";
import { m as Motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Volume2,
  VolumeX,
  Send,
  ArrowRight,
  CheckCheck,
} from "lucide-react";
import NotificationItemRow from "./NotificationItemRow";
import { NOTIFICATION_FILTERS } from "./notificationBellMeta";

const NotificationDropdownPanel = ({
  showDropdown,
  unreadCount,
  soundEnabled,
  onToggleSound,
  userRole,
  onOpenAdminBroadcast,
  notifications,
  loading,
  activeFilter,
  onChangeFilter,
  onMarkAllRead,
  onCloseDropdown,
  copiedCode,
  onSelectNotification,
  onCopyVoucher,
  onNavigateLink,
  onDeleteNotification,
}) => {
  const { t } = useTranslation("common");
  return (
    <AnimatePresence>
      {showDropdown && (
        <Motion.div
          initial={{ opacity: 0, y: 8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 6, scale: 0.97 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="fixed inset-x-3 top-16 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2.5 w-auto sm:w-[416px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] flex flex-col bg-white dark:bg-[#111c33] rounded-2xl shadow-[0_20px_60px_-15px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_64px_-12px_rgba(2,6,23,0.75)] border border-slate-200/80 dark:border-slate-700/60 overflow-hidden z-[120]"
        >
          {/* Header */}
          <div className="px-4 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800/80 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
                  {t("notificationsWidget.bellTitle")}
                </h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-500/25 text-[11px] font-semibold tabular-nums shrink-0">
                    {t("notificationsWidget.unreadCount", { count: unreadCount })}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {["admin", "root"].includes(userRole) && (
                  <button
                    type="button"
                    onClick={onOpenAdminBroadcast}
                    className="h-8 px-2.5 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 hover:bg-blue-600 hover:text-white border border-blue-200/60 dark:border-blue-500/25 text-[11px] font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer"
                    title={t("notificationsWidget.broadcastTooltip")}
                  >
                    <Send className="size-3" />
                    <span>{t("notificationsWidget.broadcastShort")}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`size-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                    soundEnabled
                      ? "bg-slate-50 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50"
                      : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700 text-slate-400 hover:text-slate-600"
                  }`}
                  title={
                    soundEnabled
                      ? t("notificationsWidget.muteSound")
                      : t("notificationsWidget.unmuteSound")
                  }
                  aria-label={
                    soundEnabled
                      ? t("notificationsWidget.muteSound")
                      : t("notificationsWidget.unmuteSound")
                  }
                >
                  {soundEnabled ? (
                    <Volume2 className="size-3.5" />
                  ) : (
                    <VolumeX className="size-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Filter Pills + Mark All Read */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-x-auto scrollbar-hide min-w-0">
                {NOTIFICATION_FILTERS.map((f) => {
                  const active = activeFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChangeFilter(f.id)}
                      className={`px-2.5 h-7 rounded-lg text-[11px] font-semibold transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-white dark:bg-[#172540] text-slate-900 dark:text-white shadow-xs"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
                      }`}
                    >
                      {t(f.labelKey)}
                    </button>
                  );
                })}
              </div>

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                >
                  <CheckCheck className="size-3.5" />
                  <span className="hidden sm:inline">{t("notificationsWidget.readAll")}</span>
                </button>
              )}
            </div>
          </div>

          {/* Notification List */}
          <div className="flex-1 max-h-[390px] overflow-y-auto custom-scrollbar divide-y divide-slate-100 dark:divide-slate-800/70">
            {loading && notifications.length === 0 ? (
              <div aria-busy="true" className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="p-4 flex gap-3 animate-pulse">
                    <div className="size-10 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between gap-4">
                        <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-2.5 w-12 rounded bg-slate-100 dark:bg-slate-800/70" />
                      </div>
                      <div className="h-3.5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-3/5 rounded bg-slate-100 dark:bg-slate-800/70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : notifications.length > 0 ? (
              notifications.map((n) => (
                <NotificationItemRow
                  key={n.id}
                  notification={n}
                  copiedCode={copiedCode}
                  onSelect={onSelectNotification}
                  onCopyVoucher={onCopyVoucher}
                  onNavigateLink={onNavigateLink}
                  onDelete={onDeleteNotification}
                />
              ))
            ) : (
              <div className="px-6 py-12 text-center space-y-2.5">
                <div className="size-12 bg-slate-100 dark:bg-slate-800/80 rounded-2xl flex items-center justify-center text-slate-400 dark:text-slate-500 mx-auto">
                  <Bell className="size-5" />
                </div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t("notificationsWidget.emptyTitle")}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[240px] mx-auto leading-relaxed">
                  {t("notificationsWidget.emptyDesc")}
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/50 shrink-0">
            <Link
              to="/notifications"
              onClick={onCloseDropdown}
              className="flex items-center justify-center gap-1.5 h-9 w-full rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 border border-transparent hover:border-slate-200/80 dark:hover:border-slate-700 transition-all"
            >
              <span>{t("notificationsWidget.viewAll")}</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </Motion.div>
      )}
    </AnimatePresence>
  );
};

export default NotificationDropdownPanel;
