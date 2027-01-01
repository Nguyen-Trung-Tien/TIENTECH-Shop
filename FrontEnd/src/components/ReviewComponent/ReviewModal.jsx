import { useTranslation } from "react-i18next";
import { CheckCircle2 as FiCheckCircle, Star, Package } from "lucide-react";
import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal, Button } from "../ui";
import ReviewForm from "./ReviewForm";
import { createReviewApi, getPendingReviewsApi } from "../../api/reviewApi";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelper";
import UnifiedSpinner from "../Loading/UnifiedSpinner";
import { getProductImage, handleImageError } from "../../utils/imageHelper";

const ReviewModal = ({ isOpen, onClose, order, onReviewSuccess }) => {
  const { t } = useTranslation("catalog");
  const [reviewingProductId, setReviewingProductId] = useState(null);
  const [newReview, setNewReview] = useState({
    rating: 0,
    comment: "",
    images: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [reviewedProductIds, setReviewedProductIds] = useState([]);

  const {
    data: pendingProductIds = null,
    isLoading: loading,
    refetch: refetchPendingProducts,
  } = useQuery({
    queryKey: ["reviews", "pending"],
    queryFn: async () => {
      try {
        const res = await getPendingReviewsApi();
        if (res?.errCode === 0 && Array.isArray(res.data)) {
          return res.data.map((p) => String(p.id));
        }
        return [];
      } catch (error) {
        console.error("Error fetching pending products:", error);
        return null;
      }
    },
    enabled: Boolean(isOpen),
    staleTime: 0,
    retry: false,
  });

  useEffect(() => {
    if (isOpen) {
      setReviewingProductId(null);
      setNewReview({ rating: 0, comment: "", images: [] });
    }
  }, [isOpen]);

  const handleOpenForm = (productId) => {
    setReviewingProductId(productId);
    setNewReview({ rating: 0, comment: "", images: [] });
  };

  const handleSubmit = async () => {
    if (submitting || !reviewingProductId) return;
    setSubmitting(true);
    try {
      const res = await createReviewApi({
        productId: reviewingProductId,
        ...newReview,
      });
      if (res.errCode === 0) {
        showSuccessToast(t("reviews.submitSuccess"));
        setReviewedProductIds((prev) => [...prev, String(reviewingProductId)]);
        setReviewingProductId(null);
        refetchPendingProducts();
        if (onReviewSuccess) onReviewSuccess();
      } else {
        showErrorToast(res.errMessage, t("reviews.submitError"));
      }
    } catch (error) {
      console.error("Review submission error:", error);
      showErrorToast(error, t("reviews.submitFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!order) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("reviews.modalTitle", { code: order.orderCode || order.id })}
      subtitle={t("reviews.intro")}
      size="lg"
      loading={submitting}
      loadingMessage={t("reviews.submittingMessage")}
      footer={
        <div className="flex justify-end w-full">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            {t("reviews.closeBtn")}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {loading && pendingProductIds === null ? (
          <div className="py-10 text-center flex flex-col items-center justify-center gap-3">
            <UnifiedSpinner size="md" variant="primary" />
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">
              {t("reviews.loadingItems")}
            </p>
          </div>
        ) : (
          order.orderItems?.map((item) => {
            const rawProductId = item.productId || item.product?.id;
            const productId = rawProductId ? String(rawProductId) : null;
            const imgSrc = getProductImage(item.product?.image || item.image);

            const isReviewed = productId
              ? reviewedProductIds.includes(productId) ||
                (pendingProductIds !== null && !pendingProductIds.includes(productId))
              : true;

            const isCurrent =
              reviewingProductId !== null &&
              productId !== null &&
              String(reviewingProductId) === productId;

            return (
              <div
                key={item.id}
                className={`rounded-2xl p-4 border transition-all ${
                  isCurrent
                    ? "bg-white dark:bg-dark-surface border-primary/40 ring-2 ring-primary/10 shadow-sm"
                    : "bg-slate-50/70 dark:bg-dark-bg/50 border-slate-200/70 dark:border-dark-border hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="size-14 sm:size-16 bg-white dark:bg-dark-surface rounded-xl border border-slate-200/70 dark:border-dark-border p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.productName || ""}
                          onError={handleImageError}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Package className="size-6 text-slate-300 dark:text-slate-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                        {item.productName}
                      </h4>
                      <div className="flex items-center gap-2 flex-wrap mt-1">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-dark-text-secondary">
                          {t("reviews.qtyLabel", { qty: item.quantity })}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">/</span>
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {t("reviews.deliveredSuccess")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end shrink-0">
                    {isReviewed ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-xs bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40">
                        <FiCheckCircle className="size-3.5" />
                        {t("reviews.reviewed")}
                      </span>
                    ) : !isCurrent ? (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={Star}
                        className="!rounded-xl font-bold px-4"
                        onClick={() => handleOpenForm(productId)}
                      >
                        {t("reviews.reviewBtn")}
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setReviewingProductId(null)}
                        className="text-slate-500 hover:text-rose-500"
                      >
                        {t("reviews.cancelBtn")}
                      </Button>
                    )}
                  </div>
                </div>

                {isCurrent && (
                  <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-dark-border">
                    <ReviewForm
                      newReview={newReview}
                      setNewReview={setNewReview}
                      onSubmit={handleSubmit}
                      loading={submitting}
                      compact
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
};

export default ReviewModal;
