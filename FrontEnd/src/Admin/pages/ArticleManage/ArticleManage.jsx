import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import { FileText, Plus, Pencil, Trash2, RefreshCw, Search, Eye } from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { Modal, Button } from "../../../components/ui";
import { ModalGuideBanner, FieldMeta } from "../../../components/shared/ModalFieldHelpers";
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
    placeholderData: keepPreviousData,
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
    onSuccess: (res) => {
      const saved = res?.data ?? res;
      showSuccessToast(t("articles.saveSuccess", "Đã lưu bài viết."));
      if (saved && typeof saved === "object" && saved.id) {
        queryClient.setQueriesData({ queryKey: ["admin-articles"] }, (old) => {
          if (!old || !Array.isArray(old.items)) return old;
          const nextItems = editingId
            ? old.items.map((a) => (a.id === saved.id ? { ...a, ...saved } : a))
            : [saved, ...old.items];
          return { ...old, items: nextItems };
        });
      }
      setModalOpen(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
    },
    onError: () => showErrorToast(t("articles.saveError", "Không thể lưu bài viết.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteArticleApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("articles.deleteSuccess", "Đã xóa bài viết."));
      queryClient.setQueriesData({ queryKey: ["admin-articles"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((a) => a.id !== id) };
      });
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
            {isFetching ? t("commonActions.loading") : t("commonActions.refresh")}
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? t("articles.editTitle", "Chỉnh sửa bài viết") : t("articles.newTitle", "Tạo bài viết mới")}
        subtitle="Quản lý bài viết tin tức, đánh giá và cẩm nang hiển thị trên Tech Hub."
        size="2xl"
        loading={saveMutation.isPending}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              {t("attributes.cancel", "Hủy")}
            </Button>
            <Button type="submit" form="article-manage-form" loading={saveMutation.isPending}>
              {t("attributes.save", "Lưu")}
            </Button>
          </>
        }
      >
        <form
          id="article-manage-form"
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-3"
        >
          <ModalGuideBanner>
            Nên đặt tiêu đề ngắn gọn (50–70 ký tự) để tối ưu SEO. Chọn <strong>draft</strong> để lưu nháp, <strong>published</strong> để xuất bản ngay ra Tech Hub.
          </ModalGuideBanner>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              {t("articles.colTitle", "Tiêu đề")} <span className="text-rose-500">*</span>
            </label>
            <input
              required
              minLength={5}
              maxLength={200}
              placeholder="VD: Top 5 laptop gaming đáng mua nhất 2026"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="5–200 ký tự." value={form.title} minLength={5} maxLength={200} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                Slug URL (tùy chọn)
              </label>
              <input
                placeholder="top-5-laptop-gaming-2026"
                maxLength={200}
                pattern="^[a-z0-9-]*$"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
              <FieldMeta helperText="Chữ thường, số và dấu gạch ngang (-)." value={form.slug} maxLength={200} />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                Trạng thái xuất bản
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
              >
                <option value="draft">Bản nháp (draft)</option>
                <option value="published">Xuất bản (published)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Tóm tắt ngắn (SEO description)
            </label>
            <textarea
              rows={2}
              maxLength={500}
              placeholder={t("articles.summary", "Tóm tắt nội dung chính hiển thị ngoài danh sách...")}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="Khuyến nghị 120–160 ký tự cho thẻ meta SEO." value={form.summary} maxLength={500} />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
              Nội dung bài viết <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              minLength={20}
              maxLength={20000}
              rows={6}
              placeholder={t("articles.content", "Nhập nội dung chi tiết bài viết...")}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
            <FieldMeta helperText="Tối thiểu 20 ký tự." value={form.content} minLength={20} maxLength={20000} />
          </div>
        </form>
      </Modal>
    </AdminPageShell>
  );
};

export default ArticleManage;
