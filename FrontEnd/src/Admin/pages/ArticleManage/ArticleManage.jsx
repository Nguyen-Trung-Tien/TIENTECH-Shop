import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { FileText, Plus, Pencil, Trash2, RefreshCw, X } from "lucide-react";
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
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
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
    <div className="space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="size-6 text-blue-600 dark:text-blue-400" />
            {t("articles.title", "Quản lý Tech Hub / Bài viết")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t("articles.subtitle", "Đăng tải tin tức công nghệ, hướng dẫn chọn mua và tối ưu SEO.")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => refetch()} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
            <RefreshCw className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_FORM);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            <Plus className="size-4" />
            {t("articles.createBtn", "Tạo bài viết")}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}</div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 p-8 text-center space-y-3">
          <p className="text-sm text-rose-500">{t("articles.loadError", "Không thể tải danh sách bài viết.")}</p>
          <button type="button" onClick={() => refetch()} className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white cursor-pointer">
            {t("articles.retry", "Thử lại")}
          </button>
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <FileText className="size-10 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="text-sm text-slate-500">{t("articles.empty", "Chưa có bài viết nào.")}</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("articles.colTitle", "Tiêu đề")}</th>
                <th className="px-4 py-3">{t("articles.colCategory", "Danh mục")}</th>
                <th className="px-4 py-3">{t("articles.colStatus", "Trạng thái")}</th>
                <th className="px-4 py-3 text-right">{t("articles.colActions", "Thao tác")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {articles.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{a.title}</td>
                  <td className="px-4 py-3 text-slate-500">{a.category}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${a.status === "published" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-amber-500/15 text-amber-600 dark:text-amber-400"}`}>
                      {a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                      <Pencil className="size-4 text-blue-600" />
                    </button>
                    <button type="button" onClick={() => deleteMutation.mutate(a.id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 cursor-pointer">
                      <Trash2 className="size-4 text-rose-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AppPagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        loading={isLoading}
        className="flex items-center justify-center gap-2 mt-4"
      />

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
    </div>
  );
};

export default ArticleManage;
