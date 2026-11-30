import React, { useState, useEffect, useCallback } from "react";
import { MessageSquare, Send, UserCheck, XCircle, RefreshCw, Trash2 } from "lucide-react";
import {
  listLiveChatSessionsApi,
  assignLiveChatSessionApi,
  getLiveChatMessagesApi,
  sendLiveChatMessageApi,
  closeLiveChatSessionApi,
  deleteLiveChatSessionApi,
  LiveChatSessionItem,
  LiveChatMessageItem,
} from "../../../features/live-chat/liveChatApi";
import { Button, Input } from "../../../components/UI";
import AppPagination from "../../../components/Pagination/Pagination";
import { useDialog } from "../../../context/useDialog";
import { getSocket } from "../../../utils/socket";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const PAGE_LIMIT = 10;

export const LiveChatConsole: React.FC = () => {
  const { confirm } = useDialog();
  const [sessions, setSessions] = useState<LiveChatSessionItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<LiveChatMessageItem[]>([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  const loadSessions = useCallback(async (targetPage = page) => {
    setLoading(true);
    try {
      const res = (await listLiveChatSessionsApi("all", targetPage, PAGE_LIMIT)) as unknown as {
        errCode?: number;
        data?: LiveChatSessionItem[];
        pagination?: { totalItems?: number; totalPages?: number; currentPage?: number };
      };
      if (res?.errCode === 0 && Array.isArray(res.data)) {
        setSessions(res.data);
        setTotalPages(res.pagination?.totalPages || 1);
        setTotalItems(res.pagination?.totalItems ?? res.data.length);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, [page]);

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
    loadSessions(page);
  }, [loadSessions, page]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onRefresh = () => loadSessions(page);
    socket.on("chat:new_handoff", onRefresh);
    socket.on("chat:session_deleted", onRefresh);
    return () => {
      socket.off("chat:new_handoff", onRefresh);
      socket.off("chat:session_deleted", onRefresh);
    };
  }, [loadSessions, page]);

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
    try {
      const res = (await assignLiveChatSessionApi(sessionId)) as unknown as {
        errCode?: number;
        errMessage?: string;
      };
      if (res?.errCode === 0) {
        showSuccessToast("Đã tiếp nhận phiên chat!");
        setSelectedId(sessionId);
        loadSessions();
        loadMessages(sessionId);
      } else {
        showErrorToast(res?.errMessage || "Không thể tiếp nhận phiên.");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi tiếp nhận phiên.");
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !reply.trim()) return;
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
    }
  };

  const handleClose = async () => {
    if (!selectedId) return;
    try {
      await closeLiveChatSessionApi(selectedId);
      showSuccessToast("Đã đóng phiên hỗ trợ.");
      loadSessions(page);
      loadMessages(selectedId);
    } catch (err) {
      showErrorToast(err, "Không thể đóng phiên.");
    }
  };

  const handleDelete = async (sessionId: string) => {
    const confirmed = await confirm({
      title: "Xóa phiên hỗ trợ?",
      message: "Toàn bộ tin nhắn trong phiên chat này sẽ bị xóa vĩnh viễn.",
      confirmText: "Xóa phiên",
      variant: "danger",
    });
    if (!confirmed) return;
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
          loadSessions(page);
        }
      } else {
        showErrorToast(res?.errMessage || "Không thể xóa phiên.");
      }
    } catch (err) {
      showErrorToast(err, "Lỗi khi xóa phiên hỗ trợ.");
    }
  };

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[520px]">
        <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border p-3 flex flex-col justify-between gap-3">
          <div className="space-y-2 overflow-y-auto max-h-[520px]">
            {sessions.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">Chưa có phiên hỗ trợ nào.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all ${
                    selectedId === s.id
                      ? "border-primary bg-primary/5"
                      : "border-slate-100 dark:border-dark-border hover:bg-slate-50 dark:hover:bg-dark-bg"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate flex-1 min-w-0">
                      {s.customerName || "Khách hàng"}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                        {s.status}
                      </span>
                      <button
                        type="button"
                        title="Xóa phiên chat"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          handleDelete(s.id);
                        }}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  {s.status === "waiting_agent" && (
                    <Button
                      size="xs"
                      variant="primary"
                      icon={UserCheck}
                      className="mt-2 w-full justify-center"
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        handleAssign(s.id);
                      }}
                    >
                      Tiếp nhận ngay
                    </Button>
                  )}
                </div>
              ))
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
                  <Button size="xs" variant="danger" icon={XCircle} onClick={handleClose}>
                    Đóng phiên
                  </Button>
                  <Button size="xs" variant="secondary" icon={Trash2} onClick={() => handleDelete(selectedId)}>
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
                <Button type="submit" variant="primary" icon={Send}>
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
