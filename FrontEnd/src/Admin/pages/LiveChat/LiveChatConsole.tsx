import React, { useState, useEffect, useCallback } from "react";
import { m as Motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, UserCheck, XCircle, RefreshCw, Trash2, Loader2 } from "lucide-react";
import {
  listLiveChatSessionsApi,
  assignLiveChatSessionApi,
  getLiveChatMessagesApi,
  sendLiveChatMessageApi,
  closeLiveChatSessionApi,
  deleteLiveChatSessionApi,
  bulkDeleteLiveChatSessionsApi,
  LiveChatSessionItem,
  LiveChatMessageItem,
} from "../../../features/live-chat/liveChatApi";
import { Button, Input } from "../../../components/UI";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import { getSocket } from "../../../utils/socket";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const PAGE_LIMIT = 10;

const STATUS_TABS = [
  { id: "all", label: "Tất cả" },
  { id: "waiting_agent", label: "Đang chờ" },
  { id: "active_agent", label: "Đang hỗ trợ" },
  { id: "closed", label: "Đã đóng" },
];

export const LiveChatConsole: React.FC = () => {
  const { confirm } = useDialog();
  const [sessions, setSessions] = useState<LiveChatSessionItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<LiveChatMessageItem[]>([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [assigningId, setAssigningId] = useState<string>("");
  const [closing, setClosing] = useState(false);
  const [deletingId, setDeletingId] = useState<string>("");
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [sending, setSending] = useState(false);

  const loadSessions = useCallback(async (targetPage = page, targetStatus = statusFilter) => {
    setLoading(true);
    try {
      const res = (await listLiveChatSessionsApi(targetStatus, targetPage, PAGE_LIMIT)) as unknown as {
        errCode?: number;
        data?: LiveChatSessionItem[];
        pagination?: { totalItems?: number; totalPages?: number; currentPage?: number };
      };
      if (res?.errCode === 0 && Array.isArray(res.data)) {
        setSessions(res.data);
        setSelectedIds([]);
        setTotalPages(res.pagination?.totalPages || 1);
        setTotalItems(res.pagination?.totalItems ?? res.data.length);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  const loadMessages = useCallback(async (sessionId: string) => {
    if (!sessionId) return;
    try {
      const res = (await getLiveChatMessagesApi(sessionId)) as unknown as {
        errCode?: number;
        data?: { messages?: LiveChatMessageItem[] };
      };
      if (res?.errCode === 0 && Array.isArray(res.data?.messages)) {
        setMessages(res.data.messages);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    loadSessions(page, statusFilter);
  }, [loadSessions, page, statusFilter]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onRefresh = () => loadSessions(page, statusFilter);
    socket.on("chat:new_handoff", onRefresh);
    socket.on("chat:session_updated", onRefresh);
    socket.on("chat:session_deleted", onRefresh);
    return () => {
      socket.off("chat:new_handoff", onRefresh);
      socket.off("chat:session_updated", onRefresh);
      socket.off("chat:session_deleted", onRefresh);
    };
  }, [loadSessions, page, statusFilter]);

  useEffect(() => {
    if (!selectedId) return;
    loadMessages(selectedId);
    const socket = getSocket();
    if (socket) {
      socket.emit("chat:join", { sessionId: selectedId });
      const onMsg = (msg: LiveChatMessageItem) => {
        if (msg.sessionId === selectedId) {
          setMessages((prev) => [...prev, msg]);
        }
      };
      socket.on("chat:message", onMsg);
      return () => {
        socket.off("chat:message", onMsg);
      };
    }
  }, [selectedId, loadMessages]);

  const handleAssign = async (sessionId: string) => {
    setAssigningId(sessionId);
    try {
      const res = (await assignLiveChatSessionApi(sessionId)) as unknown as {
        errCode?: number;
        errMessage?: string;
      };
      if (res?.errCode === 0) {
        showSuccessToast("Đã tiếp nhận phiên chat!");
        setSelectedId(sessionId);
        loadSessions(page, statusFilter);
        loadMessages(sessionId);
      } else {
        showErrorToast(res?.errMessage || "Không thể tiếp nhận phiên.");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi tiếp nhận phiên.");
    } finally {
      setAssigningId("");
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !reply.trim() || sending) return;
    setSending(true);
    try {
      const res = (await sendLiveChatMessageApi(selectedId, reply.trim())) as unknown as {
        errCode?: number;
        data?: LiveChatMessageItem;
      };
      if (res?.errCode === 0 && res.data) {
        setReply("");
        if (!getSocket()) {
          setMessages((prev) => [...prev, res.data!]);
        }
      }
    } catch (err) {
      showErrorToast(err, "Gửi tin nhắn thất bại.");
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    if (!selectedId || closing) return;
    setClosing(true);
    try {
      await closeLiveChatSessionApi(selectedId);
      showSuccessToast("Đã đóng phiên hỗ trợ.");
      loadSessions(page, statusFilter);
      loadMessages(selectedId);
    } catch (err) {
      showErrorToast(err, "Không thể đóng phiên.");
    } finally {
      setClosing(false);
    }
  };

  const handleDelete = async (sessionId: string) => {
    if (!sessionId || deletingId) return;
    await confirm({
      title: "Xóa phiên hỗ trợ?",
      message: "Toàn bộ tin nhắn trong phiên chat này sẽ bị xóa vĩnh viễn.",
      confirmText: "Xóa phiên",
      variant: "danger",
      onConfirm: async () => {
        setDeletingId(sessionId);
        try {
          const res = (await deleteLiveChatSessionApi(sessionId)) as unknown as {
            errCode?: number;
            errMessage?: string;
          };
          if (res?.errCode === 0) {
            showSuccessToast("Đã xóa phiên hỗ trợ.");
            if (selectedId === sessionId) {
              setSelectedId("");
              setMessages([]);
            }
            const nextPage = sessions.length === 1 && page > 1 ? page - 1 : page;
            if (nextPage !== page) {
              setPage(nextPage);
            } else {
              loadSessions(page, statusFilter);
            }
          } else {
            showErrorToast(res?.errMessage || "Không thể xóa phiên.");
          }
        } catch (err) {
          showErrorToast(err, "Lỗi khi xóa phiên hỗ trợ.");
        } finally {
          setDeletingId("");
        }
      },
    });
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0 || bulkDeleting) return;
    await confirm({
      title: `Xóa ${selectedIds.length} phiên hỗ trợ?`,
      message: "Toàn bộ tin nhắn trong các phiên chat đã chọn sẽ bị xóa vĩnh viễn.",
      confirmText: `Xóa ${selectedIds.length} phiên`,
      variant: "danger",
      onConfirm: async () => {
        setBulkDeleting(true);
        try {
          const res = (await bulkDeleteLiveChatSessionsApi(selectedIds)) as unknown as {
            errCode?: number;
            errMessage?: string;
          };
          if (res?.errCode === 0) {
            showSuccessToast(res.errMessage || `Đã xóa ${selectedIds.length} phiên hỗ trợ.`);
            if (selectedIds.includes(selectedId)) {
              setSelectedId("");
              setMessages([]);
            }
            const remaining = sessions.length - selectedIds.length;
            const nextPage = remaining <= 0 && page > 1 ? page - 1 : page;
            if (nextPage !== page) {
              setPage(nextPage);
            } else {
              loadSessions(page, statusFilter);
            }
          } else {
            showErrorToast(res?.errMessage || "Không thể xóa các phiên đã chọn.");
          }
        } catch (err) {
          showErrorToast(err, "Lỗi khi xóa hàng loạt phiên hỗ trợ.");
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
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="size-5 text-primary" /> Live CSKH Console
          </h1>
          <p className="text-xs text-slate-500">Tiếp nhận và hỗ trợ khách hàng chuyển tiếp từ Chatbot AI.</p>
        </div>
        <Button size="sm" variant="secondary" icon={RefreshCw} loading={loading} onClick={() => loadSessions(page)}>
          Làm mới ({totalItems})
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
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-primary text-white shadow-sm"
                  : "bg-white dark:bg-dark-surface text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-dark-border hover:bg-slate-50"
              }`}
            >
              {tab.label}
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
              {selectedIds.length === sessions.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}
            </button>
            {selectedIds.length > 0 && (
              <Button
                size="xs"
                variant="danger"
                icon={Trash2}
                loading={bulkDeleting}
                onClick={handleBulkDelete}
              >
                Xóa đã chọn ({selectedIds.length})
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[520px]">
        <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border p-3 flex flex-col justify-between gap-3">
          <div className="space-y-2 overflow-y-auto max-h-[520px]">
            {sessions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">Chưa có phiên hỗ trợ nào.</p>
            ) : (
            <AnimatePresence initial={false}>
              {sessions.map((s) => (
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
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.id)}
                        onChange={() => toggleSelectId(s.id)}
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        aria-label={`Chọn phiên ${s.customerName || "Khách hàng"}`}
                        className="size-3.5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer shrink-0"
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate min-w-0">
                        {s.customerName || "Khách hàng"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                        {s.status}
                      </span>
                      <Motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        title="Xóa phiên chat"
                        disabled={deletingId === s.id}
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          handleDelete(s.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {deletingId === s.id ? (
                          <Loader2 className="size-3.5 animate-spin text-rose-500" />
                        ) : (
                          <Trash2 className="size-3.5" />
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
                      className="mt-2 w-full justify-center"
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        handleAssign(s.id);
                      }}
                    >
                      Tiếp nhận ngay
                    </Button>
                  )}
                </Motion.div>
              ))}
            </AnimatePresence>
            )}
          </div>
          <AppPagination
            page={page}
            totalPages={totalPages}
            onPageChange={(next: number) => setPage(next)}
            loading={loading}
            className="flex items-center justify-center gap-1 pt-2 border-t border-slate-100 dark:border-dark-border"
          />
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border flex flex-col">
          {selectedId ? (
            <>
              <div className="p-3 border-b border-slate-100 dark:border-dark-border flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-white truncate">
                  Phiên: {selectedId.slice(0, 8)}...
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {selectedSession?.status !== "closed" && (
                    <Button
                      size="xs"
                      variant="warning"
                      icon={XCircle}
                      loading={closing}
                      onClick={handleClose}
                    >
                      Đóng phiên
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="danger"
                    icon={Trash2}
                    loading={deletingId === selectedId}
                    onClick={() => handleDelete(selectedId)}
                  >
                    Xóa
                  </Button>
                </div>
              </div>
              <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[420px]">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.senderRole === "agent" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-xs break-words [overflow-wrap:anywhere] ${
                        m.senderRole === "agent"
                          ? "bg-primary text-white"
                          : m.senderRole === "system"
                            ? "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                            : "bg-slate-100 dark:bg-dark-bg text-slate-800 dark:text-white"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendReply} className="p-3 border-t border-slate-100 dark:border-dark-border flex gap-2">
                <div className="flex-1 min-w-0">
                  <Input
                    value={reply}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReply(e.target.value)}
                    placeholder="Nhập tin nhắn trả lời khách hàng..."
                  />
                </div>
                <Button type="submit" variant="primary" icon={Send} loading={sending}>
                  Gửi
                </Button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Chọn một phiên hỗ trợ bên trái để bắt đầu trò chuyện.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveChatConsole;
