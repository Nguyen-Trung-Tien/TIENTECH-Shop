import React, { useState, useEffect, useCallback } from "react";
import { MessageSquare, Send, UserCheck, XCircle, RefreshCw } from "lucide-react";
import {
  listLiveChatSessionsApi,
  assignLiveChatSessionApi,
  getLiveChatMessagesApi,
  sendLiveChatMessageApi,
  closeLiveChatSessionApi,
  LiveChatSessionItem,
  LiveChatMessageItem,
} from "../../../features/live-chat/liveChatApi";
import { Button, Input } from "../../../components/UI";
import { getSocket } from "../../../utils/socket";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

export const LiveChatConsole: React.FC = () => {
  const [sessions, setSessions] = useState<LiveChatSessionItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<LiveChatMessageItem[]>([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await listLiveChatSessionsApi("all")) as unknown as {
        errCode?: number;
        data?: LiveChatSessionItem[];
      };
      if (res?.errCode === 0 && Array.isArray(res.data)) {
        setSessions(res.data);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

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
    loadSessions();
  }, [loadSessions]);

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
      loadSessions();
      loadMessages(selectedId);
    } catch (err) {
      showErrorToast(err, "Không thể đóng phiên.");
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
        <Button size="sm" variant="secondary" icon={RefreshCw} loading={loading} onClick={loadSessions}>
          Làm mới
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[520px]">
        <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border p-3 space-y-2 overflow-y-auto max-h-[600px]">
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
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {s.customerName || "Khách hàng"}
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                    {s.status}
                  </span>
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

        <div className="lg:col-span-2 bg-white dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border flex flex-col">
          {selectedId ? (
            <>
              <div className="p-3 border-b border-slate-100 dark:border-dark-border flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-white">
                  Phiên: {selectedId.slice(0, 8)}...
                </span>
                <Button size="xs" variant="danger" icon={XCircle} onClick={handleClose}>
                  Đóng phiên
                </Button>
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
