import { useTranslation } from "react-i18next";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { MessageSquare, Send, UserCheck, XCircle, RefreshCw, Trash2, Loader2, Bot, Sparkles, ArrowLeft, Paperclip, X } from "lucide-react";
import {
  listLiveChatSessionsApi,
  assignLiveChatSessionApi,
  getLiveChatMessagesApi,
  sendLiveChatMessageApi,
  uploadLiveChatAttachmentApi,
  closeLiveChatSessionApi,
  deleteLiveChatSessionApi,
  bulkDeleteLiveChatSessionsApi,
  LiveChatSessionItem,
  LiveChatMessageItem,
  LiveChatAttachmentItem,
} from "../../../features/live-chat/liveChatApi";
import { queryKeys } from "../../../features/shared/queries/queryKeys";
import { Button, Input } from "../../../components/ui";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import { getSocket } from "../../../utils/socket";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const PAGE_LIMIT = 10;

const STATUS_TABS = [
  { id: "all", labelKey: "liveChatUi.tabAll" },
  { id: "waiting_agent", labelKey: "liveChatUi.tabWaiting" },
  { id: "active_agent", labelKey: "liveChatUi.tabActive" },
  { id: "closed", labelKey: "liveChatUi.tabClosed" },
];

const STATUS_META: Record<string, { label?: string; labelKey?: string; badge: string; avatar: string }> = {
  waiting_agent: {
    labelKey: "liveChatUi.tabWaiting",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    avatar: "bg-amber-500 text-white",
  },
  active_agent: {
    labelKey: "liveChatUi.tabActive",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    avatar: "bg-emerald-600 text-white",
  },
  closed: {
    labelKey: "liveChatUi.tabClosed",
    badge: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
    avatar: "bg-slate-400 text-white",
  },
  ai: {
    label: "AI",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
    avatar: "bg-blue-600 text-white",
  },
};

const formatShortTime = (iso?: string) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

export const LiveChatConsole: React.FC = () => {
  const { t } = useTranslation("admin");
  const { confirm } = useDialog();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string>("");
  const [reply, setReply] = useState("");
  const [assigningId, setAssigningId] = useState<string>("");
  const [closing, setClosing] = useState(false);
  const [deletingId, setDeletingId] = useState<string>("");
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<LiveChatAttachmentItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const {
    data: sessionsRes,
    isLoading: sessionsInitialLoading,
    isFetching: loading,
  } = useQuery({
    queryKey: queryKeys.liveChat.sessions(statusFilter, page),
    placeholderData: keepPreviousData,
    staleTime: 10 * 1000,
    queryFn: async () => {
      const res = (await listLiveChatSessionsApi(statusFilter, page, PAGE_LIMIT)) as unknown as {
        errCode?: number;
        data?: LiveChatSessionItem[];
        pagination?: { totalItems?: number; totalPages?: number; currentPage?: number };
      };
      return res;
    },
  });

  const sessions: LiveChatSessionItem[] =
    sessionsRes?.errCode === 0 && Array.isArray(sessionsRes.data) ? sessionsRes.data : [];
  const totalPages = sessionsRes?.pagination?.totalPages || 1;
  const totalItems = sessionsRes?.pagination?.totalItems ?? sessions.length;

  const {
    data: messagesRes,
    isLoading: messagesInitialLoading,
    isFetching: messagesFetching,
  } = useQuery({
    queryKey: queryKeys.liveChat.messages(selectedId),
    enabled: Boolean(selectedId),
    staleTime: 5 * 1000,
    queryFn: async () => {
      const res = (await getLiveChatMessagesApi(selectedId)) as unknown as {
        errCode?: number;
        data?: { messages?: LiveChatMessageItem[] };
      };
      return res;
    },
  });

  const messages: LiveChatMessageItem[] = useMemo(
    () =>
      messagesRes?.errCode === 0 && Array.isArray(messagesRes.data?.messages)
        ? messagesRes.data.messages
        : [],
    [messagesRes]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages]);

  const loadSessions = useCallback(
    async (targetPage = page, targetStatus = statusFilter) => {
      setSelectedIds([]);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.liveChat.sessions(targetStatus, targetPage),
      });
    },
    [queryClient, page, statusFilter]
  );

  const loadMessages = useCallback(
    async (sessionId: string) => {
      if (!sessionId) return;
      await queryClient.invalidateQueries({
        queryKey: queryKeys.liveChat.messages(sessionId),
      });
    },
    [queryClient]
  );

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onRefresh = () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.liveChat.all });
    };
    socket.on("chat:new_handoff", onRefresh);
    socket.on("chat:session_updated", onRefresh);
    socket.on("chat:session_deleted", onRefresh);
    return () => {
      socket.off("chat:new_handoff", onRefresh);
      socket.off("chat:session_updated", onRefresh);
      socket.off("chat:session_deleted", onRefresh);
    };
  }, [queryClient]);

  useEffect(() => {
    if (!selectedId) return;
    const socket = getSocket();
    if (socket) {
      socket.emit("chat:join", { sessionId: selectedId });
      const onMsg = (msg: LiveChatMessageItem) => {
        if (msg.sessionId === selectedId) {
          queryClient.setQueryData(
            queryKeys.liveChat.messages(selectedId),
            (prev: { errCode?: number; data?: { messages?: LiveChatMessageItem[] } } | undefined) => {
              const prevList = prev?.data?.messages || [];
              return {
                ...(prev || { errCode: 0 }),
                data: { ...(prev?.data || {}), messages: [...prevList, msg] },
              };
            }
          );
        }
      };
      socket.on("chat:message", onMsg);
      return () => {
        socket.off("chat:message", onMsg);
      };
    }
  }, [selectedId, queryClient]);

  const handleAssign = async (sessionId: string) => {
    setAssigningId(sessionId);
    try {
      const res = (await assignLiveChatSessionApi(sessionId)) as unknown as {
        errCode?: number;
        errMessage?: string;
      };
      if (res?.errCode === 0) {
        showSuccessToast(t("liveChatUi.claimedToast"));
        setSelectedId(sessionId);
        await Promise.all([loadSessions(page, statusFilter), loadMessages(sessionId)]);
      } else {
        showErrorToast(res?.errMessage || t("liveChatUi.claimFail"));
      }
    } catch (err) {
      showErrorToast(err, t("liveChatUi.claimErr"));
    } finally {
      setAssigningId("");
    }
  };

  const handleAttachmentChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (pendingAttachments.length >= 3) {
      showErrorToast("Tối đa 3 ảnh mỗi tin nhắn.");
      return;
    }
    setUploadingAttachment(true);
    try {
      const res = (await uploadLiveChatAttachmentApi(file)) as unknown as {
        errCode?: number;
        data?: LiveChatAttachmentItem;
        errMessage?: string;
      };
      if (res?.errCode === 0 && res.data) {
        setPendingAttachments((prev) => [...prev, res.data!]);
      } else {
        showErrorToast(res?.errMessage || "Tải ảnh thất bại.");
      }
    } catch (err) {
      showErrorToast(err, "Tải ảnh thất bại.");
    } finally {
      setUploadingAttachment(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || (!reply.trim() && pendingAttachments.length === 0) || sending) return;
    setSending(true);
    try {
      const res = (await sendLiveChatMessageApi(
        selectedId,
        reply.trim(),
        null,
        pendingAttachments
      )) as unknown as {
        errCode?: number;
        data?: LiveChatMessageItem;
      };
      if (res?.errCode === 0 && res.data) {
        setReply("");
        setPendingAttachments([]);
        if (!getSocket()) {
          queryClient.setQueryData(
            queryKeys.liveChat.messages(selectedId),
            (prev: { errCode?: number; data?: { messages?: LiveChatMessageItem[] } } | undefined) => {
              const prevList = prev?.data?.messages || [];
              return {
                ...(prev || { errCode: 0 }),
                data: { ...(prev?.data || {}), messages: [...prevList, res.data!] },
              };
            }
          );
        }
      }
    } catch (err) {
      showErrorToast(err, t("liveChatUi.sendFail"));
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    if (!selectedId || closing) return;
    setClosing(true);
    try {
      await closeLiveChatSessionApi(selectedId);
      queryClient.setQueryData(
        queryKeys.liveChat.sessions(statusFilter, page),
        (prev: { errCode?: number; data?: LiveChatSessionItem[]; pagination?: unknown } | undefined) =>
          prev?.data
            ? {
                ...prev,
                data: prev.data.map((s) => (s.id === selectedId ? { ...s, status: "closed" } : s)),
              }
            : prev
      );
      showSuccessToast(t("liveChatUi.closedToast"));
      await Promise.all([loadSessions(page, statusFilter), loadMessages(selectedId)]);
    } catch (err) {
      showErrorToast(err, t("liveChatUi.closeFail"));
    } finally {
      setClosing(false);
    }
  };

  const handleDelete = async (sessionId: string) => {
    if (!sessionId || deletingId) return;
    await confirm({
      title: t("liveChatUi.deleteTitle"),
      message: t("liveChatUi.deleteMsg"),
      confirmText: t("liveChatUi.deleteConfirm"),
      variant: "danger",
      onConfirm: async () => {
        setDeletingId(sessionId);
        try {
          const res = (await deleteLiveChatSessionApi(sessionId)) as unknown as {
            errCode?: number;
            errMessage?: string;
          };
          if (res?.errCode === 0) {
            showSuccessToast(t("liveChatUi.deletedToast"));
            if (selectedId === sessionId) {
              setSelectedId("");
            }
            const nextPage = sessions.length === 1 && page > 1 ? page - 1 : page;
            if (nextPage !== page) {
              setPage(nextPage);
            } else {
              loadSessions(page, statusFilter);
            }
          } else {
            showErrorToast(res?.errMessage || t("liveChatUi.deleteFail"));
          }
        } catch (err) {
          showErrorToast(err, t("liveChatUi.deleteErr"));
        } finally {
          setDeletingId("");
        }
      },
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0 || bulkDeleting) return;
    await confirm({
      title: t("liveChatUi.bulkDeleteTitle", { count: selectedIds.length }),
      message: t("liveChatUi.bulkDeleteMsg"),
      confirmText: t("liveChatUi.bulkDeleteConfirm", { count: selectedIds.length }),
      variant: "danger",
      onConfirm: async () => {
        setBulkDeleting(true);
        try {
          const res = (await bulkDeleteLiveChatSessionsApi(selectedIds)) as unknown as {
            errCode?: number;
            errMessage?: string;
          };
          if (res?.errCode === 0) {
            showSuccessToast(res.errMessage || t("liveChatUi.bulkDeletedToast", { count: selectedIds.length }));
            if (selectedIds.includes(selectedId)) {
              setSelectedId("");
            }
            setSelectedIds([]);
            const remaining = sessions.length - selectedIds.length;
            const nextPage = remaining <= 0 && page > 1 ? page - 1 : page;
            if (nextPage !== page) {
              setPage(nextPage);
            } else {
              loadSessions(page, statusFilter);
            }
          } else {
            showErrorToast(res?.errMessage || t("liveChatUi.bulkDeleteFail"));
          }
        } catch (err) {
          showErrorToast(err, t("liveChatUi.bulkDeleteErr"));
        } finally {
          setBulkDeleting(false);
        }
      },
    });
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === sessions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sessions.map((s) => s.id));
    }
  };

  const selectedSession = sessions.find((s) => s.id === selectedId) || null;

  return (
    <div className="space-y-4 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="size-5 text-primary" /> Live CSKH Console
          </h1>
          <p className="text-xs text-slate-500">{t("liveChatUi.subtitle")}</p>
        </div>
        <Button size="sm" variant="secondary" icon={RefreshCw} loading={loading} onClick={() => loadSessions(page)}>
          {t("liveChatUi.refreshCount", { count: totalItems })}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-[var(--adm-accent-solid)] text-white border-[var(--adm-accent-solid)]"
                  : "bg-[var(--adm-surface-1)] text-[var(--adm-text-2)] border-[var(--adm-border)] hover:border-[var(--adm-accent-border)] hover:text-[var(--adm-text-1)]"
              }`}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>
        {sessions.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-primary px-2 py-1 rounded-lg cursor-pointer"
            >
              {selectedIds.length === sessions.length ? t("liveChatUi.deselectAll") : t("liveChatUi.selectAll")}
            </button>
            {selectedIds.length > 0 && (
              <Button
                size="xs"
                variant="danger"
                icon={Trash2}
                loading={bulkDeleting}
                onClick={handleBulkDelete}
              >
                {t("liveChatUi.deleteSelected", { count: selectedIds.length })}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100dvh-15rem)] min-h-[420px] max-h-[680px] min-w-0">
        <div
          className={`relative bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border p-3 flex-col justify-between gap-3 overflow-hidden shadow-sm ${
            selectedId ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Top Shimmer Progress Bar while refreshing sessions */}
          {loading && !sessionsInitialLoading && (
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 right-0 h-0.5 overflow-hidden bg-primary/15 z-10"
            >
              <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-primary to-transparent animate-[shimmer_1.2s_infinite]" />
            </div>
          )}

          <div
            className={`space-y-2 overflow-y-auto flex-1 pr-1 transition-opacity duration-200 ${
              loading && sessions.length > 0 ? "opacity-65" : "opacity-100"
            }`}
          >
            {sessionsInitialLoading || (loading && sessions.length === 0) ? (
              <div
                aria-busy="true"
                aria-label="Loading chat sessions"
                className="space-y-2.5 py-1"
              >
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-slate-100 dark:border-dark-border space-y-2.5 animate-pulse"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="size-3.5 rounded bg-slate-200 dark:bg-slate-700 shrink-0" />
                      <div className="size-8 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="h-3 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
                        <div className="h-2.5 w-4/5 rounded bg-slate-100 dark:bg-slate-800" />
                      </div>
                      <div className="h-5 w-14 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
                    </div>
                  </div>
                ))}
              </div>
            ) : sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center text-slate-400">
                <MessageSquare className="size-8 mb-2 opacity-30" />
                <p className="text-xs font-medium">{t("liveChatUi.emptySessions")}</p>
              </div>
            ) : (
            <AnimatePresence initial={false}>
              {sessions.map((s) => {
                const meta = STATUS_META[s.status] || STATUS_META.closed;
                const initial = (s.customerName || "K").trim().charAt(0).toUpperCase();
                return (
                <Motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setSelectedId(s.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    selectedId === s.id
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-slate-100 dark:border-dark-border hover:bg-slate-50 dark:hover:bg-dark-bg"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.id)}
                        onChange={() => toggleSelectId(s.id)}
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        aria-label={t("liveChatUi.selectSessionAria", { name: s.customerName || t("liveChatUi.customerFallback") })}
                        className="size-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer shrink-0"
                      />
                      <div className={`size-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${meta.avatar}`}>
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate min-w-0">
                            {s.customerName || t("liveChatUi.customerFallback")}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatShortTime(s.lastMessageAt)}
                          </span>
                        </div>
                        {s.aiContextSummary && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {s.aiContextSummary}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badge}`}>
                        {meta.labelKey ? t(meta.labelKey) : meta.label}
                      </span>
                      <Motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        title={t("liveChatUi.deleteChatTitle")}
                        disabled={deletingId === s.id}
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          handleDelete(s.id);
                        }}
                        className="size-10 sm:size-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center shrink-0"
                      >
                        {deletingId === s.id ? (
                          <Loader2 className="size-4 sm:size-3.5 animate-spin text-rose-500" />
                        ) : (
                          <Trash2 className="size-4 sm:size-3.5" />
                        )}
                      </Motion.button>
                    </div>
                  </div>
                  {s.status === "waiting_agent" && (
                    <Button
                      size="xs"
                      variant="primary"
                      icon={UserCheck}
                      loading={assigningId === s.id}
                      className="mt-2.5 w-full justify-center"
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        handleAssign(s.id);
                      }}
                    >
                      {t("liveChatUi.claimNow")}
                    </Button>
                  )}
                </Motion.div>
                );
              })}
            </AnimatePresence>
            )}
          </div>
          <AppPagination
            page={page}
            totalPages={totalPages}
            onPageChange={(next: number) => setPage(next)}
            loading={loading}
            className="flex items-center justify-center gap-1 pt-2 border-t border-slate-100 dark:border-dark-border shrink-0"
          />
        </div>

        <div
          className={`lg:col-span-2 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border flex-col overflow-hidden shadow-sm ${
            selectedId ? "flex" : "hidden lg:flex"
          }`}
        >
          {selectedId ? (
            <>
              <div className="p-3 sm:p-3.5 border-b border-slate-100 dark:border-dark-border flex items-center justify-between gap-2 sm:gap-3 bg-slate-50/60 dark:bg-dark-bg/40 shrink-0">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setSelectedId("")}
                    aria-label={t("liveChatUi.backToListAria")}
                    className="lg:hidden size-10 rounded-xl bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer active:scale-95"
                  >
                    <ArrowLeft className="size-4.5" />
                  </button>
                  <div className={`size-9 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${(STATUS_META[selectedSession?.status || "closed"] || STATUS_META.closed).avatar}`}>
                    {(selectedSession?.customerName || "K").trim().charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {selectedSession?.customerName || t("liveChatUi.customerFallback")}
                      </span>
                      {selectedSession && (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${(STATUS_META[selectedSession.status] || STATUS_META.closed).badge}`}>
                          {(STATUS_META[selectedSession.status] || STATUS_META.closed).labelKey ? t((STATUS_META[selectedSession.status] || STATUS_META.closed).labelKey || "") : (STATUS_META[selectedSession.status] || STATUS_META.closed).label}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">
                      {t("liveChatUi.sessionPrefix", { id: selectedId.slice(0, 8) })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {selectedSession?.status !== "closed" && (
                    <Button
                      size="xs"
                      variant="warning"
                      icon={XCircle}
                      loading={closing}
                      onClick={handleClose}
                    >
                      {t("liveChatUi.closeSession")}
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="danger"
                    icon={Trash2}
                    loading={deletingId === selectedId}
                    onClick={() => handleDelete(selectedId)}
                  >
                    {t("liveChatUi.deleteBtn")}
                  </Button>
                </div>
              </div>
              {selectedSession?.aiContextSummary && (
                <div className="px-4 py-2 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-100 dark:border-indigo-900/40 flex items-start gap-2 shrink-0">
                  <Sparkles className="size-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-indigo-800 dark:text-indigo-200 break-words [overflow-wrap:anywhere] line-clamp-2">
                    <span className="font-bold">{t("liveChatUi.aiSummaryLabel")}</span> {selectedSession.aiContextSummary}
                  </p>
                </div>
              )}
              <div className="relative flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50/40 dark:bg-dark-bg/20">
                {/* Subtle Sync Bar when refreshing messages */}
                {messagesFetching && !messagesInitialLoading && (
                  <div
                    aria-hidden="true"
                    className="sticky top-0 left-0 right-0 -mx-4 -mt-4 mb-2 h-0.5 overflow-hidden bg-primary/15 z-10"
                  >
                    <div className="h-full w-1/2 bg-gradient-to-r from-transparent via-primary to-transparent animate-[shimmer_1.2s_infinite]" />
                  </div>
                )}

                {messagesInitialLoading || (messagesFetching && messages.length === 0) ? (
                  <div
                    aria-busy="true"
                    aria-label={t("liveChatUi.loadingMessagesAria")}
                    className="space-y-4 py-2"
                  >
                    {[
                      { align: "items-start", w: "w-3/5", h: "h-12" },
                      { align: "items-end", w: "w-1/2", h: "h-10" },
                      { align: "items-start", w: "w-2/3", h: "h-16" },
                      { align: "items-end", w: "w-2/5", h: "h-10" },
                      { align: "items-start", w: "w-1/2", h: "h-12" },
                    ].map((row, idx) => (
                      <div key={idx} className={`flex flex-col ${row.align} animate-pulse gap-1.5`}>
                        <div className="h-2.5 w-20 rounded bg-slate-200 dark:bg-slate-700" />
                        <div
                          className={`${row.w} ${row.h} rounded-2xl ${
                            row.align === "items-end"
                              ? "bg-primary/20 rounded-br-sm"
                              : "bg-slate-200/80 dark:bg-slate-800 rounded-bl-sm"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                messages.map((m) => (
                  <Motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    className={`flex flex-col ${
                      m.senderRole === "agent"
                        ? "items-end"
                        : m.senderRole === "system"
                          ? "items-center"
                          : "items-start"
                    }`}
                  >
                    {m.senderRole === "system" ? (
                      <div className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 text-[11px] font-medium border border-amber-200/60 dark:border-amber-900/40 text-center max-w-[90%] break-words [overflow-wrap:anywhere]">
                        {m.content}
                      </div>
                    ) : (
                      <div className={`max-w-[78%] space-y-1 min-w-0`}>
                        <div className={`flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 px-1 ${m.senderRole === "agent" ? "justify-end" : "justify-start"}`}>
                          {m.senderRole === "ai" && <Bot className="size-3 text-indigo-500" />}
                          <span>
                            {m.senderRole === "agent"
                              ? t("liveChatUi.youAgent")
                              : m.senderRole === "ai"
                                ? "TienTech AI"
                                : selectedSession?.customerName || t("liveChatUi.customerFallback")}
                          </span>
                          {m.createdAt && <span>| {formatShortTime(m.createdAt)}</span>}
                        </div>
                        <div
                          className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-xs break-words [overflow-wrap:anywhere] ${
                            m.senderRole === "agent"
                              ? "bg-primary text-white rounded-br-sm"
                              : m.senderRole === "ai"
                                ? "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-100 border border-indigo-100 dark:border-indigo-900/40 rounded-bl-sm"
                                : "bg-white dark:bg-dark-surface text-slate-800 dark:text-white border border-slate-200/70 dark:border-dark-border rounded-bl-sm"
                          }`}
                        >
                          {m.content}
                          {Array.isArray(m.attachments) && m.attachments.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {m.attachments.map((att, idx) => (
                                <a
                                  key={`${att.url}-${idx}`}
                                  href={att.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block rounded-lg overflow-hidden border border-white/20"
                                >
                                  <img
                                    src={att.url}
                                    alt={att.fileName || "attachment"}
                                    className="w-28 h-28 object-cover"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </Motion.div>
                ))
                )}
                <div ref={messagesEndRef} />
              </div>
              {selectedSession?.status === "closed" ? (
                <div className="p-3 border-t border-slate-100 dark:border-dark-border text-center text-xs font-semibold text-slate-400">
                  {t("liveChatUi.sessionClosedNotice")}
                </div>
              ) : (
                <div className="border-t border-slate-100 dark:border-dark-border">
                  {pendingAttachments.length > 0 && (
                    <div className="px-3 pt-2.5 flex flex-wrap gap-2">
                      {pendingAttachments.map((att, idx) => (
                        <div key={`${att.url}-${idx}`} className="relative size-14 rounded-lg overflow-hidden border border-slate-200 dark:border-dark-border">
                          <img src={att.url} alt={att.fileName} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setPendingAttachments((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={t("liveChatUi.removeAttachmentAria")}
                            className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 cursor-pointer"
                          >
                            <X className="size-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <form onSubmit={handleSendReply} className="p-3 flex gap-2 items-center">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleAttachmentChange}
                    />
                    <button
                      type="button"
                      disabled={uploadingAttachment || pendingAttachments.length >= 3}
                      onClick={() => fileInputRef.current?.click()}
                      aria-label={t("liveChatUi.attachImageAria")}
                      className="p-2 rounded-xl border border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-dark-surface disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      {uploadingAttachment ? <Loader2 className="size-4 animate-spin" /> : <Paperclip className="size-4" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <Input
                        value={reply}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReply(e.target.value)}
                        placeholder={t("liveChatUi.replyPlaceholder")}
                      />
                    </div>
                    <Button type="submit" variant="primary" icon={Send} loading={sending}>
                      {t("liveChatUi.sendBtn")}
                    </Button>
                  </form>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              {t("liveChatUi.selectPrompt")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveChatConsole;
