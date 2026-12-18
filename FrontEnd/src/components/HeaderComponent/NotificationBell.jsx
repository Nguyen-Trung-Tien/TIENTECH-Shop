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
        className="relative size-9 min-h-[36px] min-w-[36px] rounded-md bg-slate-100 dark:bg-[#0f1523] border border-slate-200 dark:border-[#1e2638] text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors flex items-center justify-center cursor-pointer shrink-0"
        title={t("notificationsWidget.bellTitle")}
        aria-label={t("notificationsWidget.bellTitle")}
      >
        <Bell className="size-4" strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 z-10 pointer-events-none flex min-w-[16px] h-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[9px] font-bold text-white ring-2 ring-[#fbfbfa] dark:ring-[#090d16] tabular-nums">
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
