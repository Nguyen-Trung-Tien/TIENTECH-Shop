import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Search,
  Clock,
  ArrowUpRight,
  Cpu,
  Zap,
  ArrowLeftRight,
  Eye,
  Tag,
  User,
} from "lucide-react";
import { listPublicArticlesApi } from "./articleApi";
import { TECH_ARTICLES, TECH_CATEGORIES } from "./techArticles";
import { ARTICLE_CATEGORIES } from "../../utils/articleMarkdown";
import SeoHead from "../../components/shared/SeoHead";
import AppPagination from "../../components/Pagination/Pagination";

const PAGE_SIZE = 6;

const TechHubPage = () => {
  const { t, i18n } = useTranslation("features");
  const numLocale = i18n.language === "en" ? "en-US" : "vi-VN";
  const allCat = "__ALL__";
  const [category, setCategory] = useState(allCat);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data: apiArticles } = useQuery({
    queryKey: ["public-articles"],
    queryFn: async () => {
      const res = await listPublicArticlesApi({ page: 1, limit: 24 });
      return res?.data?.items ?? res?.items ?? [];
    },
    staleTime: 60_000,
    retry: 1,
  });

  const sourceArticles = useMemo(() => {
    if (Array.isArray(apiArticles) && apiArticles.length > 0) {
      return apiArticles.map((a) => ({
        ...a,
        readTime: a.readTime || t("techHub.defaultReadTime"),
        summary: a.summary || "",
        tags: Array.isArray(a.tags) ? a.tags : [],
      }));
    }
    return TECH_ARTICLES;
  }, [apiArticles, t]);

  const categories = useMemo(() => {
    const dyn = Array.from(
      new Set(sourceArticles.map((a) => a.category).filter(Boolean)),
    );
    return dyn.length > 0
      ? [allCat, ...dyn]
      : [allCat, ...TECH_CATEGORIES.filter((c) => c !== "Tất cả")];
  }, [sourceArticles]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceArticles.filter((a) => {
      const matchCat = category === allCat || a.category === category;
      const matchQuery =
        !q ||
        String(a.title || "").toLowerCase().includes(q) ||
        String(a.summary || "").toLowerCase().includes(q) ||
        (Array.isArray(a.tags) &&
          a.tags.some((tg) => String(tg).toLowerCase().includes(q)));
      return matchCat && matchQuery;
    });
  }, [sourceArticles, category, search]);

  const showFeaturedHero =
    page === 1 && category === allCat && !search.trim() && filteredArticles.length > 1;
  const featuredArticle = showFeaturedHero ? filteredArticles[0] : null;
  const gridSource = showFeaturedHero ? filteredArticles.slice(1) : filteredArticles;

  const totalPages = Math.max(1, Math.ceil(gridSource.length / PAGE_SIZE));
  const pagedArticles = gridSource.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const formatCategoryLabel = (cat) => {
    const found = ARTICLE_CATEGORIES.find((c) => c.value === cat);
    return found ? found.fallback : cat;
  };

  return (
    <div className="bg-[var(--surface-0)] flex-1 py-6 sm:py-8">
      <div className="container-custom space-y-6">
        <SeoHead title={t("techHub.title")} description={t("techHub.subtitle")} />

        {/* Editorial Magazine Header */}
        <section className="relative overflow-hidden rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] p-5 sm:p-8 space-y-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.3] dark:opacity-[0.15]"
            style={{
              backgroundImage:
                "radial-gradient(var(--border-strong) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--accent-primary-subtle)] border border-blue-200/70 dark:border-blue-800/60 text-[var(--accent-primary)] text-[11px] font-mono font-bold uppercase tracking-wider">
                <BookOpen className="size-3.5 shrink-0" aria-hidden="true" />
                <span>TIENTECH TECH HUB</span>
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {t("techHub.title")}
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                {t("techHub.subtitle")}
              </p>
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search
                className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t("techHub.searchPlaceholder")}
                className="w-full h-10 pl-10 pr-3.5 rounded-lg bg-[var(--surface-0)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>
        </section>

        {/* Quick Ecosystem Links */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <Link
            to="/pc-builder"
            className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-[var(--accent-primary)] flex items-center gap-3 transition-colors"
          >
            <span className="size-9 rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <Cpu className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                PC & Combo Builder
              </p>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {t("techHub.pcBuilderDesc")}
              </p>
            </div>
          </Link>
          <Link
            to="/flash-sale"
            className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-rose-500/60 flex items-center gap-3 transition-colors"
          >
            <span className="size-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Zap className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                {t("techHub.flashSaleTitle")}
              </p>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {t("techHub.flashSaleDesc")}
              </p>
            </div>
          </Link>
          <Link
            to="/trade-in"
            className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-1)] hover:border-emerald-500/60 flex items-center gap-3 transition-colors"
          >
            <span className="size-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ArrowLeftRight className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                {t("techHub.tradeInTitle")}
              </p>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {t("techHub.tradeInDesc")}
              </p>
            </div>
          </Link>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`h-9 px-3.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                category === cat
                  ? "bg-[var(--text-primary)] text-[var(--surface-0)] border-[var(--text-primary)]"
                  : "bg-[var(--surface-1)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {cat === allCat ? t("techHub.allCategory") : formatCategoryLabel(cat)}
            </button>
          ))}
        </div>

        {/* Featured Hero Article */}
        {featuredArticle && (
          <Link
            to={`/tech-hub/${featuredArticle.slug}`}
            className="group grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors"
          >
            <div className="lg:col-span-6 aspect-video lg:aspect-auto bg-gradient-to-br from-blue-600/20 via-indigo-500/10 to-[var(--surface-2)] overflow-hidden relative min-h-[220px]">
              {featuredArticle.thumbnail ? (
                <img
                  src={featuredArticle.thumbnail}
                  alt={featuredArticle.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--accent-primary)]/40">
                  <BookOpen className="size-16" aria-hidden="true" />
                </div>
              )}
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[var(--accent-primary)] text-white text-[10px] font-mono font-bold uppercase tracking-wider shadow">
                {t("techHub.featuredBadge")}
              </span>
            </div>
            <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-4 min-w-0">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-bold">
                    {formatCategoryLabel(featuredArticle.category)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {featuredArticle.readTime}
                  </span>
                  {Number(featuredArticle.viewCount) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)] tabular-nums">
                      <Eye className="size-3.5" aria-hidden="true" />
                      {Number(featuredArticle.viewCount).toLocaleString(numLocale)}
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                  {featuredArticle.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                  {featuredArticle.summary}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs">
                <div className="flex items-center gap-3 text-[var(--text-muted)] font-mono">
                  {featuredArticle.author?.username && (
                    <span className="inline-flex items-center gap-1">
                      <User className="size-3.5" aria-hidden="true" />
                      {featuredArticle.author.username}
                    </span>
                  )}
                  <span>
                    {new Date(
                      featuredArticle.publishedAt || featuredArticle.createdAt,
                    ).toLocaleDateString(numLocale)}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
                  <span>{t("techHub.readMore")}</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>
        )}

        {/* Articles Grid */}
        {filteredArticles.length === 0 ? (
          <div className="py-14 text-center rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-sm text-[var(--text-muted)]">
            {t("techHub.noArticlesMatch")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pagedArticles.map((article) => (
              <Link
                key={article.slug}
                to={`/tech-hub/${article.slug}`}
                className="group rounded-xl overflow-hidden bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors flex flex-col justify-between min-w-0"
              >
                <div>
                  <div className="aspect-video bg-gradient-to-br from-blue-600/15 via-slate-500/10 to-[var(--surface-2)] overflow-hidden">
                    {article.thumbnail ? (
                      <img
                        src={article.thumbnail}
                        alt={article.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--accent-primary)]/35">
                        <BookOpen className="size-10" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div className="p-4 sm:p-5 space-y-2.5 min-w-0">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="px-2 py-0.5 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-bold">
                        {formatCategoryLabel(article.category)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                        <Clock className="size-3.5" aria-hidden="true" />
                        <span>{article.readTime}</span>
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2 leading-snug">
                      {article.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                      {article.summary}
                    </p>
                    {Array.isArray(article.tags) && article.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {article.tags.slice(0, 3).map((tg) => (
                          <span
                            key={tg}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-0)] border border-[var(--border-subtle)] text-[var(--text-muted)]"
                          >
                            <Tag className="size-2.5" aria-hidden="true" />
                            {tg}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--text-muted)]">
                    {new Date(
                      article.publishedAt || article.createdAt,
                    ).toLocaleDateString(numLocale)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
                    <span>{t("techHub.readMore")}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <AppPagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          className="flex items-center justify-center gap-2 mt-4"
        />
      </div>
    </div>
  );
};

export default TechHubPage;
