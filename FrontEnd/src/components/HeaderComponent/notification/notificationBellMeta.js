export const NOTIFICATION_FILTERS = [
  { id: "all", labelKey: "notificationsWidget.filters.all" },
  { id: "unread", labelKey: "notificationsWidget.filters.unread" },
  { id: "order", labelKey: "notificationsWidget.filters.order" },
  { id: "promotion", labelKey: "notificationsWidget.filters.promotion" },
];

export const getNotificationTypeMeta = (type) => {
  switch (type) {
    case "order":
      return {
        bg: "bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-900/40",
        iconType: "order",
        badgeKey: "notificationsWidget.badges.order",
      };
    case "promotion":
      return {
        bg: "bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-900/40",
        iconType: "promotion",
        badgeKey: "notificationsWidget.badges.promotion",
      };
    case "security":
      return {
        bg: "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/40",
        iconType: "security",
        badgeKey: "notificationsWidget.badges.security",
      };
    default:
      return {
        bg: "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/40",
        iconType: "system",
        badgeKey: "notificationsWidget.badges.system",
      };
  }
};
