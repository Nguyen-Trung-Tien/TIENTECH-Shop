import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { m as Motion } from "framer-motion";
import { FADE_UP_VARIANTS } from "../../../styles/motion";
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  Eye,
  ExternalLink,
  CheckCircle2,
  FileEdit,
  Globe,
  EyeOff,
} from "lucide-react";
import AdminPageShell from "../../components/AdminPageShell";
import { useDialog } from "../../../context/useDialog";
import {
  listAdminArticlesApi,
  getAdminArticleOverviewApi,
  createArticleApi,
  updateArticleApi,
  deleteArticleApi,
} from "../../../features/tech-hub/articleApi";
import { ARTICLE_CATEGORIES } from "../../../utils/articleMarkdown";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";
import AppPagination from "../../../components/Pagination/Pagination";
import ArticleEditorStudio from "./ArticleEditorStudio";

const EMPTY_FORM = {
  title: "",
  slug: "",
  category: "news",
  summary: "",
  content: "",
  thumbnail: "",
  tags: [],
  status: "draft",
  metaTitle: "",
  metaDescription: "",
};

const ArticleManage = () => {
  const { t, i18n } = useTranslation("admin");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const queryClient = useQueryClient();
  const { confirm } = useDialog();

  const [mode, setMode] = useState("list"); // "list" | "editor"
  const [editingId, setEditingId] = useState(null);
  const [editorInitialForm, setEditorInitialForm] = useState(EMPTY_FORM);

  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");

  const overviewQuery = useQuery({
    queryKey: ["admin-articles-overview"],
    queryFn: async () => {
      const res = await getAdminArticleOverviewApi();
      return res?.data ?? res ?? {};
    },
  });

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ["admin-articles", page, statusFilter, categoryFilter, search],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = { page, limit: 10 };
      if (statusFilter !== "all") params.status = statusFilter;
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (search.trim()) params.search = search.trim();
      const res = await listAdminArticlesApi(params);
      return {
        items: res?.data?.items ?? res?.items ?? [],
        pagination: res?.data?.pagination ?? res?.pagination ?? { totalPages: 1 },
      };
    },
  });

  const articles = Array.isArray(data?.items) ? data.items : [];
  const totalPages = Math.max(1, Number(data?.pagination?.totalPages) || 1);
  const overview = overviewQuery.data || {};

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-articles"] });
    queryClient.invalidateQueries({ queryKey: ["admin-articles-overview"] });
    queryClient.invalidateQueries({ queryKey: ["public-articles"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? updateArticleApi(editingId, payload) : createArticleApi(payload),
    onSuccess: () => {
      showSuccessToast(t("articles.saveSuccess"));
      invalidateAll();
      setMode("list");
      setEditingId(null);
      setEditorInitialForm(EMPTY_FORM);
    },
    onError: (err) => showErrorToast(err, t("articles.saveError")),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateArticleApi(id, { status }),
    onSuccess: () => {
      showSuccessToast(t("articles.saveSuccess"));
      invalidateAll();
    },
    onError: (err) => showErrorToast(err, t("articles.saveError")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteArticleApi(id),
    onSuccess: (_res, id) => {
      showSuccessToast(t("articles.deleteSuccess"));
      queryClient.setQueriesData({ queryKey: ["admin-articles"] }, (old) => {
        if (!old || !Array.isArray(old.items)) return old;
        return { ...old, items: old.items.filter((a) => a.id !== id) };
      });
      invalidateAll();
    },
    onError: () => showErrorToast(t("articles.deleteError")),
  });

  const handleDeleteArticle = async (article) => {
    await confirm({
      title: t("articles.deleteTitle"),
      message: t("articles.deleteMessage", { title: article.title }),
      confirmText: t("articles.deleteConfirm"),
      variant: "danger",
      onConfirm: () => deleteMutation.mutateAsync(article.id),
    });
  };

  const openCreate = () => {
    setEditingId(null);
    setEditorInitialForm(EMPTY_FORM);
    setMode("editor");
  };

  const openEdit = (article) => {
    setEditingId(article.id);
    setEditorInitialForm({
      title: article.title || "",
      slug: article.slug || "",
      category: article.category || "news",
      summary: article.summary || "",
      content: article.content || "",
      thumbnail: article.thumbnail || "",
      tags: Array.isArray(article.tags) ? article.tags : [],
      status: article.status || "draft",
      metaTitle: article.metaTitle || "",
      metaDescription: article.metaDescription || "",
    });
    setMode("editor");
  };

  const getCategoryLabel = (val) => {
    const found = ARTICLE_CATEGORIES.find((c) => c.value === val);
    return found ? t(found.labelKey, found.fallback) : val;
  };

  if (mode === "editor") {
    return (
      <AdminPageShell
        title={editingId ? t("articles.editTitle") : t("articles.newTitle")}
        subtitle={t("articles.modalSubtitle")}
      >
        <ArticleEditorStudio
          key={editingId || "new"}
          initialForm={editorInitialForm}
          editingId={editingId}
          isSaving={saveMutation.isPending}
          onSave={(payload) => saveMutation.mutate(payload)}
          onCancel={() => {
            setMode("list");
            setEditingId(null);
          }}
        />
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell
      title={t("articles.title")}
      subtitle={t("articles.subtitle")}
      actions={
        <>
          <button
            type="button"
            disabled={isFetching}
            onClick={() => {
              refetch();
              overviewQuery.refetch();
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border border-[var(--adm-border)] bg-[var(--adm-surface-1)] text-[var(--adm-text-1)] hover:bg-[var(--adm-surface-2)] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            {isFetching ? t("commonActions.loading") : t("commonActions.refresh")}
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] cursor-pointer"
          >
            <Plus className="size-4" />
            {t("articles.createBtn")}
          </button>
        </>
      }
      filters={
        <div className="space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
                <span>{t("articles.kpiTotal")}</span>
                <FileText className="size-4 text-[var(--adm-accent)]" />
              </div>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
                {Number(overview.totalCount ?? 0).toLocaleString(numLocale)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
                <span>{t("articles.kpiPublished")}</span>
                <CheckCircle2 className="size-4 text-emerald-500" />
              </div>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
                {Number(overview.publishedCount ?? 0).toLocaleString(numLocale)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
                <span>{t("articles.kpiDraft")}</span>
                <FileEdit className="size-4 text-amber-500" />
              </div>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
                {Number(overview.draftCount ?? 0).toLocaleString(numLocale)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4">
              <div className="flex items-center justify-between text-xs text-[var(--adm-text-3)] mb-1">
                <span>{t("articles.kpiViews")}</span>
                <Eye className="size-4 text-blue-500" />
              </div>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-[var(--adm-text-1)]">
                {Number(overview.totalViews ?? 0).toLocaleString(numLocale)}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[var(--adm-surface-1)] p-3.5 rounded-xl border border-[var(--adm-border)]">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1.5">
                {[
                  { k: "all", label: t("articles.all") },
                  { k: "published", label: t("articles.published") },
                  { k: "draft", label: t("articles.draft") },
                ].map((s) => (
                  <button
                    key={s.k}
                    type="button"
                    onClick={() => {
                      setStatusFilter(s.k);
                      setPage(1);
                    }}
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

              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                aria-label={t("articles.colCategory")}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
              >
                <option value="all">{t("articles.allCategories")}</option>
                {ARTICLE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {t(c.labelKey, c.fallback)}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--adm-text-3)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t("articles.searchPlaceholder")}
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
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
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-[var(--adm-surface-2)] animate-pulse"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-rose-500">{t("articles.loadError")}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
            >
              {t("articles.retry")}
            </button>
          </div>
        ) : articles.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="size-10 mx-auto text-[var(--adm-text-3)]" />
            <p className="text-sm text-[var(--adm-text-2)]">{t("articles.empty")}</p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--adm-accent-solid)] text-white cursor-pointer"
            >
              <Plus className="size-4" />
              {t("articles.createBtn")}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="border-b border-[var(--adm-border)] text-xs uppercase tracking-wider text-[var(--adm-text-3)] bg-[var(--adm-surface-2)]/50">
                <tr>
                  <th className="px-4 py-3">{t("articles.colTitle")}</th>
                  <th className="px-4 py-3">{t("articles.colCategory")}</th>
                  <th className="px-4 py-3">{t("articles.colViews")}</th>
                  <th className="px-4 py-3">{t("articles.colPublished")}</th>
                  <th className="px-4 py-3">{t("articles.colStatus")}</th>
                  <th className="px-4 py-3 text-right">{t("articles.colActions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--adm-border)]">
                {articles.map((a) => {
                  const isPublished = a.status === "published";
                  return (
                    <tr key={a.id} className="hover:bg-[var(--adm-surface-2)]/40">
                      <td className="px-4 py-3 font-medium text-[var(--adm-text-1)]">
                        <div className="flex items-center gap-3 min-w-[240px]">
                          {a.thumbnail ? (
                            <img
                              src={a.thumbnail}
                              alt={a.title}
                              className="size-11 rounded-lg object-cover border border-[var(--adm-border)] shrink-0"
                            />
                          ) : (
                            <div className="size-11 rounded-lg bg-[var(--adm-surface-2)] border border-[var(--adm-border)] flex items-center justify-center text-[var(--adm-text-3)] shrink-0">
                              <FileText className="size-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--adm-text-1)] line-clamp-1">
                              {a.title}
                            </p>
                            <p className="text-[11px] font-mono text-[var(--adm-text-3)] truncate">
                              /{a.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] whitespace-nowrap">
                          {getCategoryLabel(a.category)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--adm-text-2)] tabular-nums">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Eye className="size-3.5 text-[var(--adm-text-3)]" />
                          {Number(a.viewCount || 0).toLocaleString(numLocale)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--adm-text-3)] whitespace-nowrap font-mono">
                        {a.publishedAt
                          ? new Date(a.publishedAt).toLocaleDateString(numLocale)
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                            isPublished
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                          }`}
                        >
                          {isPublished ? t("articles.published") : t("articles.draft")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={toggleStatusMutation.isPending}
                            onClick={() =>
                              toggleStatusMutation.mutate({
                                id: a.id,
                                status: isPublished ? "draft" : "published",
                              })
                            }
                            title={
                              isPublished
                                ? t("articles.unpublishAria")
                                : t("articles.publishAria")
                            }
                            aria-label={
                              isPublished
                                ? t("articles.unpublishAria")
                                : t("articles.publishAria")
                            }
                            className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] cursor-pointer"
                          >
                            {isPublished ? (
                              <EyeOff className="size-4" />
                            ) : (
                              <Globe className="size-4 text-emerald-600" />
                            )}
                          </button>
                          {isPublished && (
                            <a
                              href={`/tech-hub/${a.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={t("articles.viewLiveAria")}
                              aria-label={t("articles.viewLiveAria")}
                              className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] text-[var(--adm-text-2)]"
                            >
                              <ExternalLink className="size-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(a)}
                            className="p-1.5 rounded-lg hover:bg-[var(--adm-surface-2)] cursor-pointer"
                            aria-label={t("articles.editAria")}
                          >
                            <Pencil className="size-4 text-blue-600" />
                          </button>
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDeleteArticle(a)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer"
                            aria-label={t("articles.deleteAria")}
                          >
                            <Trash2 className="size-4 text-rose-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
    </AdminPageShell>
  );
};

export default ArticleManage;
