import { useTranslation } from "react-i18next";
import React from "react";
import { Bell } from "lucide-react";
import { useNotificationBell } from "./notification/useNotificationBell";
import NotificationDropdownPanel from "./notification/NotificationDropdownPanel";
import NotificationBroadcastModal from "./notification/NotificationBroadcastModal";
import NotificationDetailModal from "./notification/NotificationDetailModal";

const NotificationBell = () => {
  const { t } = useTranslation("common");
  const {
    user,
    navigate,
    dropdownRef,
    notifications,
    unreadCount,
    showDropdown,
    setShowDropdown,
    loading,
    activeFilter,
    setActiveFilter,
    showAdminModal,
    setShowAdminModal,
    selectedNotification,
    setSelectedNotification,
    broadcastForm,
    setBroadcastForm,
    sendingBroadcast,
    soundEnabled,
    copiedCode,
    handleToggleSound,
    handleNotificationClick,
    handleDeleteNotification,
    handleMarkAllRead,
    handleSendBroadcast,
    handleCopyVoucher,
    handleNavigateNotificationLink,
  } = useNotificationBell();

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setShowDropdown(!showDropdown)}
        className={`relative size-10 sm:size-9 rounded-xl border transition-all flex items-center justify-center cursor-pointer shrink-0 ${
          showDropdown
            ? "bg-blue-50 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/40 text-blue-600 dark:text-blue-400 shadow-xs"
            : "bg-slate-100/90 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 hover:text-blue-600 dark:hover:text-blue-400"
        }`}
        title={t("notificationsWidget.bellTitle")}
        aria-label={t("notificationsWidget.bellTitle")}
        aria-expanded={showDropdown}
      >
        <Bell className="size-4" strokeWidth={1.9} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 z-10 pointer-events-none flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-rose-600 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900 tabular-nums shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <NotificationDropdownPanel
        showDropdown={showDropdown}
        unreadCount={unreadCount}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        userRole={user.role}
        onOpenAdminBroadcast={() => {
          setShowDropdown(false);
          setShowAdminModal(true);
        }}
        notifications={notifications}
        loading={loading}
        activeFilter={activeFilter}
        onChangeFilter={setActiveFilter}
        onMarkAllRead={handleMarkAllRead}
        onCloseDropdown={() => setShowDropdown(false)}
        copiedCode={copiedCode}
        onSelectNotification={handleNotificationClick}
        onCopyVoucher={handleCopyVoucher}
        onNavigateLink={handleNavigateNotificationLink}
        onDeleteNotification={handleDeleteNotification}
      />

      <NotificationBroadcastModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
        broadcastForm={broadcastForm}
        setBroadcastForm={setBroadcastForm}
        sendingBroadcast={sendingBroadcast}
        onSubmit={handleSendBroadcast}
      />

      <NotificationDetailModal
        notification={selectedNotification}
        onClose={() => setSelectedNotification(null)}
        onNavigate={navigate}
      />
    </div>
  );
};

export default NotificationBell;
