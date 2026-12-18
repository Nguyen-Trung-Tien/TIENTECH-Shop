import { useState, useRef, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useSystemSettings } from "../../../context/useSystemSettings";
import { showWarningToast, showSuccessToast } from "../../../utils/toastHelper";
import { sendMessage, visualSearch } from "../../../api/chatApi";
import { extractAiErrorCode } from "../../../features/ai/queries";

export const useChatBotSession = () => {
  const { t } = useTranslation(["errors", "common"]);
  const { isAiEnabled } = useSystemSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [fullMode, setFullMode] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const [attachedImage, setAttachedImage] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  const user = useSelector((state) => state.user.user);
  const userId = user?.id || null;

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "vi-VN";

      recognition.onresult = (event) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (!recognitionRef.current) {
      showWarningToast(
        t("common:chatbot.session.speechNotSupported"),
      );
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error(err);
      }
    }
  }, [isListening, t]);

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing, scrollToBottom]);

  const handleScroll = useCallback(() => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 120;
    setShowScrollDown(!isAtBottom);
  }, []);

  useEffect(() => {
    let timer;
    if (isOpen) {
      setUnreadCount(0);
      timer = setTimeout(() => inputRef.current?.focus(), 200);
    }
    return () => clearTimeout(timer);
  }, [isOpen]);

  const addMessage = useCallback(
    (role, content, recommendedProducts = []) => {
      setMessages((prev) => [
        ...prev,
        { role, content, time: new Date(), recommendedProducts },
      ]);
      if (!isOpen && role === "assistant") {
        setUnreadCount((count) => count + 1);
      }
    },
    [isOpen],
  );

  useEffect(() => {
    let timer;
    if (isOpen && messages.length === 0 && !hasGreeted) {
      setHasGreeted(true);
      timer = setTimeout(() => {
        addMessage(
          "assistant",
          t("common:chatbot.session.greeting"),
        );
      }, 400);
    }
    return () => clearTimeout(timer);
  }, [isOpen, messages.length, hasGreeted, addMessage, t]);

  const streamText = useCallback(
    async (text, recommendedProducts = []) => {
      setTyping("");
      for (let i = 0; i < text.length; i++) {
        await new Promise((r) => setTimeout(r, 8));
        setTyping((prev) => prev + text[i]);
      }
      addMessage("assistant", text, recommendedProducts);
      setTyping("");
    },
    [addMessage],
  );

  const handleImageUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setAttachedImage(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }, []);

  const sendText = useCallback(
    async (text, img = null) => {
      const messageContent = text.trim();
      if ((!messageContent && !img && !attachedImage) || loading) return;

      setLoading(true);
      setInput("");
      const imageToSend = img || attachedImage;
      setAttachedImage(null);

      if (imageToSend) {
        addMessage(
          "user",
          messageContent || t("common:chatbot.session.uploadedImageMsg"),
        );
        setImagePreview(imageToSend);
        try {
          const res = await visualSearch(imageToSend);
          setImagePreview(null);
          if (res.errCode === 0) {
            await streamText(
              t("common:chatbot.session.visualResultPrefix", {
                desc: res.data.description || t("common:chatbot.session.visualAnalysisDone"),
              }),
              res.data.products || [],
            );
          } else {
            await streamText(
              res.errMessage ||
                t("common:chatbot.session.visualAnalyzeError"),
            );
          }
        } catch (err) {
          console.error(err);
          setImagePreview(null);
          const code = extractAiErrorCode(err);
          await streamText(t(`errors:${code}`));
        } finally {
          setLoading(false);
        }
        return;
      }

      addMessage("user", messageContent);

      try {
        const history = messages.slice(-6).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await sendMessage(messageContent, userId, history);

        if (res.errCode === 0) {
          const data = res.data;
          if (typeof data === "string") {
            await streamText(data);
          } else if (data && data.reply) {
            await streamText(data.reply, data.recommendedProducts || []);
          } else {
            await streamText(
              t("common:chatbot.session.noSpecificReply"),
            );
          }
        } else {
          await streamText(
            res.errMessage ||
              t("common:chatbot.session.genericError"),
          );
        }
      } catch (err) {
        console.error(err);
        const code = extractAiErrorCode(err);
        await streamText(t(`errors:${code}`));
      } finally {
        setLoading(false);
      }
    },
    [attachedImage, loading, addMessage, streamText, messages, userId, t],
  );

  const handleSend = useCallback(
    (e) => {
      e.preventDefault();
      sendText(input);
    },
    [input, sendText],
  );

  const handleCopy = useCallback((text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  }, []);

  const confirmClearHistory = useCallback(() => {
    setMessages([]);
    setHasGreeted(false);
    setShowClearConfirm(false);
    showSuccessToast(t("common:chatbot.session.clearedToast"));
  }, [t]);

  return {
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
  };
};
