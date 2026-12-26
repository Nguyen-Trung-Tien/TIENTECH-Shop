import {
  X as FiX,
  Send as FiSend,
  Sparkles,
  RefreshCw as FiRefreshCw,
} from "lucide-react";
import { useState, useRef, useEffect, useCallback } from "react";
import { Dialog as RadixDialog } from "radix-ui";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { m as Motion, AnimatePresence } from "framer-motion";
import { fengShuiChatApi } from "../../api/chatApi";
import UnifiedSpinner from "../Loading/UnifiedSpinner";
import Tooltip from "../ui/Tooltip";
import { formatCurrency } from "../../utils/format";
import { selectCompareItems } from "../../features/compare/compareSlice";

const STEP = { WELCOME: 0, BIRTH: 1, GENDER: 2, GOAL: 3 };
const QUICK_DEVICES = ["iPhone", "Laptop", "MacBook", "Apple Watch", "iPad"];

const FengShuiChat = ({ setGlobalBirthYear }) => {
  const { t, i18n } = useTranslation("common");
  const location = useLocation();
  const compareItems = useSelector(selectCompareItems);
  const isCompareBarVisible =
    compareItems.length > 0 &&
    !["/compare", "/checkout", "/admin"].some((prefix) =>
      location.pathname.startsWith(prefix),
    );

  const [show, setShow] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [step, setStep] = useState(STEP.WELCOME);
  const [userData, setUserData] = useState({ birthYear: "", gender: "male" });
  const [loading, setLoading] = useState(false);
  const [fsData, setFsData] = useState(null);
  const messagesEndRef = useRef(null);

  const welcome = useCallback(() => {
    setMessages([
      { sender: "bot", text: t("fengShuiChat.welcome1") },
      { sender: "bot", text: t("fengShuiChat.welcome2") },
    ]);
    setStep(STEP.BIRTH);
  }, [t]);

  const handleShow = () => {
    setShow(true);
    if (messages.length === 0) welcome();
  };

  const handleClose = useCallback(() => setShow(false), []);

  const handleReset = () => {
    setFsData(null);
    setUserData({ birthYear: "", gender: "male" });
    setInput("");
    welcome();
  };

  useEffect(() => {
    if (!show) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [show, handleClose]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submitUserMessage = (rawText) => {
    const text = String(rawText || "").trim();
    if (!text || loading) return;
    setMessages((prev) => [...prev, { sender: "user", text }]);
    setInput("");
    processStep(text);
  };

  const handleSend = () => submitUserMessage(input);

  const processStep = async (text) => {
    switch (step) {
      case STEP.BIRTH: {
        const year = parseInt(text, 10);
        if (Number.isNaN(year) || year < 1900 || year > new Date().getFullYear()) {
          setMessages((prev) => [
            ...prev,
            { sender: "bot", text: t("fengShuiChat.invalidYear") },
          ]);
          return;
        }
        setUserData((prev) => ({ ...prev, birthYear: year }));
        if (setGlobalBirthYear) setGlobalBirthYear(year);
        setMessages((prev) => [
          ...prev,
          { sender: "bot", text: t("fengShuiChat.askGender") },
        ]);
        setStep(STEP.GENDER);
        break;
      }
      case STEP.GENDER: {
        const lower = text.toLowerCase();
        const gender =
          lower.includes("nữ") || lower.includes("female") ? "female" : "male";
        setUserData((prev) => ({ ...prev, gender }));
        setMessages((prev) => [
          ...prev,
          {
            sender: "bot",
            text: t("fengShuiChat.confirmGender", {
              gender:
                gender === "female"
                  ? t("fengShuiChat.femaleLabel")
                  : t("fengShuiChat.maleLabel"),
            }),
          },
        ]);
        setStep(STEP.GOAL);
        break;
      }
      case STEP.GOAL: {
        setLoading(true);
        setMessages((prev) => [
          ...prev,
          { sender: "bot", type: "loading", text: t("fengShuiChat.analyzing") },
        ]);
        try {
          const res = await fengShuiChatApi({
            birthYear: userData.birthYear,
            gender: userData.gender,
            message: text,
          });

          if (res?.errCode === 0 && res.data) {
            const data = res.data;
            if (data.fsData) setFsData(data.fsData);

            setMessages((prev) => [
              ...prev.filter((m) => m.type !== "loading"),
              {
                sender: "bot",
                text: data.reply,
                recommendedProducts: data.recommendedProducts,
                fsInfo: data.fsData,
              },
            ]);
          } else {
            setMessages((prev) => [
              ...prev.filter((m) => m.type !== "loading"),
              {
                sender: "bot",
                text: res?.errMessage || t("fengShuiChat.analyzeError"),
              },
            ]);
          }
        } catch {
          setMessages((prev) => [
            ...prev.filter((m) => m.type !== "loading"),
            { sender: "bot", text: t("fengShuiChat.connectError") },
          ]);
        } finally {
          setLoading(false);
        }
        break;
      }
      default:
        break;
    }
  };

  return (
    <>
      {/* Floating AI Color & Setup Button — stacked cleanly above ChatBot */}
      <div
        className={`fixed right-3.5 sm:right-4 md:right-6 z-[89] transition-[bottom] duration-200 ${
          isCompareBarVisible
            ? "bottom-[calc(15rem+env(safe-area-inset-bottom))] md:bottom-[5.25rem]"
            : "bottom-[calc(8rem+env(safe-area-inset-bottom))] md:bottom-[5.25rem]"
        }`}
      >
        <Tooltip content={t("fengShuiChat.buttonTooltip")} side="left">
          <Motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={handleShow}
            aria-label={t("fengShuiChat.openAria")}
            className="size-11 rounded-full bg-gradient-to-tr from-indigo-600 via-blue-600 to-cyan-500 text-white shadow-lg shadow-indigo-900/25 flex items-center justify-center border border-white/80 dark:border-slate-700 hover:shadow-xl transition-shadow cursor-pointer"
          >
            <Sparkles className="size-5 text-amber-200" aria-hidden="true" />
          </Motion.button>
        </Tooltip>
      </div>

      {/* AI Color & Setup Advisor Drawer */}
      <RadixDialog.Root open={show} onOpenChange={(open) => { if (!open) handleClose(); }}>
        <AnimatePresence>
          {show && (
            <RadixDialog.Portal forceMount>
              <RadixDialog.Overlay asChild>
                <Motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={handleClose}
                  className="fixed inset-0 z-[1049] bg-slate-950/60"
                />
              </RadixDialog.Overlay>
              <div className="fixed inset-0 z-[1050] flex justify-end pointer-events-none">
                <RadixDialog.Content
                  aria-modal="true"
                  aria-label={t("fengShuiChat.dialogAria")}
                  className="pointer-events-auto w-full max-w-md h-dvh focus:outline-none"
                >
                  <Motion.div
                    initial={{ x: "100%" }}
                    animate={{ x: 0 }}
                    exit={{ x: "100%" }}
                    transition={{ type: "spring", damping: 28, stiffness: 260 }}
                    className="relative w-full max-w-md bg-[var(--surface-1)] h-dvh shadow-2xl flex flex-col border-l border-[var(--border-subtle)] overscroll-contain"
                  >
              {/* Header */}
              <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-indigo-700 via-blue-700 to-cyan-700 text-white shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shrink-0">
                    <Sparkles className="size-5 text-amber-200" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-black text-sm tracking-wide uppercase leading-none truncate">
                      {t("fengShuiChat.title")}
                    </h3>
                    <p className="text-[11px] font-medium text-cyan-100 mt-1 truncate">
                      {t("fengShuiChat.subtitle")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleReset}
                    title={t("fengShuiChat.resetTitle")}
                    aria-label={t("fengShuiChat.resetTitle")}
                    className="size-9 flex items-center justify-center hover:bg-white/15 rounded-xl transition-colors text-white/85 hover:text-white cursor-pointer"
                  >
                    <FiRefreshCw className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    title={t("fengShuiChat.closeTitle")}
                    aria-label={t("fengShuiChat.closeTitle")}
                    className="size-9 flex items-center justify-center hover:bg-white/15 rounded-xl transition-colors text-white/85 hover:text-white cursor-pointer"
                  >
                    <FiX className="size-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Active Profile Header */}
              {fsData && (
                <div className="px-5 py-2.5 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 bg-indigo-50/60 dark:bg-slate-800/60 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="size-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: fsData.hex || "#3b82f6" }}
                    />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide truncate">
                      {t("fengShuiChat.statusHeader", {
                        cung: fsData.cungPhi,
                        element: fsData.element,
                      })}
                    </span>
                  </div>
                  {Array.isArray(fsData.luckyNumbers) && fsData.luckyNumbers.length > 0 && (
                    <div className="flex gap-1 shrink-0">
                      {fsData.luckyNumbers.map((n) => (
                        <span
                          key={n}
                          className="size-5 rounded-md bg-white dark:bg-slate-900 border border-indigo-200 dark:border-slate-700 flex items-center justify-center text-[10px] font-bold text-indigo-600 dark:text-indigo-400"
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Chat Body */}
              <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 custom-scrollbar bg-slate-50 dark:bg-slate-950">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${
                      msg.sender === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div className="max-w-[90%] space-y-2.5">
                      <div
                        className={`p-3.5 rounded-2xl text-sm shadow-xs leading-relaxed break-words ${
                          msg.sender === "user"
                            ? "bg-indigo-600 text-white rounded-tr-none font-semibold"
                            : "bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-none"
                        }`}
                      >
                        {msg.type === "loading" ? (
                          <div className="flex items-center gap-2.5 font-semibold text-xs text-indigo-600 dark:text-indigo-400">
                            <UnifiedSpinner size="xs" variant="primary" />
                            <span>{msg.text}</span>
                          </div>
                        ) : (
                          msg.text
                        )}
                      </div>

                      {/* Profile Card */}
                      {msg.fsInfo && (
                        <div className="overflow-hidden rounded-2xl border border-indigo-100 dark:border-slate-700 shadow-sm">
                          <div
                            className="h-1.5"
                            style={{
                              background:
                                msg.fsInfo.gradient ||
                                "linear-gradient(to right, #4f46e5, #06b6d4)",
                            }}
                          />
                          <div className="p-3.5 bg-white dark:bg-slate-800 space-y-3">
                            <div className="flex justify-between items-end gap-2">
                              <div>
                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                  {t("fengShuiChat.elementLabel")}
                                </p>
                                <h4 className="text-lg font-black text-indigo-900 dark:text-indigo-200 uppercase">
                                  {t("fengShuiChat.elementName", {
                                    element: msg.fsInfo.element,
                                  })}
                                </h4>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                                  {t("fengShuiChat.cungPhiLabel")}
                                </p>
                                <p className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                                  {msg.fsInfo.cungPhi}
                                </p>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-slate-100 dark:border-slate-700">
                              <div className="space-y-0.5">
                                <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                                  {t("fengShuiChat.luckyColorsTitle")}
                                </p>
                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                  {msg.fsInfo.luckyColors?.join(", ")}
                                </p>
                              </div>
                              <div className="space-y-0.5 text-right">
                                <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">
                                  {t("fengShuiChat.supportColorsTitle")}
                                </p>
                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                  {msg.fsInfo.supportColors?.join(", ")}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Recommended Products */}
                      {Array.isArray(msg.recommendedProducts) &&
                        msg.recommendedProducts.length > 0 && (
                          <div className="grid gap-2 pt-1">
                            <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider ml-1">
                              {t("fengShuiChat.recommendedTitle")}
                            </p>
                            {msg.recommendedProducts.map((prod) => (
                              <Link
                                key={prod.id || prod._id}
                                to={`/product-detail/${prod.slug || prod.id || prod._id}`}
                                onClick={handleClose}
                                className="flex items-center gap-3 p-2.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors group shadow-2xs"
                              >
                                <div className="size-12 rounded-lg bg-slate-50 dark:bg-slate-900 overflow-hidden shrink-0 border border-slate-100 dark:border-slate-700 p-1">
                                  <img
                                    src={prod.image || prod.images?.[0]}
                                    alt={prod.name}
                                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h5 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                    {prod.name}
                                  </h5>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-xs font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                                      {formatCurrency(prod.price || 0, i18n.language)}
                                    </span>
                                    {prod.discount > 0 && (
                                      <span className="text-[10px] font-bold bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded">
                                        -{prod.discount}%
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Options */}
              <AnimatePresence>
                {(step === STEP.GENDER || step === STEP.GOAL) && !loading && (
                  <Motion.div
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 12, opacity: 0 }}
                    className="p-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 shrink-0"
                  >
                    {(step === STEP.GENDER
                      ? [t("fengShuiChat.maleLabel"), t("fengShuiChat.femaleLabel")]
                      : QUICK_DEVICES
                    ).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => submitUserMessage(item)}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition-colors cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </Motion.div>
                )}
              </AnimatePresence>

              {/* Input Bar */}
              <div className="p-3 md:p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
                <div className="relative flex items-center">
                  <input
                    type="text"
                    placeholder={
                      step === STEP.BIRTH
                        ? t("fengShuiChat.birthPlaceholder")
                        : t("fengShuiChat.answerPlaceholder")
                    }
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-indigo-500/40 rounded-xl px-4 py-3 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-colors pr-12"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={loading || !input.trim()}
                    aria-label={t("fengShuiChat.sendAria")}
                    className="absolute right-1.5 size-9 flex items-center justify-center bg-indigo-600 text-white rounded-lg shadow-sm hover:bg-indigo-700 active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
                  >
                    <FiSend className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="text-[10px] font-medium text-slate-400 dark:text-slate-500 uppercase text-center mt-2 tracking-wider">
                  {t("fengShuiChat.poweredBy")}
                </p>
              </div>
                  </Motion.div>
                </RadixDialog.Content>
              </div>
            </RadixDialog.Portal>
          )}
        </AnimatePresence>
      </RadixDialog.Root>
    </>
  );
};

export default FengShuiChat;
