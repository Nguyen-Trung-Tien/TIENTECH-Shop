import { Bell as FiBell, Package as FiPackage, Info as FiInfo, Check as FiCheck, ArrowLeft as FiArrowLeft, Clock as FiClock, Trash2 as FiTrash2, Tag as FiTag, Shield as FiShield, ExternalLink as FiExternalLink, Copy as FiCopy } from "lucide-react";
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
import { m as Motion, AnimatePresence } from "framer-motion";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import UnifiedSpinner from "../../components/Loading/UnifiedSpinner";
import { NotificationListSkeleton } from "../../components/Loading";
import { AlertBanner, ConfirmModal, Modal, Button, EmptyState } from "../../components/ui";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import {
  extractVoucherCode,
  formatRelativeTimeVi,
} from "../../utils/notificationHelpers";

const Notifications = () => {
  const { t } = useTranslation("common");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const [copiedCode, setCopiedCode] = useState(null);
  const [filterTab, setFilterTab] = useState("all"); // all, order, promotion, system, unread
  const [showClearModal, setShowClearModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [expandedIds, setExpandedIds] = useState(new Set());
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
        throw new Error(res?.errMessage || "Lỗi khi tải thông báo");
      }
      const items = res.data || [];
      return {
        items,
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
  const loading = notificationsQuery.isLoading;
  const loadingMore = notificationsQuery.isFetchingNextPage;
  const hasMore = Boolean(notificationsQuery.hasNextPage);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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

      handleSocketRefresh = () => {
        triggerDebouncedRefresh();
      };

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
      if (res.errCode === 0) {
        notifySync();
      }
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
        showSuccessToast("Đã xóa thông báo!");
        notifySync();
      }
    } catch (err) {
      console.error(err);
      showErrorToast(err, "Không thể xóa thông báo");
    }
  };

  const handleClearAll = async () => {
    try {
      updateCachedNotifications(() => []);
      setShowClearModal(false);
      const res = await clearAllNotificationsApi();
      if (res?.errCode === 0) {
        showSuccessToast("Đã xóa toàn bộ thông báo!");
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        notifySync();
      }
    } catch (err) {
      console.error(err);
      showErrorToast(err, "Không thể xóa toàn bộ thông báo");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      updateCachedNotifications((items) =>
        items.map((n) => ({ ...n, isRead: true })),
      );
      const res = await markAllReadApi();
      if (res?.errCode === 0) {
        showSuccessToast("Đã đánh dấu tất cả là đã đọc");
        notifySync();
      }
    } catch (err) {
      console.error(err);
      showErrorToast(err, "Không thể đánh dấu đã đọc thông báo");
    }
  };

  const handleNotificationClick = (n) => {
    if (!n.isRead) {
      handleMarkAsRead(n.id);
    }
    setSelectedNotification(n);
  };

  if (!user) return null;

  const getTypeBadge = (type) => {
    switch (type) {
      case "order":
        return {
          icon: <FiPackage className="size-3.5" />,
          label: "Đơn hàng",
          color: "bg-sky-100 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-900/50",
        };
      case "promotion":
        return {
          icon: <FiTag className="size-3.5" />,
          label: "Khuyến mãi",
          color: "bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50",
        };
      case "security":
        return {
          icon: <FiShield className="size-3.5" />,
          label: "Bảo mật",
          color: "bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/50",
        };
      default:
        return {
          icon: <FiInfo className="size-3.5" />,
          label: "Hệ thống",
          color: "bg-indigo-100 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50",
        };
    }
  };

  return (
    <AccountLayout
      title={t("notificationsPage.title")}
      subtitle={t("notificationsPage.subtitle")}
      actions={
        notifications.length > 0 && (
          <>
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <FiCheck className="size-3.5" aria-hidden="true" /> {t("notificationsPage.markAllRead")}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setShowClearModal(true)}>
              <FiTrash2 className="size-3.5" aria-hidden="true" /> {t("notificationsPage.clearAll")}
            </Button>
          </>
        )
      }
    >
      <div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 mb-4 bg-[var(--surface-1)] p-1.5 rounded-lg border border-[var(--border-subtle)] overflow-x-auto scrollbar-hide">
          {[
            { id: "all", label: t("notificationsPage.tabs.all") },
            { id: "unread", label: t("notificationsPage.tabs.unread") },
            { id: "order", label: t("notificationsPage.tabs.order") },
            { id: "promotion", label: t("notificationsPage.tabs.promotion") },
            { id: "system", label: t("notificationsPage.tabs.system") },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id)}
              className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                filterTab === tab.id
                  ? "bg-primary text-white"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notifications Card List */}
        {notificationsQuery.isError && (
          <div className="mb-4">
            <AlertBanner
              variant="error"
              message={notificationsQuery.error?.message || "Không thể tải danh sách thông báo. Vui lòng thử lại."}
              onRetry={() => notificationsQuery.refetch()}
            />
          </div>
        )}
        <div className="bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)] overflow-hidden">
          {loading && notifications.length === 0 ? (
            <NotificationListSkeleton count={5} />
          ) : notifications.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {notifications.map((n, index) => {
                const badge = getTypeBadge(n.type);
                const voucherCode =
                  extractVoucherCode(n.title + " " + n.message) ||
                  n.metadata?.voucherCode;
                return (
                  <Motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.02, 0.15) }}
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`p-3 sm:p-4 flex gap-3 sm:gap-4 cursor-pointer hover:bg-[var(--surface-2)]/60 transition-colors relative group ${
                      !n.isRead ? "bg-primary/5 dark:bg-primary/10" : ""
                    }`}
                  >
                    <div
                      className={`size-10 rounded-lg border flex items-center justify-center shrink-0 text-base ${badge.color}`}
                    >
                      {badge.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-4 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-wider ${badge.color}`}
                          >
                            {badge.label}
                          </span>
                          {!n.isRead && (
                            <span className="relative flex size-2.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full size-2.5 bg-rose-500 shadow-sm shadow-rose-500/50"></span>
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteSingle(e, n.id)}
                          className="size-8 rounded-xl text-slate-300 dark:text-slate-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer"
                          title="Xóa thông báo này"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>

                      <h3
                        className={`text-base font-black text-slate-900 dark:text-white leading-snug mb-2 break-words [overflow-wrap:anywhere] min-w-0 ${
                          !n.isRead ? "" : "opacity-75 font-semibold"
                        }`}
                      >
                        {n.title}
                      </h3>

                      <div className="mb-4 min-w-0">
                        <p
                          className={`text-xs sm:text-sm text-slate-600 dark:text-dark-text-secondary leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-wrap min-w-0 ${
                            !n.isRead ? "font-medium" : ""
                          } ${!expandedIds.has(n.id) && n.message?.length > 220 ? "line-clamp-3" : ""}`}
                        >
                          {n.message}
                        </p>
                        {n.message?.length > 220 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleExpand(n.id);
                            }}
                            className="text-xs font-bold text-primary dark:text-primary-light hover:underline mt-1.5 inline-block cursor-pointer"
                          >
                            {expandedIds.has(n.id) ? "Thu gọn" : "Xem thêm"}
                          </button>
                        )}
                      </div>

                      {/* Interactive Micro-Action Pills */}
                      <div className="flex flex-wrap items-center gap-2.5 mb-3">
                        {voucherCode && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigator.clipboard.writeText(voucherCode);
                              setCopiedCode(voucherCode);
                              showSuccessToast(`Đã sao chép mã: ${voucherCode}`);
                              setTimeout(() => setCopiedCode(null), 2500);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-xs font-black tracking-wide border border-rose-200/60 dark:border-rose-900/40 transition-colors cursor-pointer shadow-xs"
                            title="Nhấn để sao chép mã ưu đãi"
                          >
                            {copiedCode === voucherCode ? (
                              <FiCheck size={12} />
                            ) : (
                              <FiCopy size={12} />
                            )}
                            {copiedCode === voucherCode
                              ? "Đã sao chép"
                              : `Mã ưu đãi: ${voucherCode}`}
                          </button>
                        )}

                        {n.type === "order" && n.link && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!n.isRead) handleMarkAsRead(n.id);
                              navigate(n.link);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-xs font-black tracking-wide border border-sky-200/60 dark:border-sky-900/40 transition-colors cursor-pointer shadow-xs"
                          >
                            <FiPackage size={12} /> Xem đơn hàng & Lộ trình
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100/60 dark:border-dark-border/40">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest">
                          <FiClock className="size-3 text-primary shrink-0" />
                          <span>{formatRelativeTimeVi(n.createdAt)}</span>
                          <span className="mx-1">•</span>
                          {new Date(n.createdAt).toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          <span className="mx-1">•</span>
                          {new Date(n.createdAt).toLocaleDateString("vi-VN")}
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNotificationClick(n);
                            }}
                            className="text-xs font-bold text-slate-500 dark:text-dark-text-secondary hover:text-primary dark:hover:text-primary-light transition-colors cursor-pointer"
                          >
                            Chi tiết
                          </button>
                          {n.link && n.type !== "order" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!n.isRead) handleMarkAsRead(n.id);
                                navigate(n.link);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-primary-light group-hover:underline cursor-pointer"
                            >
                              Xem trang liên quan <FiExternalLink size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </Motion.div>
                );
              })}

              {hasMore && (
                <div className="p-8 text-center bg-slate-50/40 dark:bg-dark-bg/30">
                  <button
                    onClick={() => notificationsQuery.fetchNextPage()}
                    disabled={loading || loadingMore}
                    className="inline-flex items-center gap-3 min-h-[44px] px-10 py-3 bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border rounded-2xl text-xs font-black uppercase tracking-widest text-slate-600 dark:text-dark-text-secondary hover:border-primary hover:text-primary transition-all shadow-sm disabled:opacity-50 active:scale-95 cursor-pointer"
                  >
                    {loadingMore ? (
                      <>
                        <UnifiedSpinner size="xs" variant="primary" />
                        <span>Đang tải thêm...</span>
                      </>
                    ) : (
                      "Xem thêm thông báo"
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={FiBell}
                title={t("notificationsPage.emptyTitle")}
                description={t("notificationsPage.emptyDesc")}
              />
            </div>
          )}
        </div>
      </div>

      {/* Clear All Confirmation Modal */}
      <ConfirmModal
        isOpen={showClearModal}
        onClose={() => setShowClearModal(false)}
        onConfirm={handleClearAll}
        title="Xóa toàn bộ thông báo?"
        message="Hành động này sẽ xóa tất cả thông báo trong hộp thư của bạn. Bạn có chắc chắn muốn xóa?"
        confirmText="Xóa tất cả"
        variant="danger"
        icon={FiTrash2}
        iconClassName="bg-rose-50 dark:bg-rose-950/40 text-rose-500 border-rose-100 dark:border-rose-900/40"
      />

      {/* Notification Detail Modal (Unified UI Modal & Button) */}
      <Modal
        isOpen={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title={selectedNotification?.title}
        subtitle={
          selectedNotification
            ? `${getTypeBadge(selectedNotification.type).label} • ${new Date(selectedNotification.createdAt).toLocaleString("vi-VN")}`
            : undefined
        }
        size="lg"
        footer={
          selectedNotification && (
            <>
              {extractVoucherCode(
                selectedNotification.title + " " + selectedNotification.message
              ) && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={FiCopy}
                  onClick={() => {
                    const code = extractVoucherCode(
                      selectedNotification.title +
                        " " +
                        selectedNotification.message
                    );
                    navigator.clipboard.writeText(code);
                    setCopiedCode(code);
                    showSuccessToast(`Đã sao chép mã ưu đãi: ${code}`);
                    setTimeout(() => setCopiedCode(null), 2500);
                  }}
                >
                  {copiedCode ? "Đã sao chép mã" : "Sao chép mã"}
                </Button>
              )}
              {selectedNotification.link && (
                <Button
                  variant="primary"
                  size="sm"
                  icon={FiExternalLink}
                  onClick={() => {
                    const link = selectedNotification.link;
                    setSelectedNotification(null);
                    navigate(link);
                  }}
                >
                  Đi đến trang liên quan
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedNotification(null)}
              >
                Đóng
              </Button>
            </>
          )
        }
      >
        {selectedNotification && (
          <div className="bg-[var(--surface-2)] p-4 rounded-lg border border-[var(--border-subtle)]">
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-wrap min-w-0 flex-1 select-text">
              {selectedNotification.message}
            </p>
          </div>
        )}
      </Modal>
    </AccountLayout>
  );
};

export default Notifications;
