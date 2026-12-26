import {
  Bell as FiBell,
  Package as FiPackage,
  Info as FiInfo,
  Check as FiCheck,
  Clock as FiClock,
  Trash2 as FiTrash2,
  Tag as FiTag,
  Shield as FiShield,
  ExternalLink as FiExternalLink,
  Copy as FiCopy,
  Search,
  Volume2,
  VolumeX,
  Mail,
} from "lucide-react";
import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  getNotificationsApi,
  markAsReadApi,
  markAllReadApi,
  deleteNotificationApi,
  clearAllNotificationsApi,
} from "../../api/notificationApi";
import { initUserSocket } from "../../utils/socket";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { m as Motion } from "framer-motion";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { NotificationListSkeleton } from "../../components/Loading";
import { AlertBanner, ConfirmModal, Modal, Button, EmptyState } from "../../components/ui";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import {
  extractVoucherCode,
  formatRelativeTimeVi,
  groupNotificationsByDate,
} from "../../utils/notificationHelpers";
import {
  isNotificationSoundEnabled,
  toggleNotificationSound,
} from "../../utils/notificationSound";

const Notifications = () => {
  const { t, i18n } = useTranslation("common");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);

  const [copiedCode, setCopiedCode] = useState(null);
  const [filterTab, setFilterTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(() => isNotificationSoundEnabled());
  const [showClearModal, setShowClearModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const fetchDebounceRef = useRef(null);

  const queryKey = useMemo(
    () => ["notifications", user?.id || "guest", filterTab],
    [user?.id, filterTab],
  );

  const notificationsQuery = useInfiniteQuery({
    queryKey,
    enabled: Boolean(user?.id),
    initialPageParam: 1,
    staleTime: 15 * 1000,
    queryFn: async ({ pageParam = 1 }) => {
      const res = await getNotificationsApi(pageParam, 20, filterTab);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || t("notificationsPage.loadError"));
      }
      const items = res.data || [];
      return {
        items,
        unreadCount: Number(res.unreadCount ?? 0),
        page: pageParam,
        hasMore: items.length === 20,
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
  });

  const notifications = useMemo(
    () =>
      notificationsQuery.data?.pages
        ? notificationsQuery.data.pages.flatMap((p) => p.items)
        : [],
    [notificationsQuery.data],
  );

  const unreadCount = useMemo(() => {
    const firstPageCount = notificationsQuery.data?.pages?.[0]?.unreadCount;
    if (Number.isFinite(firstPageCount) && firstPageCount > 0) return firstPageCount;
    return notifications.filter((n) => !n.isRead).length;
  }, [notificationsQuery.data, notifications]);

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notifications;
    return notifications.filter(
      (n) =>
        String(n.title || "").toLowerCase().includes(q) ||
        String(n.message || "").toLowerCase().includes(q) ||
        String(n.metadata?.voucherCode || "").toLowerCase().includes(q),
    );
  }, [notifications, searchQuery]);

  const groupedNotifications = useMemo(
    () => groupNotificationsByDate(filteredNotifications),
    [filteredNotifications],
  );

  const loading = notificationsQuery.isLoading;
  const loadingMore = notificationsQuery.isFetchingNextPage;
  const hasMore = Boolean(notificationsQuery.hasNextPage);

  const notifySync = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent("tientech:notifications_sync", { detail: { source: "page" } }),
    );
  }, []);

  useEffect(() => {
    const triggerDebouncedRefresh = () => {
      if (fetchDebounceRef.current) clearTimeout(fetchDebounceRef.current);
      fetchDebounceRef.current = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
      }, 450);
    };

    const handleSync = (event) => {
      if (event?.detail?.source !== "page") {
        triggerDebouncedRefresh();
      }
    };
    window.addEventListener("tientech:notifications_sync", handleSync);

    let socket = null;
    let handleIncomingNotification = null;
    let handleSocketRefresh = null;

    if (user) {
      socket = initUserSocket(user);

      handleIncomingNotification = (data) => {
        if (data?.title) {
          const matchesFilter =
            filterTab === "all" ||
            filterTab === "unread" ||
            filterTab === (data.type || "system");
          if (matchesFilter) {
            const incomingItem = {
              id:
                data.id ||
                `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              userId: data.userId ?? user.id,
              title: data.title,
              message: data.message || "",
              type: data.type || "system",
              link: data.link || null,
              metadata: data.metadata || null,
              isRead: false,
              createdAt: data.createdAt || new Date().toISOString(),
            };
            queryClient.setQueryData(queryKey, (old) => {
              if (!old?.pages?.length) return old;
              const exists = old.pages.some((p) =>
                p.items.some((item) => data.id && item.id === data.id),
              );
              if (exists) return old;
              return {
                ...old,
                pages: [
                  { ...old.pages[0], items: [incomingItem, ...old.pages[0].items] },
                  ...old.pages.slice(1),
                ],
              };
            });
          }
        }
        triggerDebouncedRefresh();
      };

      handleSocketRefresh = () => triggerDebouncedRefresh();

      socket.on("notification", handleIncomingNotification);
      socket.on("order_status_updated", handleSocketRefresh);
      if (user.role === "admin" || user.role === "root") {
        socket.on("new_order", handleSocketRefresh);
      }
    }

    return () => {
      window.removeEventListener("tientech:notifications_sync", handleSync);
      if (socket) {
        socket.off("notification", handleIncomingNotification);
        socket.off("order_status_updated", handleSocketRefresh);
        if (user?.role === "admin" || user?.role === "root") {
          socket.off("new_order", handleSocketRefresh);
        }
      }
      if (fetchDebounceRef.current) clearTimeout(fetchDebounceRef.current);
    };
  }, [queryClient, queryKey, user, filterTab]);

  const updateCachedNotifications = useCallback(
    (mapper) => {
      queryClient.setQueryData(queryKey, (old) => {
        if (!old?.pages) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({ ...p, items: mapper(p.items) })),
        };
      });
    },
    [queryClient, queryKey],
  );

  const handleMarkAsRead = async (id) => {
    try {
      updateCachedNotifications((items) =>
        items.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      if (String(id).startsWith("temp_")) return;
      const res = await markAsReadApi(id);
      if (res.errCode === 0) notifySync();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSingle = async (e, id) => {
    e.stopPropagation();
    try {
      updateCachedNotifications((items) => items.filter((n) => n.id !== id));
      if (String(id).startsWith("temp_")) return;
      const res = await deleteNotificationApi(id);
      if (res?.errCode === 0) {
        showSuccessToast(t("notificationsPage.deleteSuccess"));
        notifySync();
      }
    } catch (err) {
      showErrorToast(err, t("notificationsPage.deleteError"));
    }
  };

  const handleClearAll = async () => {
    try {
      updateCachedNotifications(() => []);
      setShowClearModal(false);
      const res = await clearAllNotificationsApi();
      if (res?.errCode === 0) {
        showSuccessToast(t("notificationsPage.clearAllSuccess"));
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        notifySync();
      }
    } catch (err) {
      showErrorToast(err, t("notificationsPage.clearAllError"));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      updateCachedNotifications((items) =>
        items.map((n) => ({ ...n, isRead: true })),
      );
      const res = await markAllReadApi();
      if (res?.errCode === 0) {
        showSuccessToast(t("notificationsPage.markAllReadSuccess"));
        notifySync();
      }
    } catch (err) {
      showErrorToast(err, t("notificationsPage.markAllReadError"));
    }
  };

  const handleCopyVoucher = (e, code) => {
    e.stopPropagation();
    if (!code || !navigator?.clipboard?.writeText) return;
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(code);
      showSuccessToast(t("notificationsPage.copiedVoucherToast", { code }));
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2000);
    });
  };

  const handleToggleSound = () => {
    const next = toggleNotificationSound();
    setSoundEnabled(next);
    showSuccessToast(
      next
        ? t("notificationsPage.soundEnabledToast")
        : t("notificationsPage.soundDisabledToast"),
    );
  };

  const handleNotificationClick = (n) => {
    if (!n.isRead) handleMarkAsRead(n.id);
    setSelectedNotification(n);
  };

  if (!user) return null;

  const getTypeBadge = (type) => {
    switch (type) {
      case "order":
        return {
          icon: <FiPackage className="size-3.5" aria-hidden="true" />,
          label: t("notificationsPage.types.order"),
          color: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
        };
      case "promotion":
        return {
          icon: <FiTag className="size-3.5" aria-hidden="true" />,
          label: t("notificationsPage.types.promotion"),
          color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
        };
      case "security":
        return {
          icon: <FiShield className="size-3.5" aria-hidden="true" />,
          label: t("notificationsPage.types.security"),
          color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
        };
      default:
        return {
          icon: <FiInfo className="size-3.5" aria-hidden="true" />,
          label: t("notificationsPage.types.system"),
          color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
        };
    }
  };

  return (
    <AccountLayout
      title={t("notificationsPage.title")}
      subtitle={t("notificationsPage.subtitle")}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            title={
              soundEnabled
                ? t("notificationsPage.soundOn")
                : t("notificationsPage.soundOff")
            }
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="size-3.5 text-emerald-500" aria-hidden="true" />
            ) : (
              <VolumeX className="size-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled
                ? t("notificationsPage.soundOn")
                : t("notificationsPage.soundOff")}
            </span>
          </button>

          <Link
            to="/profile?tab=info"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <Mail className="size-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t("notificationsPage.emailPrefsBtn")}</span>
          </Link>

          {notifications.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
                <FiCheck className="size-3.5" aria-hidden="true" />{" "}
                {t("notificationsPage.markAllRead")}
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowClearModal(true)}
              >
                <FiTrash2 className="size-3.5" aria-hidden="true" />{" "}
                {t("notificationsPage.clearAll")}
              </Button>
            </>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Filter Tabs + Search Input */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface-1)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
            {[
              { id: "all", label: t("notificationsPage.tabs.all") },
              {
                id: "unread",
                label: t("notificationsPage.tabs.unread"),
                count: unreadCount,
              },
              { id: "order", label: t("notificationsPage.tabs.order") },
              { id: "promotion", label: t("notificationsPage.tabs.promotion") },
              { id: "system", label: t("notificationsPage.tabs.system") },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  filterTab === tab.id
                    ? "bg-[var(--accent-primary)] text-white"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      filterTab === tab.id
                        ? "bg-white/20 text-white"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60 shrink-0">
            <Search
              className="size-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("notificationsPage.searchPlaceholder")}
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-base sm:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
        </div>

        {notificationsQuery.isError && (
          <AlertBanner
            variant="error"
            message={
              notificationsQuery.error?.message || t("notificationsPage.loadError")
            }
            onRetry={() => notificationsQuery.refetch()}
          />
        )}

        {/* Grouped Notification List */}
        {loading && notifications.length === 0 ? (
          <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] overflow-hidden">
            <NotificationListSkeleton count={5} />
          </div>
        ) : groupedNotifications.length > 0 ? (
          <div className="space-y-4">
            {groupedNotifications.map((group) => (
              <section key={group.key} className="space-y-2">
                <h2 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
                  {t(`notificationsPage.groups.${group.key}`)}
                </h2>
                <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                  {group.items.map((n, index) => {
                    const badge = getTypeBadge(n.type);
                    const voucherCode =
                      n.metadata?.voucherCode ||
                      extractVoucherCode(`${n.title || ""} ${n.message || ""}`);

                    return (
                      <Motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(index * 0.02, 0.12) }}
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3.5 sm:p-4 flex gap-3 sm:gap-4 cursor-pointer hover:bg-[var(--surface-2)]/50 transition-colors ${
                          !n.isRead ? "bg-[var(--accent-primary-subtle)]/35" : ""
                        }`}
                      >
                        <div
                          className={`size-10 rounded-lg border flex items-center justify-center shrink-0 ${badge.color}`}
                        >
                          {badge.icon}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase ${badge.color}`}
                              >
                                {badge.label}
                              </span>
                              {!n.isRead && (
                                <span
                                  className="size-2 rounded-full bg-rose-500 shrink-0"
                                  aria-label="Unread"
                                />
                              )}
                              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-muted)]">
                                <FiClock className="size-3" aria-hidden="true" />
                                {formatRelativeTimeVi(n.createdAt)}
                              </span>
                            </div>

                            {/* Always accessible on mobile touch screens */}
                            <div className="flex items-center gap-1 shrink-0">
                              {!n.isRead && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMarkAsRead(n.id);
                                  }}
                                  title={t("notificationsPage.markOneReadAria")}
                                  aria-label={t("notificationsPage.markOneReadAria")}
                                  className="size-8 rounded-lg text-[var(--text-muted)] hover:bg-emerald-500/10 hover:text-emerald-600 flex items-center justify-center cursor-pointer"
                                >
                                  <FiCheck className="size-4" aria-hidden="true" />
                                </button>
                              )}
                              {n.link && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!n.isRead) handleMarkAsRead(n.id);
                                    navigate(n.link);
                                  }}
                                  title={t("notificationsPage.openLinkAria")}
                                  aria-label={t("notificationsPage.openLinkAria")}
                                  className="size-8 rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent-primary-subtle)] hover:text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                                >
                                  <FiExternalLink className="size-3.5" aria-hidden="true" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => handleDeleteSingle(e, n.id)}
                                title={t("notificationsPage.deleteOneAria")}
                                aria-label={t("notificationsPage.deleteOneAria")}
                                className="size-8 rounded-lg text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 flex items-center justify-center cursor-pointer"
                              >
                                <FiTrash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <h3
                            className={`text-sm sm:text-base text-[var(--text-primary)] leading-snug break-words ${
                              !n.isRead ? "font-bold" : "font-medium opacity-80"
                            }`}
                          >
                            {n.title}
                          </h3>

                          {n.message && (
                            <p className="text-xs sm:text-sm text-[var(--text-secondary)] line-clamp-2 leading-relaxed break-words">
                              {n.message}
                            </p>
                          )}

                          {voucherCode && (
                            <div className="pt-1">
                              <button
                                type="button"
                                onClick={(e) => handleCopyVoucher(e, voucherCode)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] text-xs font-mono font-bold hover:opacity-85 cursor-pointer"
                              >
                                <FiCopy className="size-3" aria-hidden="true" />
                                <span>
                                  {copiedCode === voucherCode
                                    ? t("notificationsPage.copiedShort")
                                    : voucherCode}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      </Motion.div>
                    );
                  })}
                </div>
              </section>
            ))}

            {hasMore && (
              <div className="flex justify-center pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={loadingMore}
                  onClick={() => notificationsQuery.fetchNextPage()}
                >
                  {loadingMore ? (
                    <UnifiedSpinner size="xs" variant="primary" />
                  ) : (
                    t("notificationsPage.loadMore")
                  )}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-[var(--surface-1)] rounded-xl border border-[var(--border-subtle)] p-8">
            <EmptyState
              icon={FiBell}
              title={t("notificationsPage.emptyTitle")}
              description={t("notificationsPage.emptyDescription")}
            />
          </div>
        )}
      </div>

      {/* Notification Detail Modal */}
      <Modal
        isOpen={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title={selectedNotification?.title || t("notificationsPage.title")}
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedNotification(null)}
            >
              {t("actions.close")}
            </Button>
            {selectedNotification?.link && (
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  const target = selectedNotification.link;
                  setSelectedNotification(null);
                  navigate(target);
                }}
              >
                {t("notificationsPage.viewDetailBtn")}
              </Button>
            )}
          </>
        }
      >
        {selectedNotification && (
          <div className="space-y-3">
            <p className="text-xs font-mono text-[var(--text-muted)]">
              {new Date(selectedNotification.createdAt).toLocaleString(numLocale)}
            </p>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
              {selectedNotification.message}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={showClearModal}
        onClose={() => setShowClearModal(false)}
        onConfirm={handleClearAll}
        title={t("notificationsPage.clearAllTitle")}
        message={t("notificationsPage.clearAllMessage")}
        confirmText={t("notificationsPage.clearAll")}
        variant="danger"
      />
    </AccountLayout>
  );
};

export default Notifications;
