import { useTranslation } from "react-i18next";
import React from "react";
import { Package, Tag, Shield, Info, ExternalLink } from "lucide-react";
import { Modal, Button } from "../../ui";
import { getNotificationTypeMeta } from "./notificationBellMeta";

const TypeIcon = ({ iconType }) => {
  switch (iconType) {
    case "order":
      return <Package className="size-4.5" />;
    case "promotion":
      return <Tag className="size-4.5" />;
    case "security":
      return <Shield className="size-4.5" />;
    default:
      return <Info className="size-4.5" />;
  }
};

const NotificationDetailModal = ({ notification, onClose, onNavigate }) => {
  const { t, i18n } = useTranslation("common");
  if (!notification) return null;
  const meta = getNotificationTypeMeta(notification.type);
  const formattedTime = notification.createdAt
    ? new Date(notification.createdAt).toLocaleString(
        i18n.language === "en" ? "en-US" : "vi-VN",
      )
    : t("notificationsWidget.justNow");
  const isUnread = notification.isRead === false;

  return (
    <Modal
      isOpen={Boolean(notification)}
      onClose={onClose}
      size="lg"
      title={notification.title}
      subtitle={formattedTime}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`size-10 rounded-xl border flex items-center justify-center shrink-0 ${meta.bg}`}
            >
              <TypeIcon iconType={meta.iconType} />
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700">
                  {t(meta.badgeKey)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    isUnread
                      ? "bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400"
                      : "bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      isUnread ? "bg-blue-600 dark:bg-blue-400" : "bg-slate-400"
                    }`}
                  />
                  {isUnread
                    ? i18n.language === "en"
                      ? "Unread"
                      : "Chưa đọc"
                    : i18n.language === "en"
                      ? "Read"
                      : "Đã đọc"}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {formattedTime}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-dark-bg p-4 sm:p-5 rounded-2xl border border-slate-100 dark:border-dark-border max-h-72 overflow-y-auto custom-scrollbar">
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-wrap min-w-0 flex-1 select-text">
            {notification.message}
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {notification.link && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={<ExternalLink className="size-3.5" />}
              onClick={() => {
                const link = notification.link;
                onClose();
                onNavigate(link);
              }}
            >
              {t("notificationsWidget.goToLink")}
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
          >
            {t("notificationsWidget.close")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default NotificationDetailModal;
