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
} from "lucide-react";
import { getArticleBySlugApi } from "./articleApi";
import { TECH_ARTICLES } from "./techArticles";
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
      return {
        ...cmsArticle,
        readTime: cmsArticle.readTime || t("techHub.defaultReadTime"),
        takeaways: Array.isArray(cmsArticle.takeaways) ? cmsArticle.takeaways : [],
        sections: Array.isArray(cmsArticle.sections) ? cmsArticle.sections : [],
      };
    }
    return fallbackArticle;
  }, [cmsArticle, fallbackArticle, t]);

  const relatedArticles = useMemo(
    () => TECH_ARTICLES.filter((a) => a.slug !== slug).slice(0, 3),
    [slug],
  );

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
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="h-8 w-3/4 rounded-lg bg-[var(--surface-2)] animate-pulse" />
          <div className="h-5 w-full rounded-lg bg-[var(--surface-2)] animate-pulse" />
          <div className="h-48 w-full rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] animate-pulse" />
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

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-10">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-7">
        <SeoHead
          title={`${article.metaTitle || article.title} | TienTech Tech Hub`}
          description={article.metaDescription || article.summary || ""}
          image={article.thumbnail || undefined}
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.summary || "",
            datePublished: article.publishedAt || article.createdAt,
          }}
        />

        <div className="flex items-center justify-between gap-3">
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

        <header className="space-y-4 pb-6 border-b border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-bold">
              {article.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
              <Clock className="size-3.5" aria-hidden="true" />
              <span>{article.readTime}</span>
            </span>
            {Number(article.viewCount) > 0 && (
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)] tabular-nums">
                <Eye className="size-3.5" aria-hidden="true" />
                <span>
                  {t("techHub.viewCount", { count: Number(article.viewCount).toLocaleString(numLocale) })}
                </span>
              </span>
            )}
            <span className="text-[var(--text-muted)] tabular-nums">
              {new Date(article.publishedAt).toLocaleDateString(numLocale)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] leading-tight">
            {article.title}
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {article.summary}
          </p>
        </header>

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
          <div className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
            {article.content}
          </div>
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
                  className="group p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex flex-col justify-between gap-2.5 transition-colors"
                >
                  <span className="text-[10px] font-mono font-bold uppercase text-[var(--accent-primary)]">
                    {item.category}
                  </span>
                  <p className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] line-clamp-2">
                    {item.title}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] group-hover:text-[var(--accent-primary)]">
                    <span>{item.readTime}</span>
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
};

export default ArticleDetailPage;
