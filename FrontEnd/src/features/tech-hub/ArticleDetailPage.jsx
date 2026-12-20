import React, { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Clock, CheckCircle2, Cpu, ArrowRight, Eye } from "lucide-react";
import { getArticleBySlugApi } from "./articleApi";
import { TECH_ARTICLES } from "./techArticles";
import SeoHead from "../../components/shared/SeoHead";

const ArticleDetailPage = () => {
  const { t } = useTranslation("features");
  const { slug } = useParams();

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
        readTime: cmsArticle.readTime || "5 phút đọc",
        takeaways: Array.isArray(cmsArticle.takeaways) ? cmsArticle.takeaways : [],
        sections: Array.isArray(cmsArticle.sections) ? cmsArticle.sections : [],
      };
    }
    return fallbackArticle;
  }, [cmsArticle, fallbackArticle]);

  if (isLoading && !article) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="h-8 w-3/4 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-5 w-full rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-48 w-full rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t("techHub.emptyTitle")}
        </h1>
        <Link
          to="/tech-hub"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
        >
          <ArrowLeft className="size-4" />
          {t("techHub.backToHub")}
        </Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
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
      <Link
        to="/tech-hub"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400"
      >
        <ArrowLeft className="size-4" />
        Quay lại Góc Công Nghệ
      </Link>

      <header className="space-y-4">
        <div className="flex items-center gap-3 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold">
            {article.category}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            <Clock className="size-3.5" />
            {article.readTime}
          </span>
          {Number(article.viewCount) > 0 && (
            <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 tabular-nums">
              <Eye className="size-3.5" />
              {Number(article.viewCount).toLocaleString("vi-VN")} lượt xem
            </span>
          )}
          <span className="text-slate-400">
            {new Date(article.publishedAt).toLocaleDateString("vi-VN")}
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
          {article.title}
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          {article.summary}
        </p>
      </header>

      {Array.isArray(article.takeaways) && article.takeaways.length > 0 && (
        <div className="p-5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
            Tóm tắt nhanh
          </h2>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
            {article.takeaways.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckCircle2 className="size-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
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
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {section.heading}
              </h2>
              <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      ) : (
        <div className="text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {article.content}
        </div>
      )}

      <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="size-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Cpu className="size-5" />
          </span>
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Sẵn sàng chọn cấu hình phù hợp?</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thử ngay công cụ Build PC hoặc so sánh thông số trực tiếp.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to="/pc-builder"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            Build PC
            <ArrowRight className="size-4" />
          </Link>
          <Link
            to="/product-list"
            className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
          >
            Xem sản phẩm
          </Link>
        </div>
      </div>
    </article>
  );
};

export default ArticleDetailPage;
