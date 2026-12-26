import { useTranslation } from "react-i18next";
import { Star as FaStar, CheckCircle2 as FaCheckCircle, ThumbsUp as FaThumbsUp, ThumbsUp as FiThumbsUp, MessageSquare as FiMessageSquare, X as FiX, Send as FiSend, Search as FiSearch } from "lucide-react";
import React, { memo, useState } from "react";
import { Dialog as RadixDialog } from "radix-ui";
import ReplyItem from "./ReplyItem";
import { toggleLikeReviewApi } from "../../api/reviewApi";
import { createReplyApi } from "../../api/reviewReplyApi";
import {
  showErrorToast,
  showSuccessToast,
  showWarningToast,
} from "../../utils/toastHelper";

/**
 * ReviewItem Component - Enhanced Version
 * Hiển thị từng đánh giá của người dùng với tính năng xem ảnh phóng to, thích và phản hồi.
 */
const ReviewItem = ({ review, user }) => {
  const { t, i18n } = useTranslation("catalog");
  const [likes, setLikes] = useState(review.likes || 0);
  const [isLiked, setIsLiked] = useState(review.isLiked || false);
  const [isLiking, setIsLiking] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState(review.replies || []);
  const [replyText, setReplyText] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);

  const handleLike = async () => {
    if (!user) {
      return showWarningToast(t("reviews.loginToLike"));
    }
    if (isLiking) return;
    setIsLiking(true);
    try {
      const res = await toggleLikeReviewApi(review.id);
      if (res.errCode === 0) {
        setLikes(res.data.likes);
        setIsLiked(res.data.isLiked);
      } else {
        showErrorToast(res.errMessage, t("reviews.likeError"));
      }
    } catch (error) {
      console.error(error);
      showErrorToast(error, t("reviews.serverError"));
    } finally {
      setIsLiking(false);
    }
  };

  const handleAddReply = async (e) => {
    e.preventDefault();
    if (!user) return showWarningToast(t("reviews.loginToReply"));
    if (!replyText.trim()) return;

    setSubmittingReply(true);
    try {
      const res = await createReplyApi({
        reviewId: review.id,
        comment: replyText.trim(),
      });
      if (res.errCode === 0) {
        setReplies((prev) => [...prev, res.data]);
        setReplyText("");
        showSuccessToast(t("reviews.replySuccess"));
      } else {
        showErrorToast(res.errMessage, t("reviews.replyError"));
      }
    } catch (error) {
      console.error("Error creating reply:", error);
      showErrorToast(error, t("reviews.replyFailed"));
    } finally {
      setSubmittingReply(false);
    }
  };

  return (
    <div className="py-8 border-b border-slate-50 dark:border-dark-border last:border-0 group transition-colors">
      <div className="flex gap-5 md:gap-6">
        {/* Avatar Cluster */}
        <div className="hidden sm:flex flex-col items-center gap-2">
          <div className="size-12 rounded-2xl bg-slate-100 dark:bg-dark-bg flex items-center justify-center text-primary font-black text-sm shadow-sm border-2 border-white dark:border-dark-border overflow-hidden">
            {review.user?.avatar ? (
              <img
                src={review.user.avatar}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              review.user?.username?.[0].toUpperCase() || "U"
            )}
          </div>
          {review.isVerified && (
            <div className="flex items-center gap-1 text-[8px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full uppercase tracking-tight border border-emerald-200/50">
              <FaCheckCircle size={9} /> {t("reviews.verifiedBuyer")}
            </div>
          )}
        </div>

        {/* Content Cluster */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {review.user?.username || t("reviews.anonymousUser")}
                </h4>
                {review.isVerified && (
                  <div className="sm:hidden flex items-center gap-1 text-[8px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full uppercase border border-emerald-200/50">
                    <FaCheckCircle size={9} /> {t("reviews.verifiedBuyer")}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div
                  className="flex text-amber-400 gap-0.5"
                  aria-label={t("reviews.ratingItemAria", { rating: review.rating })}
                >
                  {[1, 2, 3, 4, 5].map((s) => (
                    <FaStar
                      key={s}
                      size={14}
                      strokeWidth={1.75}
                      className={
                        s <= review.rating
                          ? "text-amber-400 fill-amber-400"
                          : "text-slate-300 dark:text-slate-600 fill-slate-100 dark:fill-slate-800/70"
                      }
                    />
                  ))}
                </div>
                <span className="text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest">
                  {new Date(review.createdAt).toLocaleDateString(i18n.language === "en" ? "en-US" : "vi-VN")}
                </span>
              </div>
            </div>
          </div>

          <div className="relative min-w-0">
            <p className="text-sm text-slate-700 dark:text-dark-text-primary leading-relaxed mb-4 font-normal break-words [overflow-wrap:anywhere]">
              {review.comment}
            </p>

            {/* Review Images */}
            {review.images && review.images.length > 0 && (
              <div className="flex flex-wrap gap-2.5 mb-6">
                {review.images.map((img) => (
                  <div
                    key={img.id}
                    onClick={() => setSelectedImage(img.imageUrl)}
                    className="size-20 rounded-2xl overflow-hidden border border-slate-200 dark:border-dark-border shadow-sm cursor-zoom-in hover:scale-105 hover:shadow-md transition-all duration-300 relative group/img"
                  >
                    <img
                      src={img.imageUrl}
                      alt="review attachment"
                      className="w-full h-full object-cover dark:mix-blend-normal"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                      <FiSearch className="size-4" aria-hidden="true" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-5">
              <button
                onClick={handleLike}
                disabled={isLiking}
                className={`flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest transition-colors group/btn disabled:opacity-50 cursor-pointer ${
                  isLiked
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-400 dark:text-dark-text-secondary hover:text-primary dark:hover:text-brand"
                }`}
              >
                <span
                  className={`size-8 flex items-center justify-center rounded-xl transition-all ${
                    isLiked
                      ? "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                      : "bg-slate-50 dark:bg-dark-bg group-hover/btn:bg-primary/5 dark:group-hover/btn:bg-brand/10"
                  }`}
                >
                  {isLiked ? (
                    <FaThumbsUp
                      size={14}
                      className={isLiking ? "animate-bounce" : ""}
                    />
                  ) : (
                    <FiThumbsUp
                      size={14}
                      className={isLiking ? "animate-bounce" : ""}
                    />
                  )}
                </span>
                {t("reviews.helpful", { count: likes })}
              </button>

              <button
                onClick={() => setShowReplies(!showReplies)}
                className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-dark-text-secondary hover:text-primary dark:hover:text-brand transition-colors group/btn cursor-pointer"
              >
                <span className="size-8 flex items-center justify-center bg-slate-50 dark:bg-dark-bg rounded-xl group-hover/btn:bg-primary/5 dark:group-hover/btn:bg-brand/10 transition-all">
                  <FiMessageSquare size={14} />
                </span>
                {t("reviews.replyCount", { count: replies.length })}
              </button>
            </div>
          </div>

          {/* Reply Section */}
          {(showReplies || replies.length > 0) && (
            <div className="mt-5 space-y-3 ps-4 border-l-2 border-slate-100 dark:border-dark-border">
              {replies.map((rep) => (
                <ReplyItem key={rep.id} reply={rep} user={user} />
              ))}

              {showReplies && (
                <form
                  onSubmit={handleAddReply}
                  className="pt-2 flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder={t("reviews.replyPlaceholder")}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="flex-1 h-10 px-4 bg-slate-50 dark:bg-dark-bg border border-slate-200 dark:border-dark-border rounded-xl text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-primary/50 transition"
                  />
                  <button
                    type="submit"
                    disabled={submittingReply || !replyText.trim()}
                    className="h-10 px-4 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <FiSend size={12} />
                    <span>{t("reviews.send")}</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Review Image */}
      <RadixDialog.Root open={Boolean(selectedImage)} onOpenChange={(open) => { if (!open) setSelectedImage(null); }}>
        {selectedImage && (
          <RadixDialog.Portal>
            <RadixDialog.Overlay
              className="fixed inset-0 z-[99998] bg-black/85"
              onClick={() => setSelectedImage(null)}
            />
            <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 pointer-events-none">
              <RadixDialog.Content
                aria-modal="true"
                aria-label="Review Full Preview"
                className="pointer-events-auto relative max-w-4xl max-h-[90dvh] bg-transparent rounded-[var(--radius-lg)] overflow-hidden focus:outline-none"
              >
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  aria-label={t("reviews.close")}
                  className="absolute top-4 right-4 z-[100000] size-10 bg-black/75 hover:bg-black text-white rounded-full flex items-center justify-center transition-colors cursor-pointer border border-white/20"
                  title={t("reviews.close")}
                >
                  <FiX size={20} />
                </button>
                <img
                  src={selectedImage}
                  alt="Review Full Preview"
                  className="max-w-full max-h-[85dvh] object-contain rounded-[var(--radius-lg)] border border-white/20 shadow-2xl"
                />
              </RadixDialog.Content>
            </div>
          </RadixDialog.Portal>
        )}
      </RadixDialog.Root>
    </div>
  );
};

export default memo(ReviewItem);
