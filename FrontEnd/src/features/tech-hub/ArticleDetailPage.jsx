import React, { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  Cpu,
  ArrowRight,
  Eye,
  Share2,
  Check,
  ArrowUpRight,
  User,
  Tag,
  ListTree,
} from "lucide-react";
import { getArticleBySlugApi } from "./articleApi";
import { TECH_ARTICLES } from "./techArticles";
import {
  ARTICLE_CATEGORIES,
  estimateReadingTime,
  extractArticleToc,
  renderArticleMarkdown,
} from "../../utils/articleMarkdown";
import SeoHead from "../../components/shared/SeoHead";
import { showSuccessToast } from "../../utils/toastHelper";

const ArticleDetailPage = () => {
  const { t, i18n } = useTranslation("features");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const { slug } = useParams();
  const [copied, setCopied] = useState(false);

  const fallbackArticle = useMemo(
    () => TECH_ARTICLES.find((a) => a.slug === slug) || null,
    [slug],
  );

  const { data: cmsArticle, isLoading } = useQuery({
    queryKey: ["public-article", slug],
    enabled: Boolean(slug) && !fallbackArticle,
    retry: false,
    queryFn: async () => {
      const res = await getArticleBySlugApi(slug);
      return res?.data ?? res ?? null;
    },
  });

  const article = useMemo(() => {
    if (cmsArticle && cmsArticle.slug) {
      const stats = estimateReadingTime(cmsArticle.content || "");
      return {
        ...cmsArticle,
        readTime:
          cmsArticle.readTime ||
          t("techHub.readTimeMinutes", { minutes: stats.minutes }),
        takeaways: Array.isArray(cmsArticle.takeaways) ? cmsArticle.takeaways : [],
        sections: Array.isArray(cmsArticle.sections) ? cmsArticle.sections : [],
        tags: Array.isArray(cmsArticle.tags) ? cmsArticle.tags : [],
      };
    }
    return fallbackArticle;
  }, [cmsArticle, fallbackArticle, t]);

  const toc = useMemo(
    () => (article?.content ? extractArticleToc(article.content) : []),
    [article?.content],
  );

  const renderedHtml = useMemo(
    () => (article?.content ? renderArticleMarkdown(article.content) : ""),
    [article?.content],
  );

  const relatedArticles = useMemo(() => {
    if (Array.isArray(article?.relatedArticles) && article.relatedArticles.length > 0) {
      return article.relatedArticles;
    }
    return TECH_ARTICLES.filter((a) => a.slug !== slug).slice(0, 3);
  }, [article?.relatedArticles, slug]);

  const formatCategoryLabel = (cat) => {
    const found = ARTICLE_CATEGORIES.find((c) => c.value === cat);
    return found ? found.fallback : cat;
  };

  const handleShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      showSuccessToast(t("techHub.copiedLink", "Đã sao chép liên kết bài viết!"));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in unsupported contexts
    }
  };

  if (isLoading && !article) {
    return (
      <div className="bg-[var(--surface-0)] flex-1 py-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="h-8 w-3/4 rounded-lg bg-[var(--surface-2)] animate-pulse" />
          <div className="h-5 w-full rounded-lg bg-[var(--surface-2)] animate-pulse" />
          <div className="h-64 w-full rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="bg-[var(--surface-0)] flex-1 py-16">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {t("techHub.emptyTitle")}
          </h1>
          <Link
            to="/tech-hub"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg text-sm font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{t("techHub.backToHub")}</span>
          </Link>
        </div>
      </div>
    );
  }

  const hasToc = toc.length >= 2;

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-10">
      <div className={`${hasToc ? "max-w-6xl" : "max-w-3xl"} mx-auto px-4 sm:px-6`}>
        <SeoHead
          title={`${article.metaTitle || article.title} | TienTech Tech Hub`}
          description={article.metaDescription || article.summary || ""}
          image={article.thumbnail || undefined}
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.summary || "",
            image: article.thumbnail || undefined,
            datePublished: article.publishedAt || article.createdAt,
          }}
        />

        <div className="flex items-center justify-between gap-3 mb-6">
          <Link
            to="/tech-hub"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>{t("techHub.backToList")}</span>
          </Link>

          <button
            type="button"
            onClick={handleShareLink}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-500" aria-hidden="true" />
            ) : (
              <Share2 className="size-3.5" aria-hidden="true" />
            )}
            <span>
              {copied
                ? t("techHub.copiedBtn", "Đã sao chép")
                : t("techHub.shareBtn", "Chia sẻ")}
            </span>
          </button>
        </div>

        <div className={hasToc ? "grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" : ""}>
          <article className={`${hasToc ? "lg:col-span-8" : ""} space-y-7 min-w-0`}>
            <header className="space-y-4 pb-6 border-b border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-bold">
                  {formatCategoryLabel(article.category)}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>{article.readTime}</span>
                </span>
                {Number(article.viewCount) > 0 && (
                  <span className="inline-flex items-center gap-1 text-[var(--text-muted)] tabular-nums">
                    <Eye className="size-3.5" aria-hidden="true" />
                    <span>
                      {t("techHub.viewCount", {
                        count: Number(article.viewCount).toLocaleString(numLocale),
                      })}
                    </span>
                  </span>
                )}
                {article.author?.username && (
                  <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                    <User className="size-3.5" aria-hidden="true" />
                    <span>{article.author.username}</span>
                  </span>
                )}
                <span className="text-[var(--text-muted)] tabular-nums">
                  {new Date(article.publishedAt || article.createdAt).toLocaleDateString(
                    numLocale,
                  )}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
                {article.title}
              </h1>

              {article.summary && (
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {article.summary}
                </p>
              )}

              {Array.isArray(article.tags) && article.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {article.tags.map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono bg-[var(--surface-1)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                    >
                      <Tag className="size-3 text-[var(--accent-primary)]" aria-hidden="true" />
                      {tg}
                    </span>
                  ))}
                </div>
              )}
            </header>

            {/* Hero Thumbnail */}
            {article.thumbnail && (
              <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] aspect-video bg-[var(--surface-1)]">
                <img
                  src={article.thumbnail}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Mobile TOC */}
            {hasToc && (
              <nav
                aria-label={t("techHub.tocTitle")}
                className="lg:hidden p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-2"
              >
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  <ListTree className="size-3.5" aria-hidden="true" />
                  <span>{t("techHub.tocTitle")}</span>
                </p>
                <ul className="space-y-1.5 text-xs">
                  {toc.map((item) => (
                    <li key={item.id} className={item.level === 3 ? "pl-3" : ""}>
                      <a
                        href={`#${item.id}`}
                        className="text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {Array.isArray(article.takeaways) && article.takeaways.length > 0 && (
              <div className="p-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-3">
                <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                  {t("techHub.quickTakeaways")}
                </h2>
                <ul className="space-y-2 text-sm text-[var(--text-primary)]">
                  {article.takeaways.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="size-4 text-[var(--accent-primary)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Body Content */}
            {Array.isArray(article.sections) && article.sections.length > 0 ? (
              <div className="space-y-6">
                {article.sections.map((section) => (
                  <section key={section.heading} className="space-y-2.5">
                    <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                      {section.heading}
                    </h2>
                    <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                      {section.body}
                    </p>
                  </section>
                ))}
              </div>
            ) : (
              <div
                className="space-y-3 break-words"
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
              />
            )}

            {/* Action Banner */}
            <div className="p-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="size-10 rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                  <Cpu className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {t("techHub.ctaTitle")}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {t("techHub.ctaDesc")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  to="/pc-builder"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] transition-colors"
                >
                  <span>Build PC</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/products"
                  className="h-9 px-4 inline-flex items-center rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-0)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  {t("techHub.viewProducts")}
                </Link>
              </div>
            </div>

            {/* Related Articles */}
            {relatedArticles.length > 0 && (
              <section className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                <h2 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--text-muted)]">
                  {t("techHub.relatedArticles", "Bài viết liên quan")}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {relatedArticles.map((item) => (
                    <Link
                      key={item.slug}
                      to={`/tech-hub/${item.slug}`}
                      className="group rounded-xl overflow-hidden bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex flex-col justify-between transition-colors"
                    >
                      {item.thumbnail && (
                        <div className="aspect-video overflow-hidden bg-[var(--surface-2)]">
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <div className="p-3.5 flex flex-col justify-between gap-2 flex-1">
                        <span className="text-[10px] font-mono font-bold uppercase text-[var(--accent-primary)]">
                          {formatCategoryLabel(item.category)}
                        </span>
                        <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] line-clamp-2">
                          {item.title}
                        </p>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] group-hover:text-[var(--accent-primary)]">
                          <span>{item.readTime || t("techHub.defaultReadTime")}</span>
                          <ArrowUpRight className="size-3" aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Desktop Sticky Table of Contents */}
          {hasToc && (
            <aside className="hidden lg:block lg:col-span-4 sticky top-24">
              <nav
                aria-label={t("techHub.tocTitle")}
                className="p-5 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] space-y-3"
              >
                <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
                  <ListTree className="size-3.5" aria-hidden="true" />
                  <span>{t("techHub.tocTitle")}</span>
                </p>
                <ul className="space-y-2 text-xs leading-snug border-l border-[var(--border-subtle)] pl-3">
                  {toc.map((item) => (
                    <li key={item.id} className={item.level === 3 ? "pl-3" : ""}>
                      <a
                        href={`#${item.id}`}
                        className="block text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticleDetailPage;
