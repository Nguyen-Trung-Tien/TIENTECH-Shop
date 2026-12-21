import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  Search,
  Clock,
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Zap,
  ArrowLeftRight,
} from "lucide-react";
import { listPublicArticlesApi } from "./articleApi";
import { TECH_ARTICLES, TECH_CATEGORIES } from "./techArticles";
import SeoHead from "../../components/shared/SeoHead";
import AppPagination from "../../components/Pagination/Pagination";

const PAGE_SIZE = 6;

const TechHubPage = () => {
  const { t, i18n } = useTranslation("features");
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
      }));
    }
    return TECH_ARTICLES;
  }, [apiArticles, t]);

  const categories = useMemo(() => {
    const dyn = Array.from(
      new Set(sourceArticles.map((a) => a.category).filter(Boolean)),
    );
    return dyn.length > 0 ? [allCat, ...dyn] : [allCat, ...TECH_CATEGORIES.filter((c) => c !== "Tất cả")];
  }, [sourceArticles]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceArticles.filter((a) => {
      const matchCat = category === allCat || a.category === category;
      const matchQuery =
        !q ||
        String(a.title || "").toLowerCase().includes(q) ||
        String(a.summary || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [sourceArticles, category, search]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const pagedArticles = filteredArticles.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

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
              {cat === allCat ? t("techHub.allCategory") : cat}
            </button>
          ))}
        </div>

        {/* Articles Grid */}
        {filteredArticles.length === 0 ? (
          <div className="py-14 text-center rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] text-sm text-[var(--text-muted)]">
            {t("techHub.noArticlesMatch")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pagedArticles.map((article) => (
              <Link
                key={article.slug}
                to={`/tech-hub/${article.slug}`}
                className="group p-5 sm:p-6 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] transition-colors flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="px-2 py-0.5 rounded-md bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-bold">
                      {article.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                      <Clock className="size-3.5" aria-hidden="true" />
                      <span>{article.readTime}</span>
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors break-words">
                    {article.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                    {article.summary}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs">
                  <span className="font-mono text-[var(--text-muted)]">
                    {new Date(article.publishedAt).toLocaleDateString(i18n.language === "en" ? "en-US" : "vi-VN")}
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
