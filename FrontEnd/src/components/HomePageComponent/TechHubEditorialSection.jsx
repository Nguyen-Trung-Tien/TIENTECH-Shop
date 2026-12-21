import React from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ArrowUpRight, BookOpen, Clock } from "lucide-react";
import { useHomeArticlesQuery } from "../../features/shared/queries/catalogQueries";
import { Skeleton } from "../Loading";

const TechHubEditorialSection = () => {
  const { t } = useTranslation("catalog");
  const { data: articles = [], isLoading } = useHomeArticlesQuery(4);

  if (!isLoading && (!Array.isArray(articles) || articles.length === 0)) {
    return null;
  }

  const [leadArticle, ...sideArticles] = articles;

  return (
    <section
      aria-label={t("home.techHub.title")}
      className="py-6 sm:py-8 bg-[var(--surface-0)] border-b border-[var(--border-subtle)] transition-colors duration-200"
    >
      <div className="container-custom">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div className="min-w-0">
            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              {t("home.techHub.eyebrow")}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight mt-0.5">
              {t("home.techHub.title")}
            </h2>
          </div>

          <Link
            to="/tech-hub"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline shrink-0"
          >
            <span>{t("home.techHub.viewAll")}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Skeleton className="lg:col-span-6 h-56 rounded-xl" />
            <div className="lg:col-span-6 space-y-3">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Lead Featured Editorial Card */}
            {leadArticle && (
              <Link
                to={`/tech-hub/${leadArticle.slug}`}
                className="lg:col-span-6 group rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors duration-200 min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-bold">
                      <BookOpen className="size-3 shrink-0" aria-hidden="true" />
                      <span>{leadArticle.category || "Tech Hub"}</span>
                    </span>
                    {leadArticle.readTime && (
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <Clock className="size-3 shrink-0" aria-hidden="true" />
                        <span>{leadArticle.readTime}</span>
                      </span>
                    )}
                    {leadArticle.publishedAt && (
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {String(leadArticle.publishedAt).slice(0, 10)}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tracking-tight leading-snug group-hover:text-[var(--accent-primary)] transition-colors break-words">
                    {leadArticle.title}
                  </h3>

                  {leadArticle.summary && (
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                      {leadArticle.summary}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-bold text-[var(--accent-primary)]">
                  <span>{t("home.techHub.readArticle")}</span>
                  <ArrowUpRight
                    className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            )}

            {/* Side Editorial Stack */}
            <div className="lg:col-span-6 flex flex-col gap-3 min-w-0">
              {sideArticles.map((article, idx) => (
                <Link
                  key={article.slug || article.id || idx}
                  to={`/tech-hub/${article.slug}`}
                  className="group flex-1 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] p-4 flex items-start justify-between gap-3 transition-colors duration-200 min-w-0"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                      <span className="font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                        {article.category || "Tech Hub"}
                      </span>
                      {article.readTime && (
                        <span className="text-[var(--text-muted)]">
                          / {article.readTime}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2 break-words">
                      {article.title}
                    </h3>
                    {article.summary && (
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                        {article.summary}
                      </p>
                    )}
                  </div>
                  <ArrowUpRight
                    className="size-4 text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default TechHubEditorialSection;
