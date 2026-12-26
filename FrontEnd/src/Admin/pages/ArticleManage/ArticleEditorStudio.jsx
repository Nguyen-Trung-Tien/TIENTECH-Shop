import React, { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Save,
  Send,
  Sparkles,
  Wand2,
  Image as ImageIcon,
  Upload,
  X,
  Heading2,
  Heading3,
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Code2,
  Link2,
  Columns2,
  Eye,
  FileEdit,
  Clock,
  Lock,
  Unlock,
  Globe,
  Loader2,
  Tag,
} from "lucide-react";
import {
  ARTICLE_CATEGORIES,
  estimateReadingTime,
  generateSlug,
  renderArticleMarkdown,
} from "../../../utils/articleMarkdown";
import {
  uploadArticleImageApi,
  aiAssistArticleApi,
} from "../../../features/tech-hub/articleApi";
import { showSuccessToast, showErrorToast } from "../../../utils/toastHelper";

const ArticleEditorStudio = ({
  initialForm,
  editingId,
  isSaving,
  onSave,
  onCancel,
}) => {
  const { t } = useTranslation("admin");
  const [form, setForm] = useState(initialForm);
  const [viewMode, setViewMode] = useState("split"); // "write" | "split" | "preview"
  const [slugLocked, setSlugLocked] = useState(Boolean(editingId));
  const [tagInput, setTagInput] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [aiLoadingMode, setAiLoadingMode] = useState(null);

  const textareaRef = useRef(null);
  const coverInputRef = useRef(null);
  const inlineImgInputRef = useRef(null);

  const readingStats = useMemo(
    () => estimateReadingTime(form.content),
    [form.content],
  );

  const previewHtml = useMemo(
    () => renderArticleMarkdown(form.content),
    [form.content],
  );

  const handleTitleChange = (val) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugLocked ? prev.slug : generateSlug(val),
    }));
  };

  const insertMarkdown = (before, after = "", placeholder = "") => {
    const el = textareaRef.current;
    const current = form.content || "";
    if (!el) {
      setForm((prev) => ({
        ...prev,
        content: `${current}${before}${placeholder}${after}`,
      }));
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || placeholder;
    const next =
      current.slice(0, start) + before + selected + after + current.slice(end);
    setForm((prev) => ({ ...prev, content: next }));
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingCover(true);
    try {
      const res = await uploadArticleImageApi(file);
      const url = res?.data?.url ?? res?.url;
      if (!url) throw new Error("NO_URL");
      setForm((prev) => ({ ...prev, thumbnail: url }));
      showSuccessToast(t("articles.uploadSuccess"));
    } catch (err) {
      showErrorToast(err, t("articles.uploadError"));
    } finally {
      setUploadingCover(false);
    }
  };

  const handleInlineImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingInline(true);
    try {
      const res = await uploadArticleImageApi(file);
      const url = res?.data?.url ?? res?.url;
      if (!url) throw new Error("NO_URL");
      const altText = file.name.replace(/\.[^/.]+$/, "");
      insertMarkdown(`\n![${altText}](${url})\n`, "", "");
      showSuccessToast(t("articles.uploadSuccess"));
    } catch (err) {
      showErrorToast(err, t("articles.uploadError"));
    } finally {
      setUploadingInline(false);
    }
  };

  const handleAiAssist = async (mode) => {
    if (!form.title.trim() || form.title.trim().length < 3) {
      showErrorToast(t("articles.aiNeedTitle"));
      return;
    }
    if (mode === "seo" && (!form.content || form.content.trim().length < 20)) {
      showErrorToast(t("articles.aiNeedContent"));
      return;
    }
    setAiLoadingMode(mode);
    try {
      const res = await aiAssistArticleApi({
        mode,
        title: form.title.trim(),
        category: form.category,
        content: form.content,
      });
      const data = res?.data ?? res ?? {};
      setForm((prev) => ({
        ...prev,
        content:
          mode === "outline" && data.content
            ? prev.content.trim()
              ? `${prev.content.trim()}\n\n${data.content}`
              : data.content
            : prev.content,
        summary: data.summary || prev.summary,
        metaTitle: data.metaTitle || prev.metaTitle,
        metaDescription: data.metaDescription || prev.metaDescription,
        tags:
          Array.isArray(data.tags) && data.tags.length > 0
            ? Array.from(new Set([...(prev.tags || []), ...data.tags])).slice(0, 10)
            : prev.tags,
      }));
      showSuccessToast(
        mode === "outline"
          ? t("articles.aiOutlineSuccess")
          : t("articles.aiSeoSuccess"),
      );
    } catch (err) {
      showErrorToast(err, t("articles.aiError"));
    } finally {
      setAiLoadingMode(null);
    }
  };

  const addTag = (raw) => {
    const clean = String(raw || "")
      .trim()
      .replace(/^#/, "")
      .slice(0, 40);
    if (!clean) return;
    setForm((prev) => {
      const current = Array.isArray(prev.tags) ? prev.tags : [];
      if (current.includes(clean) || current.length >= 10) return prev;
      return { ...prev, tags: [...current, clean] };
    });
    setTagInput("");
  };

  const removeTag = (tag) => {
    setForm((prev) => ({
      ...prev,
      tags: (prev.tags || []).filter((item) => item !== tag),
    }));
  };

  const handleSubmitStatus = (targetStatus) => {
    if (!form.title.trim() || form.title.trim().length < 3) {
      showErrorToast(t("articles.titleRequiredErr"));
      return;
    }
    if (!form.content.trim() || form.content.trim().length < 10) {
      showErrorToast(t("articles.contentRequiredErr"));
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      slug: (form.slug || generateSlug(form.title)).trim(),
      summary: form.summary?.trim() || null,
      thumbnail: form.thumbnail?.trim() || null,
      metaTitle: form.metaTitle?.trim() || null,
      metaDescription: form.metaDescription?.trim() || null,
      tags: Array.isArray(form.tags) && form.tags.length > 0 ? form.tags : null,
      status: targetStatus,
    });
  };

  const serpTitle = form.metaTitle?.trim() || form.title?.trim() || t("articles.titlePlaceholder");
  const serpDesc =
    form.metaDescription?.trim() ||
    form.summary?.trim() ||
    t("articles.serpFallbackDesc");
  const serpSlug = form.slug?.trim() || generateSlug(form.title) || "bai-viet-moi";

  return (
    <div className="space-y-4">
      {/* Top Sticky Studio Bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)]/95 backdrop-blur">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] hover:border-[var(--adm-accent)] cursor-pointer"
          >
            <ArrowLeft className="size-3.5" />
            <span>{t("articles.backToList")}</span>
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--adm-text-3)] font-mono">
            <span
              className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                form.status === "published"
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              }`}
            >
              {form.status === "published"
                ? t("articles.published")
                : t("articles.draft")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {t("articles.readingStats", {
                words: readingStats.wordCount,
                minutes: readingStats.minutes,
              })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSubmitStatus("draft")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] hover:border-[var(--adm-accent)] disabled:opacity-50 cursor-pointer"
          >
            <Save className="size-4" />
            <span>{t("articles.saveDraftBtn")}</span>
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => handleSubmitStatus("published")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[var(--adm-accent-solid)] text-white hover:bg-[var(--adm-accent-hover)] disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
            <span>
              {editingId && form.status === "published"
                ? t("articles.updatePublishedBtn")
                : t("articles.publishNowBtn")}
            </span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8 cols): Title + Slug + AI Assist + Toolbar + Markdown Editor/Preview */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4 sm:p-5 space-y-3">
            <input
              type="text"
              required
              maxLength={255}
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder={t("articles.titlePlaceholder")}
              className="w-full text-xl sm:text-2xl font-extrabold bg-transparent border-0 border-b border-[var(--adm-border)] pb-2.5 text-[var(--adm-text-1)] placeholder:text-[var(--adm-text-3)] focus:outline-none focus:border-[var(--adm-accent)]"
            />

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-[var(--adm-text-3)]">/tech-hub/</span>
              <input
                type="text"
                value={form.slug}
                readOnly={!slugLocked && !editingId ? false : false}
                disabled={!slugLocked && !form.slug}
                onChange={(e) => {
                  setSlugLocked(true);
                  setForm((prev) => ({ ...prev, slug: e.target.value }));
                }}
                placeholder="auto-generated-slug"
                className="flex-1 min-w-[160px] px-2.5 py-1 rounded-md font-mono text-xs border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (slugLocked) {
                    setSlugLocked(false);
                    setForm((prev) => ({ ...prev, slug: generateSlug(prev.title) }));
                  } else {
                    setSlugLocked(true);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)] cursor-pointer"
                title={slugLocked ? t("articles.unlockSlugHint") : t("articles.lockSlugHint")}
              >
                {slugLocked ? <Lock className="size-3" /> : <Unlock className="size-3" />}
                <span>{slugLocked ? t("articles.slugManual") : t("articles.slugAuto")}</span>
              </button>
            </div>

            {/* AI Gemini Assist Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--adm-border)]">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--adm-text-2)]">
                <Sparkles className="size-3.5 text-[var(--adm-accent)]" />
                <span>{t("articles.aiBarLabel")}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(aiLoadingMode)}
                  onClick={() => handleAiAssist("outline")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/15 disabled:opacity-50 cursor-pointer"
                >
                  {aiLoadingMode === "outline" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="size-3.5" />
                  )}
                  <span>{t("articles.aiOutlineBtn")}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(aiLoadingMode)}
                  onClick={() => handleAiAssist("seo")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/15 disabled:opacity-50 cursor-pointer"
                >
                  {aiLoadingMode === "seo" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  <span>{t("articles.aiSeoBtn")}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Editor + Toolbar + Live Preview Box */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  {
                    icon: Heading2,
                    label: "H2",
                    onClick: () => insertMarkdown("\n## ", "\n", "Tiêu đề mục"),
                  },
                  {
                    icon: Heading3,
                    label: "H3",
                    onClick: () => insertMarkdown("\n### ", "\n", "Tiêu đề phụ"),
                  },
                  {
                    icon: Bold,
                    label: "Bold",
                    onClick: () => insertMarkdown("**", "**", "in đậm"),
                  },
                  {
                    icon: Italic,
                    label: "Italic",
                    onClick: () => insertMarkdown("*", "*", "in nghiêng"),
                  },
                  {
                    icon: List,
                    label: "Bullet List",
                    onClick: () => insertMarkdown("\n- ", "\n", "Nội dung gạch đầu dòng"),
                  },
                  {
                    icon: ListOrdered,
                    label: "Numbered List",
                    onClick: () => insertMarkdown("\n1. ", "\n", "Bước thứ nhất"),
                  },
                  {
                    icon: Quote,
                    label: "Quote",
                    onClick: () => insertMarkdown("\n> ", "\n", "Trích dẫn nổi bật"),
                  },
                  {
                    icon: Code2,
                    label: "Code Block",
                    onClick: () => insertMarkdown("\n```\n", "\n```\n", "// code"),
                  },
                  {
                    icon: Link2,
                    label: "Link",
                    onClick: () => insertMarkdown("[", "](https://)", "Tên liên kết"),
                  },
                ].map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.label}
                      type="button"
                      title={tool.label}
                      aria-label={tool.label}
                      onClick={tool.onClick}
                      className="p-1.5 rounded-md text-[var(--adm-text-2)] hover:bg-[var(--adm-surface-1)] hover:text-[var(--adm-text-1)] cursor-pointer"
                    >
                      <Icon className="size-4" />
                    </button>
                  );
                })}

                <input
                  ref={inlineImgInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleInlineImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingInline}
                  onClick={() => inlineImgInputRef.current?.click()}
                  title={t("articles.insertImageBtn")}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-[var(--adm-accent)] hover:bg-[var(--adm-surface-1)] disabled:opacity-50 cursor-pointer"
                >
                  {uploadingInline ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <ImageIcon className="size-3.5" />
                  )}
                  <span className="hidden sm:inline">{t("articles.insertImageBtn")}</span>
                </button>
              </div>

              {/* Mode Switcher */}
              <div className="flex items-center rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-0.5 text-xs">
                {[
                  { id: "write", icon: FileEdit, label: t("articles.modeWrite") },
                  { id: "split", icon: Columns2, label: t("articles.modeSplit") },
                  { id: "preview", icon: Eye, label: t("articles.modePreview") },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setViewMode(m.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        viewMode === m.id
                          ? "bg-[var(--adm-accent-solid)] text-white"
                          : "text-[var(--adm-text-2)] hover:text-[var(--adm-text-1)]"
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span className="hidden sm:inline">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editor & Live Preview Panes */}
            <div
              className={`grid ${
                viewMode === "split" ? "grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-[var(--adm-border)]" : "grid-cols-1"
              }`}
            >
              {viewMode !== "preview" && (
                <div className="min-w-0">
                  <textarea
                    ref={textareaRef}
                    rows={20}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                    placeholder={t("articles.markdownPlaceholder")}
                    className="w-full min-h-[460px] p-4 text-sm font-mono leading-relaxed bg-transparent text-[var(--adm-text-1)] placeholder:text-[var(--adm-text-3)] focus:outline-none resize-y"
                  />
                </div>
              )}

              {viewMode !== "write" && (
                <div className="min-w-0 p-5 min-h-[460px] max-h-[680px] overflow-y-auto bg-[var(--surface-0)]/50">
                  {form.content?.trim() ? (
                    <div
                      className="space-y-3 break-words"
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                  ) : (
                    <p className="text-xs text-[var(--adm-text-3)] italic">
                      {t("articles.previewEmptyHint")}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Thumbnail + Category + Tags + Summary + SEO SERP Preview */}
        <div className="lg:col-span-4 space-y-4 min-w-0">
          {/* Cover Thumbnail Card */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                {t("articles.thumbnailLabel")}
              </label>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--adm-accent)] hover:underline disabled:opacity-50 cursor-pointer"
              >
                {uploadingCover ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Upload className="size-3.5" />
                )}
                <span>{t("articles.uploadCoverBtn")}</span>
              </button>
            </div>

            {form.thumbnail ? (
              <div className="relative rounded-lg overflow-hidden border border-[var(--adm-border)] aspect-video bg-[var(--adm-surface-2)]">
                <img
                  src={form.thumbnail}
                  alt={form.title || "Article cover"}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, thumbnail: "" }))}
                  aria-label={t("articles.removeCoverAria")}
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/65 text-white hover:bg-black/85 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="w-full aspect-video rounded-lg border-2 border-dashed border-[var(--adm-border)] hover:border-[var(--adm-accent)] flex flex-col items-center justify-center gap-2 text-xs text-[var(--adm-text-3)] transition-colors cursor-pointer"
              >
                {uploadingCover ? (
                  <Loader2 className="size-6 animate-spin text-[var(--adm-accent)]" />
                ) : (
                  <ImageIcon className="size-6" />
                )}
                <span>{t("articles.dropCoverHint")}</span>
              </button>
            )}

            <input
              type="url"
              value={form.thumbnail}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, thumbnail: e.target.value }))
              }
              placeholder={t("articles.thumbnailUrlPlaceholder")}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
            />
          </div>

          {/* Category, Tags & Summary */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4 space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                {t("articles.colCategory")}
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)] dark:[color-scheme:dark]"
              >
                {ARTICLE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {t(c.labelKey, c.fallback)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)] mb-1">
                {t("articles.tagsLabel")}
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {(form.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400"
                  >
                    <Tag className="size-3" />
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="hover:text-rose-500 cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addTag(tagInput);
                  }
                }}
                onBlur={() => tagInput.trim() && addTag(tagInput)}
                placeholder={t("articles.tagsPlaceholder")}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
                  {t("articles.summaryLabel")}
                </label>
                <span className="text-[10px] font-mono text-[var(--adm-text-3)]">
                  {(form.summary || "").length}/500
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={500}
                value={form.summary}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, summary: e.target.value }))
                }
                placeholder={t("articles.summary")}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>
          </div>

          {/* SEO & Live Google SERP Preview */}
          <div className="rounded-xl border border-[var(--adm-border)] bg-[var(--adm-surface-1)] p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--adm-text-2)]">
              <Globe className="size-3.5 text-[var(--adm-accent)]" />
              <span>{t("articles.seoSectionTitle")}</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[var(--adm-text-2)]">
                  Meta Title
                </label>
                <span
                  className={`text-[10px] font-mono ${
                    serpTitle.length > 60 ? "text-amber-500 font-bold" : "text-emerald-500"
                  }`}
                >
                  {serpTitle.length}/60
                </span>
              </div>
              <input
                type="text"
                maxLength={255}
                value={form.metaTitle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, metaTitle: e.target.value }))
                }
                placeholder={t("articles.metaTitlePlaceholder")}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-[var(--adm-text-2)]">
                  Meta Description
                </label>
                <span
                  className={`text-[10px] font-mono ${
                    serpDesc.length > 160 ? "text-amber-500 font-bold" : "text-emerald-500"
                  }`}
                >
                  {serpDesc.length}/160
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={500}
                value={form.metaDescription}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, metaDescription: e.target.value }))
                }
                placeholder={t("articles.metaDescPlaceholder")}
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)] text-[var(--adm-text-1)]"
              />
            </div>

            {/* Google SERP Preview Card */}
            <div className="p-3 rounded-lg border border-[var(--adm-border)] bg-[var(--adm-surface-2)]/60 space-y-1">
              <p className="text-[10px] font-mono text-[var(--adm-text-3)] truncate">
                tientech.vn › tech-hub › {serpSlug}
              </p>
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 line-clamp-1">
                {serpTitle}
              </p>
              <p className="text-xs text-[var(--adm-text-2)] line-clamp-2 leading-relaxed">
                {serpDesc}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticleEditorStudio;
