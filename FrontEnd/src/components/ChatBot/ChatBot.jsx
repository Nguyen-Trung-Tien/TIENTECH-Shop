import React from "react";
import { m as Motion, AnimatePresence } from "framer-motion";
import {
  X,
  MessageSquare,
  Star,
  Trash2,
  Minimize2,
  Maximize2,
  Cpu,
  ArrowDown,
  Search,
  Headset,
  Loader2,
} from "lucide-react";
import { ConfirmModal } from "../ui/Modal";
import { useChatBotSession } from "./components/useChatBotSession";
import {
  createHandoffApi,
  getLiveChatMessagesApi,
  sendLiveChatMessageApi,
  closeLiveChatSessionApi,
} from "../../features/live-chat/liveChatApi";
import { getSocket } from "../../utils/socket";
import { showSuccessToast, showErrorToast } from "../../utils/toastHelper";
import ChatMessageBubble from "./components/ChatMessageBubble";
import ChatInputBar from "./components/ChatInputBar";
import FormattedText from "./components/FormattedText";

const LIVE_SESSION_STORAGE_KEY = "tientech_live_chat_session";

const readStoredLiveSession = () => {
  try {
    const raw = localStorage.getItem(LIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id ? parsed : null;
  } catch {
    return null;
  }
};

const mapServerMessageToBubble = (m) => {
  const time = m.createdAt ? new Date(m.createdAt) : new Date();
  if (m.senderRole === "user") {
    return { role: "user", content: m.content, time, recommendedProducts: [] };
  }
  if (m.senderRole === "agent") {
    return {
      role: "assistant",
      content: `**[Nhân viên CSKH]:** ${m.content}`,
      time,
      recommendedProducts: [],
    };
  }
  if (m.senderRole === "system") {
    return { role: "assistant", content: `_${m.content}_`, time, recommendedProducts: [] };
  }
  return { role: "assistant", content: m.content, time, recommendedProducts: [] };
};

const ChatBot = () => {
  const {
    isAiEnabled,
    isOpen,
    setIsOpen,
    fullMode,
    setFullMode,
    messages,
    setMessages,
    input,
    setInput,
    loading,
    typing,
    imagePreview,
    attachedImage,
    setAttachedImage,
    unreadCount,
    copiedIdx,
    isListening,
    showScrollDown,
    showClearConfirm,
    setShowClearConfirm,
    inputRef,
    messagesEndRef,
    chatContainerRef,
    fileInputRef,
    toggleListening,
    scrollToBottom,
    handleScroll,
    handleImageUpload,
    sendText,
    addMessage,
    handleSend,
    handleCopy,
    confirmClearHistory,
  } = useChatBotSession();

  const [liveSession, setLiveSession] = React.useState(readStoredLiveSession);
  const [agentJoined, setAgentJoined] = React.useState(false);
  const [handoffLoading, setHandoffLoading] = React.useState(false);

  React.useEffect(() => {
    try {
      if (liveSession?.id) {
        localStorage.setItem(LIVE_SESSION_STORAGE_KEY, JSON.stringify(liveSession));
      } else {
        localStorage.removeItem(LIVE_SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [liveSession]);

  React.useEffect(() => {
    if (!liveSession?.id) return;
    let cancelled = false;

    const restoreSession = async () => {
      try {
        const res = await getLiveChatMessagesApi(liveSession.id, liveSession.guestToken);
        if (cancelled) return;
        if (res?.errCode === 0 && res.data?.session) {
          if (res.data.session.status === "closed") {
            setLiveSession(null);
            setAgentJoined(false);
            return;
          }
          setAgentJoined(res.data.session.status === "active_agent");
          if (Array.isArray(res.data.messages) && res.data.messages.length > 0) {
            setMessages(res.data.messages.map(mapServerMessageToBubble));
          }
        } else {
          setLiveSession(null);
          setAgentJoined(false);
        }
      } catch {
        if (!cancelled) {
          setLiveSession(null);
          setAgentJoined(false);
        }
      }
    };

    restoreSession();

    const socket = getSocket();
    if (!socket) {
      return () => {
        cancelled = true;
      };
    }

    const joinRoom = () => {
      socket.emit("chat:join", {
        sessionId: liveSession.id,
        guestToken: liveSession.guestToken,
      });
    };

    joinRoom();

    const onChatMessage = (msg) => {
      if (!msg || msg.sessionId !== liveSession.id) return;
      if (msg.senderRole === "agent") {
        setAgentJoined(true);
        addMessage("assistant", `**[Nhân viên CSKH]:** ${msg.content}`);
      } else if (msg.senderRole === "system") {
        if (String(msg.content || "").toLowerCase().includes("tham gia")) {
          setAgentJoined(true);
        }
        addMessage("assistant", `_${msg.content}_`);
      }
    };

    const onChatClosed = (payload) => {
      if (payload?.sessionId !== liveSession.id) return;
      if (payload?.systemMessage?.content) {
        addMessage("assistant", `_${payload.systemMessage.content}_`);
      } else if (payload?.deleted) {
        addMessage("assistant", "_Phiên hỗ trợ trực tuyến đã kết thúc._");
      }
      setLiveSession(null);
      setAgentJoined(false);
    };

    socket.on("connect", joinRoom);
    socket.on("chat:message", onChatMessage);
    socket.on("chat:closed", onChatClosed);
    return () => {
      cancelled = true;
      socket.off("connect", joinRoom);
      socket.off("chat:message", onChatMessage);
      socket.off("chat:closed", onChatClosed);
    };
  }, [liveSession, addMessage, setMessages]);

  if (!isAiEnabled) {
    return null;
  }

  const handleRequestAgent = async () => {
    if (handoffLoading || liveSession) return;
    setHandoffLoading(true);
    try {
      const summary = messages
        .slice(-4)
        .map((m) => `${m.role === "user" ? "Khách" : "AI"}: ${m.content}`)
        .join(" | ");
      const res = await createHandoffApi({
        aiContextSummary: summary,
        initialHistory: messages.slice(-6).map((m) => ({
          role: m.role || "user",
          content: String(m.content || ""),
        })),
      });
      if (res?.errCode === 0 && res.data?.session) {
        const s = res.data.session;
        setAgentJoined(false);
        setLiveSession({ id: s.id, guestToken: res.data.guestToken || null });
        addMessage("assistant", "Đã kết nối hàng đợi CSKH! Nhân viên sẽ phản hồi bạn ngay tại đây.");
        showSuccessToast("Đã kết nối hàng đợi CSKH! Nhân viên sẽ phản hồi ngay.");
      }
    } catch (err) {
      showErrorToast(err, "Không thể kết nối nhân viên lúc này.");
    } finally {
      setHandoffLoading(false);
    }
  };

  const handleEndLiveChat = async () => {
    if (!liveSession?.id) return;
    try {
      await closeLiveChatSessionApi(liveSession.id, liveSession.guestToken);
    } catch {
      // Ignore network error on manual close
    } finally {
      setLiveSession(null);
      setAgentJoined(false);
      addMessage("assistant", "_Bạn đã kết thúc phiên CSKH và quay lại chế độ TienTech AI._");
    }
  };

  const handleUnifiedSend = async (e) => {
    if (liveSession && input.trim()) {
      e?.preventDefault?.();
      const text = input.trim();
      setInput("");
      addMessage("user", text);
      try {
        await sendLiveChatMessageApi(liveSession.id, text, liveSession.guestToken);
      } catch (err) {
        showErrorToast(err, "Gửi tin nhắn CSKH thất bại.");
      }
      return;
    }
    return handleSend(e);
  };

  return (
    <>
      <div className="fixed bottom-20 right-3.5 sm:right-4 lg:bottom-6 lg:right-6 z-[90]">
        <Motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Đóng Chatbot AI" : "Mở Chatbot AI"}
          className={`relative size-12 sm:size-13 md:size-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300 cursor-pointer ${
            isOpen
              ? "bg-gray-900 dark:bg-gray-800 rotate-90 shadow-gray-900/30"
              : "bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 shadow-blue-600/40"
          }`}
        >
          {isOpen ? (
            <X className="size-6" />
          ) : (
            <MessageSquare className="size-6" />
          )}

          {!isOpen && unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 size-6 bg-red-500 text-white text-[11px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-gray-900 animate-bounce shadow-md">
              {unreadCount}
            </span>
          )}

          {!isOpen && unreadCount === 0 && (
            <span className="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-25" />
          )}
        </Motion.button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <Motion.div
            role="dialog"
            aria-modal="true"
            aria-label="TienTech AI Assistant"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={`fixed z-[1050] bg-white dark:bg-gray-900 shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col max-w-full overflow-hidden transition-all duration-300 ${
              fullMode
                ? "inset-2 md:inset-6 rounded-2xl md:rounded-[32px]"
                : "inset-x-2 bottom-2 top-2 max-h-[calc(100dvh-1rem)] sm:inset-auto sm:bottom-24 sm:right-6 sm:w-[410px] sm:h-[min(640px,calc(100dvh-7.5rem))] rounded-2xl sm:rounded-[28px]"
            }`}
          >
            <div
              className={`px-5 py-4 text-white flex items-center justify-between shrink-0 shadow-md transition-all duration-500 ${
                liveSession
                  ? "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600"
                  : "bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600"
              }`}
            >
              <div className="flex items-center gap-3">
                <Motion.div
                  key={liveSession ? "live-icon" : "ai-icon"}
                  initial={{ scale: 0.85, rotate: -10, opacity: 0.7 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  className="size-10 bg-white/15 backdrop-blur-md rounded-2xl flex items-center justify-center text-white border border-white/20 shadow-inner"
                >
                  {liveSession ? (
                    <Headset className="size-5 text-emerald-200 animate-pulse" />
                  ) : (
                    <Star className="size-5 animate-pulse text-amber-300" />
                  )}
                </Motion.div>
                <div>
                  <h3 className="text-sm font-black tracking-wide uppercase">
                    {liveSession ? "CSKH Trực Tuyến" : "TienTech AI"}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`w-2 h-2 rounded-full animate-pulse ${
                        liveSession ? "bg-lime-300" : "bg-emerald-400"
                      }`}
                    />
                    <span className="text-[10px] text-blue-100 font-semibold opacity-90">
                      {liveSession
                        ? agentJoined
                          ? "Nhân viên tư vấn đang hỗ trợ"
                          : "Đang kết nối nhân viên..."
                        : "Sẵn sàng hỗ trợ 24/7"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleRequestAgent}
                  disabled={handoffLoading || Boolean(liveSession)}
                  title={liveSession ? "Đã kết nối CSKH" : "Gặp nhân viên CSKH"}
                  aria-label="Gặp nhân viên CSKH"
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-default ${
                    liveSession
                      ? "bg-white/25 text-white ring-1 ring-white/40"
                      : "bg-white/15 hover:bg-white/25 text-white"
                  }`}
                >
                  {handoffLoading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Headset className="size-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {handoffLoading
                      ? "Đang kết nối..."
                      : liveSession
                        ? agentJoined
                          ? "Đang hỗ trợ"
                          : "Đang chờ CSKH"
                        : "CSKH"}
                  </span>
                </Motion.button>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowClearConfirm(true)}
                    title="Xóa lịch sử chat"
                    aria-label="Xóa lịch sử chat"
                    className="size-10 sm:size-8 flex items-center justify-center hover:bg-white/10 rounded-xl transition-colors text-white/80 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFullMode(!fullMode)}
                  title={fullMode ? "Thu nhỏ" : "Phóng to"}
                  aria-label={
                    fullMode ? "Thu nhỏ cửa sổ chat" : "Phóng to cửa sổ chat"
                  }
                  className="hidden md:flex p-2 hover:bg-white/10 rounded-xl transition-colors text-white/80 hover:text-white cursor-pointer"
                >
                  {fullMode ? (
                    <Minimize2 className="size-4" />
                  ) : (
                    <Maximize2 className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Đóng chat"
                  aria-label="Đóng Chatbot AI"
                  className="p-2 hover:bg-white/10 rounded-xl transition-colors text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <AnimatePresence>
              {liveSession && (
                <Motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="overflow-hidden shrink-0 border-b border-emerald-200/70 dark:border-emerald-900/40 bg-emerald-50/90 dark:bg-emerald-950/30"
                >
                  <div className="px-4 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="relative flex size-2.5 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full size-2.5 bg-emerald-500" />
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                        {agentJoined
                          ? "Đã kết nối với nhân viên CSKH"
                          : "Đang chờ nhân viên CSKH tiếp nhận..."}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleEndLiveChat}
                      className="text-[11px] font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400 px-2 py-0.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer"
                    >
                      Kết thúc
                    </button>
                  </div>
                </Motion.div>
              )}
            </AnimatePresence>

            <div
              ref={chatContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 custom-scrollbar bg-slate-50 dark:bg-gray-950/80 relative"
            >
              {messages.map((msg, idx) => (
                <ChatMessageBubble
                  key={idx}
                  msg={msg}
                  index={idx}
                  copiedIdx={copiedIdx}
                  onCopy={handleCopy}
                />
              ))}

              {imagePreview && (
                <div className="flex justify-end">
                  <div className="max-w-[70%] p-2 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-1">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-auto max-h-44 object-cover rounded-xl animate-pulse"
                    />
                    <p className="text-[10px] text-center text-blue-600 dark:text-blue-400 font-semibold flex items-center justify-center gap-1">
                      <Search className="size-3" aria-hidden="true" />
                      <span>Đang phân tích hình ảnh...</span>
                    </p>
                  </div>
                </div>
              )}

              {(loading || typing) && (
                <div className="flex justify-start">
                  <div className="flex gap-2.5 max-w-[85%]">
                    <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                      <Cpu className="size-3.5" />
                    </div>
                    <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm min-w-[70px]">
                      {typing ? (
                        <FormattedText text={typing} />
                      ) : (
                        <div className="flex items-center gap-1.5 py-1">
                          <span className="size-2 bg-blue-600 rounded-full animate-bounce" />
                          <span className="size-2 bg-blue-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                          <span className="size-2 bg-blue-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {showScrollDown && (
              <button
                type="button"
                onClick={() => scrollToBottom(true)}
                aria-label="Cuộn xuống cuối cuộc trò chuyện"
                className="absolute bottom-36 right-6 p-2 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-all z-10 animate-bounce cursor-pointer"
              >
                <ArrowDown className="size-4" />
              </button>
            )}

            <ChatInputBar
              input={input}
              setInput={setInput}
              loading={loading}
              isListening={isListening}
              attachedImage={attachedImage}
              setAttachedImage={setAttachedImage}
              inputRef={inputRef}
              fileInputRef={fileInputRef}
              onQuickAction={sendText}
              onImageUpload={handleImageUpload}
              onToggleListening={toggleListening}
              onSubmit={handleUnifiedSend}
              isLiveChat={Boolean(liveSession)}
            />
          </Motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={confirmClearHistory}
        title="Xóa lịch sử trò chuyện?"
        message="Toàn bộ nội dung hội thoại hiện tại với trợ lý AI sẽ bị xóa."
        confirmText="Xóa lịch sử"
        variant="danger"
      />
    </>
  );
};

export default ChatBot;
