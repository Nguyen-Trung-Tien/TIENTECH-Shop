import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { FileText, Plus, Pencil, Trash2, RefreshCw, X, Search, Eye } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { useDialog } from "../../../context/useDialog";
import {
  listAdminArticlesApi,
  createArticleApi,
  updateArticleApi,
  deleteArticleApi,
} from "../../../features/tech-hub/articleApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";

const EMPTY_FORM = {
  title: "",
  slug: "",
  category: "news",
  summary: "",
  content: "",
  thumbnail: "",
  status: "draft",
  metaTitle: "",
  metaDescription: "",
};

const ArticleManage = () => {
  const { t } = useTranslation("admin");
  const queryClient = useQueryClient();
  const { confirm } = useDialog();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-articles", page],
    queryFn: async () => {
      const res = await listAdminArticlesApi({ page, limit: 10 });
      return {
        items: res?.data?.items ?? res?.items ?? [],
        pagination: res?.data?.pagination ?? res?.pagination ?? { totalPages: 1 },
      };
    },
  });

  const articles = Array.isArray(data?.items) ? data.items : [];
  const filteredArticles = articles.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        String(a.title || "").toLowerCase().includes(q) ||
        String(a.slug || "").toLowerCase().includes(q)
      );
    }
    return true;
  });
  const totalPages = Math.max(1, Number(data?.pagination?.totalPages) || 1);

  const saveMutation = useMutation({
    mutationFn: () =>
      editingId ? updateArticleApi(editingId, form) : createArticleApi(form),
    onSuccess: () => {
      showSuccessToast(t("articles.saveSuccess", "Đã lưu bài viết."));
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
    },
    onError: () => showErrorToast(t("articles.saveError", "Không thể lưu bài viết.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteArticleApi(id),
    onSuccess: () => {
      showSuccessToast(t("articles.deleteSuccess", "Đã xóa bài viết."));
      queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
    },
    onError: () => showErrorToast(t("articles.deleteError", "Không thể xóa bài viết.")),
  });

  const handleDeleteArticle = async (article) => {
    await confirm({
      title: "Xóa bài viết?",
      message: `Xác nhận xóa bài viết "${article.title}".`,
      confirmText: "Xóa",
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(article.id),
    });
  };

  const openEdit = (article) => {
    setEditingId(article.id);
    setForm({
      title: article.title || "",
      slug: article.slug || "",
      category: article.category || "news",
      summary: article.summary || "",
      content: article.content || "",
      thumbnail: article.thumbnail || "",
      status: article.status || "draft",
      metaTitle: article.metaTitle || "",
      metaDescription: article.metaDescription || "",
    });
    setModalOpen(true);
  };

  return (
    <AdminPageShell
      title={t("articles.title", "Quản lý Tech Hub / Bài viết")}
      subtitle={t("articles.subtitle", "Đăng tải tin tức công nghệ, hướng dẫn chọn mua, theo dõi lượt xem và tối ưu SEO.")}
      actions={
        <>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? "Đang tải..." : "Làm mới"}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("articles.createBtn", "Tạo bài viết")}
          </button>
        </>
      }
      filters={
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
          <div className="flex gap-1.5">
            {[
              { k: "all", label: "Tất cả" },
              { k: "published", label: "Đã xuất bản" },
              { k: "draft", label: "Bản nháp" },
            ].map((s) => (
              <button
                key={s.k}
                type="button"
                onClick={() => setStatusFilter(s.k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  statusFilter === s.k
                    ? "bg-[var(--adm-accent-solid)] text-white"
                    : "bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiêu đề hoặc slug..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>
        </div>
      }
    >
      <Motion.div
        variants={FADE_UP_VARIANTS}
        initial="hidden"
        animate="visible"
        className="bg-[var(--adm-surface-1)] rounded-xl border border-[var(--adm-border)] overflow-x-clip"
      >
      {isLoading ? (
        <div className="p-6 space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl bg-[var(--adm-surface-2)] animate-pulse" />)}</div>
      ) : isError ? (
        <div className="p-8 text-center space-y-3">
          <p className="text-sm text-rose-500">{t("articles.loadError", "Không thể tải danh sách bài viết.")}</p>
          <button type="button" onClick={() => refetch()} className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer">
            {t("articles.retry", "Thử lại")}
          </button>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <FileText className="size-10 mx-auto text-[var(--adm-text-3)]" />
          <p className="text-sm text-[var(--adm-text-2)]">{t("articles.empty", "Chưa có bài viết nào.")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
              <tr>
                <th className="px-4 py-3">{t("articles.colTitle", "Tiêu đề")}</th>
                <th className="px-4 py-3">{t("articles.colCategory", "Danh mục")}</th>
                <th className="px-4 py-3">Lượt xem</th>
                <th className="px-4 py-3">Xuất bản</th>
                <th className="px-4 py-3">{t("articles.colStatus", "Trạng thái")}</th>
                <th className="px-4 py-3 text-right">{t("articles.colActions", "Thao tác")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--adm-border)]">
              {filteredArticles.map((a) => (
                <tr key={a.id} className="hover:bg-[var(--adm-surface-2)]/40">
                  <td className="px-4 py-3 font-medium text-[var(--adm-text-1)]">
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-[11px] font-mono text-[var(--adm-text-3)]">{a.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-[var(--adm-text-2)]">{a.category}</td>
                  <td className="px-4 py-3 text-xs text-[var(--adm-text-2)] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="size-3.5 text-[var(--adm-text-3)]" />
                      {Number(a.viewCount || 0).toLocaleString("vi-VN")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--adm-text-3)] whitespace-nowrap">
                    {a.publishedAt ? new Date(a.publishedAt).toLocaleDateString("vi-VN") : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${a.status === "published" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}`}>
                      {a.status === "published" ? "Đã xuất bản" : "Bản nháp"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] cursor-pointer" aria-label="Chỉnh sửa bài viết">
                      <Pencil className="size-4 text-blue-600" />
                    </button>
                    <button type="button" disabled={deleteMutation.isPending} onClick={() => handleDeleteArticle(a)} className="p-1.5 rounded-lg hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer" aria-label="Xóa bài viết">
                      <Trash2 className="size-4 text-rose-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="pb-4">
        <AppPagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          loading={isLoading}
          className="flex items-center justify-center gap-2 mt-4"
        />
      </div>
      </Motion.div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? t("articles.editTitle", "Chỉnh sửa bài viết") : t("articles.newTitle", "Tạo bài viết mới")}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate();
              }}
              className="space-y-3"
            >
              <input
                required
                placeholder={t("articles.colTitle", "Tiêu đề")}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="draft">draft</option>
                  <option value="published">published</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder={t("articles.summary", "Tóm tắt ngắn...")}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <textarea
                required
                rows={6}
                placeholder={t("articles.content", "Nội dung bài viết...")}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 cursor-pointer">
                  {t("attributes.cancel", "Hủy")}
                </button>
                <button type="submit" disabled={saveMutation.isPending} className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer">
                  {t("attributes.save", "Lưu")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
};

export default ArticleManage;
