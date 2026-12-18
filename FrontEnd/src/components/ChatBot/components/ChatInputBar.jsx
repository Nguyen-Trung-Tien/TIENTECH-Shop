import React from "react";
import { useTranslation } from "react-i18next";
import { X, Camera, MicOff, Mic, Send } from "lucide-react";

const ChatInputBar = ({
  input,
  setInput,
  loading,
  isListening,
  attachedImage,
  setAttachedImage,
  inputRef,
  fileInputRef,
  onQuickAction,
  onImageUpload,
  onToggleListening,
  onSubmit,
  isLiveChat = false,
}) => {
  const { t } = useTranslation("common");
  const rawQuickActions = t("chatbot.quickActions", { returnObjects: true });
  const quickActions = Array.isArray(rawQuickActions) ? rawQuickActions : [];
  return (
    <>
      {!isLiveChat && (
        <div className="px-4 py-2.5 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
          {quickActions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onQuickAction(q.replace(/^[^\s]+\s/, ""))}
              className="px-3.5 py-1.5 bg-slate-100 dark:bg-gray-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 border border-slate-200/80 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-800 rounded-full text-[11px] font-bold text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all whitespace-nowrap flex items-center gap-1 active:scale-95 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {attachedImage && (
        <div className="px-4 py-2 bg-blue-50 dark:bg-blue-950/40 border-t border-blue-100 dark:border-blue-900/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src={attachedImage}
              alt="Attached"
              className="size-10 object-cover rounded-lg border border-blue-200 dark:border-blue-800"
            />
            <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
              {t("chatbot.input.attachedImage")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAttachedImage(null)}
            aria-label={t("chatbot.input.removeImageAria")}
            className="p-1 text-gray-400 hover:text-rose-500 rounded-lg transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="p-3 md:p-4 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 shrink-0"
      >
        <div className="relative flex items-center gap-2 min-w-0">
          {!isLiveChat && (
            <>
              <input
                type="file"
                ref={fileInputRef}
                onChange={onImageUpload}
                accept="image/*"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={t("chatbot.input.visualSearchTitle")}
                aria-label={t("chatbot.input.visualSearchTitle")}
                className="size-11 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-gray-800 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                <Camera className="size-5" />
              </button>

              <button
                type="button"
                onClick={onToggleListening}
                title={isListening ? t("chatbot.input.listeningTitle") : t("chatbot.input.voiceTitle")}
                aria-label={isListening ? t("chatbot.input.stopVoiceAria") : t("chatbot.input.voiceTitle")}
                className={`size-11 flex items-center justify-center rounded-xl transition-all cursor-pointer shrink-0 ${
                  isListening
                    ? "bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30"
                    : "text-gray-500 dark:text-gray-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-gray-800"
                }`}
              >
                {isListening ? (
                  <MicOff className="size-5" />
                ) : (
                  <Mic className="size-5" />
                )}
              </button>
            </>
          )}

          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isLiveChat
                ? t("chatbot.input.livePlaceholder")
                : isListening
                  ? t("chatbot.input.listeningPlaceholder")
                  : t("chatbot.input.defaultPlaceholder")
            }
            disabled={loading}
            className={`flex-1 min-w-0 h-11 px-3.5 bg-slate-100 dark:bg-gray-800 border border-transparent rounded-xl text-sm font-medium text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-800 outline-none transition-all placeholder:text-gray-400 ${
              isLiveChat ? "focus:border-emerald-500/50" : "focus:border-blue-500/40"
            }`}
          />

          <button
            type="submit"
            disabled={loading || (!input.trim() && !attachedImage)}
            aria-label={t("chatbot.input.sendAria")}
            className={`size-11 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer ${
              input.trim() || attachedImage
                ? isLiveChat
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30 hover:bg-emerald-700 active:scale-95"
                  : "bg-blue-600 text-white shadow-md shadow-blue-600/30 hover:bg-blue-700 active:scale-95"
                : "bg-gray-100 dark:bg-gray-800 text-gray-300 dark:text-gray-600 cursor-not-allowed"
            }`}
          >
            <Send className="size-4.5" />
          </button>
        </div>
      </form>
    </>
  );
};

export default ChatInputBar;
