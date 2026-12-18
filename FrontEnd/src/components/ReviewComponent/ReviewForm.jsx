import { useTranslation } from "react-i18next";
import { Star as FaStar, Camera as FaCamera, X as FaTimes, Send } from "lucide-react";
import React, { memo, useState } from "react";
import Button from "../ui/Button";
import { showWarningToast } from "../../utils/toastHelper";

/**
 * ReviewForm Component - Optimized Compact & Tactile Star Rating
 */
const ReviewForm = ({ newReview, setNewReview, onSubmit, loading, compact = false }) => {
  const { t } = useTranslation("catalog");
  const [hover, setHover] = useState(null);
  const previews = newReview.images || [];
  const activeRating = hover ?? newReview.rating;
  const disabled = !newReview.comment.trim() || !newReview.rating || loading;

  const handleStarClick = (star) => {
    setNewReview((prev) => ({ ...prev, rating: star }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length + previews.length > 5) {
      showWarningToast(t("reviews.max5Images"));
      return;
    }

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewReview((prev) => ({
          ...prev,
          images: [...(prev.images || []), reader.result],
        }));
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const removeImage = (index) => {
    setNewReview((prev) => ({
      ...prev,
      images: (prev.images || []).filter((_, i) => i !== index),
    }));
  };

  const ratingLabel =
    activeRating === 1
      ? t("reviews.rating1")
      : activeRating === 2
        ? t("reviews.rating2")
        : activeRating === 3
          ? t("reviews.rating3")
          : activeRating === 4
            ? t("reviews.rating4")
            : activeRating === 5
              ? t("reviews.rating5")
              : "";

  return (
    <div className={compact ? "space-y-4" : "space-y-6"}>
      <div className={`grid grid-cols-1 ${compact ? "gap-4" : "md:grid-cols-12 gap-5"}`}>
        {/* Left: Rating & Comment */}
        <div className={`${compact ? "" : "md:col-span-7"} space-y-4`}>
          {/* Rating Selection */}
          <div className="bg-slate-50/80 dark:bg-dark-bg/70 p-4 rounded-2xl border border-slate-200/70 dark:border-dark-border">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-bold text-slate-600 dark:text-dark-text-secondary uppercase tracking-wider">
                {t("reviews.ratingLabel")} <span className="text-rose-500">*</span>
              </p>
              {activeRating > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[11px] font-bold tabular-nums">
                  <FaStar className="size-3 fill-amber-400 text-amber-400" />
                  {activeRating}/5 — {ratingLabel}
                </span>
              )}
            </div>
            <div
              className="flex items-center gap-2 sm:gap-2.5 justify-center sm:justify-start"
              onMouseLeave={() => setHover(null)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const isSelected = star <= activeRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleStarClick(star)}
                    onMouseEnter={() => setHover(star)}
                    className={`p-1.5 rounded-xl transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isSelected
                        ? "bg-amber-50 dark:bg-amber-950/30 scale-105"
                        : "hover:bg-slate-100 dark:hover:bg-dark-surface hover:scale-105"
                    } active:scale-95`}
                    aria-label={t("reviews.starAria", { star })}
                    aria-pressed={star === newReview.rating}
                  >
                    <FaStar
                      size={compact ? 26 : 30}
                      strokeWidth={1.75}
                      className={`transition-all duration-150 ${
                        isSelected
                          ? "text-amber-400 fill-amber-400 drop-shadow-[0_2px_6px_rgba(251,191,36,0.35)]"
                          : "text-slate-300 dark:text-slate-600 fill-slate-100 dark:fill-slate-800/70"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comment Area */}
          <div className="bg-slate-50/80 dark:bg-dark-bg/70 p-4 rounded-2xl border border-slate-200/70 dark:border-dark-border">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-[11px] font-bold text-slate-600 dark:text-dark-text-secondary uppercase tracking-wider">
                {t("reviews.contentLabel")} <span className="text-rose-500">*</span>
              </p>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {newReview.comment.trim().length}
              </span>
            </div>
            <textarea
              rows={compact ? 3 : 4}
              placeholder={t("reviews.contentPlaceholder")}
              value={newReview.comment}
              onChange={(e) =>
                setNewReview((prev) => ({ ...prev, comment: e.target.value }))
              }
              className="w-full bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border rounded-xl p-3 text-sm focus:border-primary focus:ring-2 focus:ring-primary/15 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600 text-slate-900 dark:text-white resize-y"
            />
          </div>
        </div>

        {/* Right: Photos */}
        <div className={`${compact ? "" : "md:col-span-5"} bg-slate-50/80 dark:bg-dark-bg/70 p-4 rounded-2xl border border-slate-200/70 dark:border-dark-border flex flex-col justify-between gap-3`}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-bold text-slate-600 dark:text-dark-text-secondary uppercase tracking-wider">
                {t("reviews.photosLabel")}
              </p>
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                {previews.length}/5 {t("reviews.max5Hint")}
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-3 gap-2.5">
              {previews.map((preview, index) => (
                <div
                  key={index}
                  className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-dark-border group bg-white dark:bg-dark-surface"
                >
                  <img src={preview} alt="preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Remove photo"
                    className="absolute top-1 right-1 size-6 bg-slate-900/70 hover:bg-rose-500 text-white rounded-lg flex items-center justify-center transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                  >
                    <FaTimes size={12} />
                  </button>
                </div>
              ))}
              {previews.length < 5 && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-dark-border flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-primary hover:bg-primary/5 dark:hover:bg-primary/10 transition-all text-slate-400 dark:text-dark-text-secondary group">
                  <FaCamera size={18} className="group-hover:text-primary transition-colors" />
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 group-hover:text-primary transition-colors text-center px-1">
                    {t("reviews.addPhoto")}
                  </span>
                  <input type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 rounded-xl p-2.5 leading-relaxed">
            {t("reviews.photoNote")}
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          variant="primary"
          size={compact ? "md" : "lg"}
          onClick={onSubmit}
          disabled={disabled}
          loading={loading}
          icon={Send}
          className="w-full sm:w-auto px-8 !rounded-xl font-bold text-xs uppercase tracking-wider shadow-md shadow-primary/20"
        >
          {t("reviews.submitNow")}
        </Button>
      </div>
    </div>
  );
};

export default memo(ReviewForm);
