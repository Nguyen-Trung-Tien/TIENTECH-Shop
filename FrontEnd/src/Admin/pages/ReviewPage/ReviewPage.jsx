import { useTranslation } from "react-i18next";
import { Trash2 as FiTrash2, User as FiUser, Calendar as FiCalendar, CornerDownRight as FiCornerDownRight, Send as FiSend, Filter as FiFilter, RefreshCw as FiRefreshCw, MessageSquare as FiMessageSquare, Eye as FiEye, EyeOff as FiEyeOff, Star as FaStar } from "lucide-react";
import React, { useState, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  deleteReviewApi,
  getAllReviewsApi,
  updateReviewApi,
} from "../../../api/reviewApi";
import { createReplyApi, deleteReplyApi } from "../../../api/reviewReplyApi";
import { showErrorToast, showSuccessToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";
import { m as Motion } from "framer-motion";
import { ConfirmModal } from "../../../components/ui";
import { useModalState } from "../../../features/shared/hooks/useModalState";
import AdminPageShell from "../../components/AdminPageShell";

const ReviewPage = () => {
  const { t, i18n } = useTranslation("admin");
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const deleteModal = useModalState();
  const [deleting, setDeleting] = useState(false);
  const [replyInputs, setReplyInputs] = useState({});

  const filters = useMemo(
    () => ({
      rating: searchParams.get("rating") || "",
      status: searchParams.get("status") || "",
    }),
    [searchParams],
  );
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const setFilters = useCallback(
    (updater) => {
      const next = typeof updater === "function" ? updater(filters) : updater;
      const params = new URLSearchParams(searchParams);
      if (next.rating) params.set("rating", next.rating);
      else params.delete("rating");
      if (next.status) params.set("status", next.status);
      else params.delete("status");
      params.delete("page");
      setSearchParams(params);
    },
    [filters, searchParams, setSearchParams],
  );

  const setPage = useCallback(
    (nextPage) => {
      const params = new URLSearchParams(searchParams);
      if (nextPage <= 1) params.delete("page");
      else params.set("page", String(nextPage));
      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const reviewQueryKey = useMemo(
    () => ["admin", "reviews", page, filters.rating, filters.status],
    [page, filters.rating, filters.status],
  );

  const reviewsQuery = useQuery({
    queryKey: reviewQueryKey,
    staleTime: 30 * 1000, placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await getAllReviewsApi(
        page,
        10,
        filters.rating,
        filters.status,
      );
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || t("reviews.loadError"));
      }
      const items = res?.data || [];
      const pagination = res?.pagination || res?.meta?.pagination || {};
      return {
        items,
        totalPages: pagination.totalPages || 1,
      };
    },
  });

  const reviews = useMemo(
    () => reviewsQuery.data?.items ?? [],
    [reviewsQuery.data?.items],
  );
  const totalPages = reviewsQuery.data?.totalPages ?? 1;
  const loading = reviewsQuery.isLoading;

  const replies = useMemo(() => {
    const map = {};
    reviews.forEach((r) => {
      map[r.id] = Array.isArray(r.replies) ? r.replies : [];
    });
    return map;
  }, [reviews]);

  const fetchReviews = useCallback(() => {
    return queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
  }, [queryClient]);

  const handleConfirmDelete = async () => {
    if (!deleteModal.payload || deleting) return;
    setDeleting(true);
    try {
      if (deleteModal.isOpen("delete-review")) {
        await deleteReviewApi(deleteModal.payload.id);
        deleteModal.close();
        fetchReviews();
        showSuccessToast(t("reviews.deleteCommentSuccess"));
      } else if (deleteModal.isOpen("delete-reply")) {
        const { replyId } = deleteModal.payload;
        const res = await deleteReplyApi(replyId);
        if (res.errCode === 0) {
          fetchReviews();
          deleteModal.close();
          showSuccessToast(t("reviews.deleteReplySuccess"));
        } else {
          showErrorToast(res?.errMessage || t("reviews.deleteReplyFail"));
        }
      }
    } catch (e) {
      showErrorToast(e, t("reviews.deleteFail"));
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleApprove = async (review) => {
    const nextApproved = review.isApproved === false || review.isApproved === 0;
    try {
      const res = await updateReviewApi(review.id, {
        isApproved: nextApproved,
      });
      if (res?.errCode === 0 || res?.success === true) {
        queryClient.setQueryData(reviewQueryKey, (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map((r) =>
              r.id === review.id ? { ...r, isApproved: nextApproved } : r,
            ),
          };
        });
        showSuccessToast(
          nextApproved ? t("reviews.approveSuccess") : t("reviews.hideSuccess"),
        );
      } else {
        showErrorToast(
          res?.errMessage || t("reviews.updateStatusFail"),
        );
      }
    } catch (e) {
      showErrorToast(e, t("reviews.updateStatusErr"));
    }
  };

  const handleCreateReply = async (reviewId) => {
    const content = replyInputs[reviewId]?.trim();
    if (!content) return;
    try {
      const res = await createReplyApi({ reviewId, comment: content });
      if (res.errCode === 0) {
        fetchReviews();
        setReplyInputs((p) => ({ ...p, [reviewId]: "" }));
        showSuccessToast(t("reviews.replySuccess"));
      } else {
        showErrorToast(res?.errMessage || t("reviews.replyFail"));
      }
    } catch (e) {
      showErrorToast(e, t("reviews.replyFail"));
    }
  };

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiMessageSquare className="size-4.5" />
          </span>
          <span>{t("reviews.pageTitle")}</span>
        </span>
      }
      subtitle={t("reviews.pageSubtitle")}
      className="max-w-[1200px] mx-auto"
    >
      {/* Filter Bar */}
      <div className="bg-[var(--surface-1)] p-3 rounded-lg border border-[var(--border-subtle)] grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 px-3 h-9 bg-[var(--surface-0)] border border-[var(--border-subtle)] rounded-md">
          <FiFilter className="size-3.5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          <select
            className="w-full sm:w-auto bg-transparent border-none text-xs font-semibold outline-none appearance-none pr-5 text-[var(--text-primary)]"
            value={filters.rating}
            onChange={(e) => {
              setFilters((p) => ({ ...p, rating: e.target.value }));
              setPage(1);
            }}
          >
            <option value="" className="dark:bg-dark-surface">
              {t("reviews.filterRating")}
            </option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r} className="dark:bg-dark-surface">
                {t("reviews.starOption", { count: r })}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 px-3 h-9 bg-[var(--surface-0)] border border-[var(--border-subtle)] rounded-md">
          <select
            className="w-full sm:w-auto bg-transparent border-none text-xs font-semibold outline-none appearance-none pr-5 text-[var(--text-primary)]"
            value={filters.status}
            onChange={(e) => {
              setFilters((p) => ({ ...p, status: e.target.value }));
              setPage(1);
            }}
          >
            <option value="" className="dark:bg-dark-surface">
              {t("reviews.filterStatus")}
            </option>
            <option value="approved" className="dark:bg-dark-surface">
              {t("reviews.statusApproved")}
            </option>
            <option value="pending" className="dark:bg-dark-surface">
              {t("reviews.statusPending")}
            </option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setFilters({ rating: "", status: "" });
            setPage(1);
          }}
          className="h-9 px-3.5 bg-[var(--surface-2)] text-[var(--text-secondary)] rounded-md text-xs font-semibold hover:text-[var(--text-primary)] transition-colors border border-[var(--border-subtle)] cursor-pointer"
        >
          {t("reviews.resetBtn")}
        </button>
      </div>

      {/* Review List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <FiRefreshCw className="size-7 text-primary/40 animate-spin mb-2.5" aria-hidden="true" />
            <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
              {t("reviews.loadingText")}
            </p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)] p-8 text-center">
            <p className="text-[var(--text-muted)] font-semibold text-sm">
              {t("reviews.emptyText")}
            </p>
          </div>
        ) : (
          reviews.map((review) => (
            <Motion.div
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={review.id}
              className="bg-[var(--surface-1)] rounded-lg border border-[var(--border-subtle)] overflow-hidden group"
            >
              <div className="p-4">
                {/* Header Info */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="size-9 rounded-md bg-[var(--surface-2)] flex items-center justify-center text-[var(--text-muted)] border border-[var(--border-subtle)] shrink-0">
                      <FiUser className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-base font-black text-slate-900 dark:text-white leading-tight mb-1 truncate">
                        {review.user?.username || "Unknown User"}
                      </h4>
                      <p className="text-[10px] font-black text-primary uppercase tracking-widest truncate">
                        {review.product?.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                        review.isApproved !== false
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40"
                          : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40"
                      }`}
                    >
                      {review.isApproved !== false ? t("reviews.visibleBadge") : t("reviews.hiddenBadge")}
                    </span>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <FaStar
                          key={i}
                          className={
                            i < review.rating
                              ? "text-amber-400"
                              : "text-slate-200 dark:text-slate-700"
                          }
                          size={14}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleApprove(review)}
                      title={
                        review.isApproved !== false
                          ? t("reviews.hideAction")
                          : t("reviews.approveAction")
                      }
                      aria-label={
                        review.isApproved !== false
                          ? t("reviews.hideAction")
                          : t("reviews.approveAction")
                      }
                      className={`size-9 rounded-md flex items-center justify-center transition-colors border cursor-pointer ${
                        review.isApproved !== false
                          ? "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-900/30 hover:bg-amber-500 hover:text-white"
                          : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/30 hover:bg-emerald-500 hover:text-white"
                      }`}
                    >
                      {review.isApproved !== false ? (
                        <FiEyeOff className="size-4" />
                      ) : (
                        <FiEye className="size-4" />
                      )}
                    </button>
                    <button
                      type="button" onClick={() => deleteModal.open("delete-review", review)}
                      title={t("reviews.deleteReviewAria")}
                      aria-label={t("reviews.deleteReviewAria")}
                      className="size-9 rounded-md bg-rose-50 dark:bg-rose-900/20 text-rose-500 dark:text-rose-400 flex items-center justify-center hover:bg-rose-500 hover:text-white transition-colors border border-rose-200 dark:border-rose-900/30 cursor-pointer"
                    >
                      <FiTrash2 className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Comment Content */}
                <div className="mb-6 p-4 bg-slate-50/50 dark:bg-dark-bg/50 rounded-2xl border border-slate-100 dark:border-dark-border text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium break-words [overflow-wrap:anywhere]">
                  {review.comment}
                </div>

                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-[0.2em] mb-8">
                  <FiCalendar className="size-3.5 shrink-0" />
                  {new Date(review.createdAt).toLocaleDateString(i18n.language === "en" ? "en-US" : "vi-VN")}
                </div>

                {/* Replies Area */}
                <div className="space-y-4 ml-2 sm:ml-6 border-l-2 border-slate-100 dark:border-dark-border pl-3 sm:pl-6">
                  {(replies[review.id] || []).map((rep) => (
                    <div
                      key={rep.id}
                      className="bg-slate-50/30 dark:bg-dark-bg/20 p-4 rounded-2xl relative group/reply border border-transparent dark:border-dark-border/30"
                    >
                      <FiCornerDownRight className="size-4 absolute -left-8 top-5 text-slate-200 dark:text-slate-700" />
                      <div className="flex justify-between items-start gap-4 min-w-0">
                        <p className="text-sm text-slate-600 dark:text-slate-300 min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                          <span className="font-black text-slate-900 dark:text-white mr-2 uppercase text-[10px] tracking-widest bg-slate-100 dark:bg-dark-bg px-2 py-0.5 rounded border border-transparent dark:border-dark-border">
                            Admin
                          </span>
                          {rep.comment}
                        </p>
                        <button
                          type="button" aria-label={t("reviews.deleteReplyAria")} onClick={() => deleteModal.open("delete-reply", { reviewId: review.id, replyId: rep.id })}
                          className="text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-colors"
                        >
                          <FiTrash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Add Reply Input & AI Suggestions */}
                  <div className="relative pt-2 space-y-2">
                    {/* AI Smart Reply Pills */}
                    <div className="flex items-center gap-1.5 flex-wrap pb-1">
                      <span className="text-[10px] font-extrabold text-indigo-500 uppercase tracking-wider mr-1">
                        AI Quick Reply:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyInputs((prev) => ({
                            ...prev,
                            [review.id]:
                              t("reviews.tplThanksText"),
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 rounded-lg hover:bg-indigo-500 hover:text-white transition border border-indigo-100 dark:border-indigo-900/30"
                      >
                        {t("reviews.tplThanksLabel")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyInputs((prev) => ({
                            ...prev,
                            [review.id]:
                              t("reviews.tplWelcomeText"),
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300 rounded-lg hover:bg-emerald-500 hover:text-white transition border border-emerald-100 dark:border-emerald-900/30"
                      >
                        {t("reviews.tplWelcomeLabel")}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyInputs((prev) => ({
                            ...prev,
                            [review.id]: t("reviews.tplApologyText"),
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-300 rounded-lg hover:bg-amber-500 hover:text-white transition border border-amber-100 dark:border-amber-900/30"
                      >
                        {t("reviews.tplApologyLabel")}
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        placeholder={t("reviews.replyPlaceholder")}
                        value={replyInputs[review.id] || ""}
                        onChange={(e) =>
                          setReplyInputs((prev) => ({
                            ...prev,
                            [review.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) =>
                          e.key === "Enter" && handleCreateReply(review.id)
                        }
                        className="w-full h-12 bg-white dark:bg-dark-bg border border-slate-200 dark:border-dark-border rounded-2xl pl-4 pr-12 text-sm font-bold dark:text-white focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleCreateReply(review.id)}
                        aria-label={t("reviews.sendReplyAria")}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 size-9 sm:size-8 bg-primary text-white rounded-xl flex items-center justify-center hover:bg-slate-800 transition-all shadow-md cursor-pointer"
                      >
                        <FiSend className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Motion.div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="flex justify-center pt-8">
        <AppPagination
          page={page}
          totalPages={totalPages}
          loading={loading}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen("delete-review") || deleteModal.isOpen("delete-reply")}
        onClose={() => !deleting && deleteModal.close()}
        onConfirm={handleConfirmDelete}
        title={deleteModal.isOpen("delete-reply") ? t("reviews.deleteReplyTitle") : t("reviews.deleteReviewTitle")}
        message={
          deleteModal.isOpen("delete-reply")
            ? t("reviews.deleteReplyMsg")
            : t("reviews.deleteReviewMsg")
        }
        confirmText={t("reviews.confirmDelete")}
        variant="danger"
        loading={deleting}
        icon={FiTrash2}
      />
    </AdminPageShell>
  );
};

export default ReviewPage;
