import { Trash2 as FiTrash2, User as FiUser, Calendar as FiCalendar, CornerDownRight as FiCornerDownRight, Send as FiSend, Filter as FiFilter, RefreshCw as FiRefreshCw, MessageSquare as FiMessageSquare, Eye as FiEye, EyeOff as FiEyeOff, Star as FaStar } from "lucide-react";
import React, { useState, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await getAllReviewsApi(
        page,
        10,
        filters.rating,
        filters.status,
      );
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Không thể tải bình luận");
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
  const loading = reviewsQuery.isLoading || reviewsQuery.isFetching;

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
        showSuccessToast("Đã xóa bình luận");
      } else if (deleteModal.isOpen("delete-reply")) {
        const { replyId } = deleteModal.payload;
        const res = await deleteReplyApi(replyId);
        if (res.errCode === 0) {
          fetchReviews();
          deleteModal.close();
          showSuccessToast("Đã xóa phản hồi");
        } else {
          showErrorToast(res?.errMessage || "Xóa phản hồi thất bại");
        }
      }
    } catch (e) {
      showErrorToast(e, "Xóa thất bại");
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
          nextApproved ? "Đã duyệt hiển thị đánh giá" : "Đã ẩn đánh giá",
        );
      } else {
        showErrorToast(
          res?.errMessage || "Không thể cập nhật trạng thái đánh giá",
        );
      }
    } catch (e) {
      showErrorToast(e, "Cập nhật trạng thái đánh giá thất bại");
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
        showSuccessToast("Đã phản hồi");
      } else {
        showErrorToast(res?.errMessage || "Phản hồi thất bại");
      }
    } catch (e) {
      showErrorToast(e, "Phản hồi thất bại");
    }
  };

  return (
    <AdminPageShell
      title={
        <span className="flex items-center gap-2.5">
          <span className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <FiMessageSquare className="size-4.5" />
          </span>
          <span>Quản lý đánh giá</span>
        </span>
      }
      subtitle="Lắng nghe khách hàng & Phản hồi cộng đồng"
      className="max-w-[1200px] mx-auto"
    >
      {/* Filter Bar */}
      <div className="bg-white dark:bg-dark-surface p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-dark-border shadow-xs grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2 px-4 h-11 sm:h-12 bg-slate-50 dark:bg-dark-bg border border-slate-100 dark:border-dark-border rounded-2xl">
          <FiFilter className="size-4 text-slate-400 dark:text-dark-text-secondary shrink-0" />
          <select
            className="w-full sm:w-auto bg-transparent border-none text-xs font-black uppercase tracking-widest outline-none appearance-none pr-6 dark:text-white"
            value={filters.rating}
            onChange={(e) => {
              setFilters((p) => ({ ...p, rating: e.target.value }));
              setPage(1);
            }}
          >
            <option value="" className="dark:bg-dark-surface">
              Lọc theo sao
            </option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r} className="dark:bg-dark-surface">
                {r} Sao
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 px-4 h-11 sm:h-12 bg-slate-50 dark:bg-dark-bg border border-slate-100 dark:border-dark-border rounded-2xl">
          <select
            className="w-full sm:w-auto bg-transparent border-none text-xs font-black uppercase tracking-widest outline-none appearance-none pr-6 dark:text-white"
            value={filters.status}
            onChange={(e) => {
              setFilters((p) => ({ ...p, status: e.target.value }));
              setPage(1);
            }}
          >
            <option value="" className="dark:bg-dark-surface">
              Trạng thái
            </option>
            <option value="approved" className="dark:bg-dark-surface">
              Đã duyệt
            </option>
            <option value="pending" className="dark:bg-dark-surface">
              Chờ duyệt
            </option>
          </select>
        </div>

        <button
          onClick={() => {
            setFilters({ rating: "", status: "" });
            setPage(1);
          }}
          className="h-12 px-6 bg-slate-100 dark:bg-dark-bg text-slate-500 dark:text-dark-text-secondary rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-800 transition-all border border-transparent dark:border-dark-border"
        >
          Reset
        </button>
      </div>

      {/* Review List */}
      <div className="space-y-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <FiRefreshCw className="size-10 text-primary/20 animate-spin mb-4" />
            <p className="text-[10px] font-black text-slate-400 dark:text-dark-text-secondary uppercase tracking-widest">
              Đang tải đánh giá...
            </p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border p-12 text-center shadow-xs">
            <p className="text-slate-400 dark:text-dark-text-secondary font-bold">
              Chưa có đánh giá nào phù hợp với bộ lọc.
            </p>
          </div>
        ) : (
          reviews.map((review) => (
            <Motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={review.id}
              className="bg-white dark:bg-dark-surface rounded-2xl border border-slate-200/80 dark:border-dark-border shadow-xs overflow-hidden group"
            >
              <div className="p-4 sm:p-6">
                {/* Header Info */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <div className="size-10 sm:size-12 rounded-2xl bg-slate-100 dark:bg-dark-bg flex items-center justify-center text-slate-400 dark:text-dark-text-secondary group-hover:bg-primary/5 transition-colors border border-transparent dark:border-dark-border shrink-0">
                      <FiUser size={20} />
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
                      {review.isApproved !== false ? "Đang hiển thị" : "Đã ẩn"}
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
                          ? "Ẩn đánh giá"
                          : "Duyệt hiển thị"
                      }
                      aria-label={
                        review.isApproved !== false
                          ? "Ẩn đánh giá"
                          : "Duyệt hiển thị"
                      }
                      className={`size-10 rounded-xl flex items-center justify-center transition-all shadow-sm border cursor-pointer ${
                        review.isApproved !== false
                          ? "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/30 hover:bg-amber-500 hover:text-white"
                          : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/30 hover:bg-emerald-500 hover:text-white"
                      }`}
                    >
                      {review.isApproved !== false ? (
                        <FiEyeOff size={16} />
                      ) : (
                        <FiEye size={16} />
                      )}
                    </button>
                    <button
                      type="button" onClick={() => deleteModal.open("delete-review", review)}
                      title="Xóa đánh giá"
                      aria-label="Xóa đánh giá"
                      className="size-10 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-500 dark:text-rose-400 flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-sm border border-rose-100 dark:border-rose-900/30 cursor-pointer"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Comment Content */}
                <div className="mb-6 p-4 bg-slate-50/50 dark:bg-dark-bg/50 rounded-2xl border border-slate-100 dark:border-dark-border text-slate-600 dark:text-slate-300 text-sm leading-relaxed font-medium break-words [overflow-wrap:anywhere]">
                  {review.comment}
                </div>

                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 dark:text-dark-text-secondary uppercase tracking-[0.2em] mb-8">
                  <FiCalendar />
                  {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                </div>

                {/* Replies Area */}
                <div className="space-y-4 ml-2 sm:ml-6 border-l-2 border-slate-100 dark:border-dark-border pl-3 sm:pl-6">
                  {(replies[review.id] || []).map((rep) => (
                    <div
                      key={rep.id}
                      className="bg-slate-50/30 dark:bg-dark-bg/20 p-4 rounded-2xl relative group/reply border border-transparent dark:border-dark-border/30"
                    >
                      <FiCornerDownRight className="absolute -left-8 top-5 text-slate-200 dark:text-slate-700" />
                      <div className="flex justify-between items-start gap-4 min-w-0">
                        <p className="text-sm text-slate-600 dark:text-slate-300 min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                          <span className="font-black text-slate-900 dark:text-white mr-2 uppercase text-[10px] tracking-widest bg-slate-100 dark:bg-dark-bg px-2 py-0.5 rounded border border-transparent dark:border-dark-border">
                            Admin
                          </span>
                          {rep.comment}
                        </p>
                        <button
                          type="button" aria-label="Xóa phản hồi" onClick={() => deleteModal.open("delete-reply", { reviewId: review.id, replyId: rep.id })}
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
                              "Cảm ơn quý khách đã tin tưởng và ủng hộ TIENTECH! Chúc bạn có trải nghiệm sản phẩm tuyệt vời.",
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 rounded-lg hover:bg-indigo-500 hover:text-white transition border border-indigo-100 dark:border-indigo-900/30"
                      >
                        Lịch sự & Cảm ơn
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyInputs((prev) => ({
                            ...prev,
                            [review.id]:
                              "TIENTECH xin cảm ơn bạn rất nhiều! Rất hân hạnh được phục vụ bạn trong các đơn hàng tiếp theo.",
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300 rounded-lg hover:bg-emerald-500 hover:text-white transition border border-emerald-100 dark:border-emerald-900/30"
                      >
                        Thân thiện & Tích cực
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyInputs((prev) => ({
                            ...prev,
                            [review.id]:
                              "TIENTECH chân thành xin lỗi vì trải nghiệm chưa hoàn hảo. Bộ phận CSKH đã ghi nhận và sẽ liên hệ hỗ trợ bạn ngay!",
                          }))
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-300 rounded-lg hover:bg-amber-500 hover:text-white transition border border-amber-100 dark:border-amber-900/30"
                      >
                        Hỗ trợ & Xin lỗi
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Nhập phản hồi hệ thống (hoặc chọn gợi ý AI)..."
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
                        aria-label="Gửi phản hồi"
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
        title={deleteModal.isOpen("delete-reply") ? "Xóa phản hồi?" : "Xóa đánh giá?"}
        message={
          deleteModal.isOpen("delete-reply")
            ? "Phản hồi của quản trị viên sẽ bị xóa khỏi đánh giá này."
            : "Hành động này không thể hoàn tác. Toàn bộ nội dung đánh giá và phản hồi sẽ biến mất."
        }
        confirmText="Đồng ý xóa"
        variant="danger"
        loading={deleting}
        icon={FiTrash2}
      />
    </AdminPageShell>
  );
};

export default ReviewPage;
