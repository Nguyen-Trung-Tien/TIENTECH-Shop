import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search, Clock, ArrowRight, Cpu, Zap, ArrowLeftRight } from "lucide-react";
import { listPublicArticlesApi } from "./articleApi";
import { TECH_ARTICLES, TECH_CATEGORIES } from "./techArticles";
import SeoHead from "../../components/shared/SeoHead";
import AppPagination from "../../components/Pagination/Pagination";

const PAGE_SIZE = 6;

const TechHubPage = () => {
  const [category, setCategory] = useState("Tất cả");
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
        readTime: a.readTime || "5 phút đọc",
        summary: a.summary || "",
      }));
    }
    return TECH_ARTICLES;
  }, [apiArticles]);

  const categories = useMemo(() => {
    const dyn = Array.from(new Set(sourceArticles.map((a) => a.category).filter(Boolean)));
    return dyn.length > 0 ? ["Tất cả", ...dyn] : TECH_CATEGORIES;
  }, [sourceArticles]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sourceArticles.filter((a) => {
      const matchCat = category === "Tất cả" || a.category === category;
      const matchQuery =
        !q ||
        String(a.title || "").toLowerCase().includes(q) ||
        String(a.summary || "").toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [sourceArticles, category, search]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const pagedArticles = filteredArticles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <SeoHead
        title="TienTech Tech Hub — Góc Công Nghệ, Cẩm Nang & Đánh Giá"
        description="Tổng hợp kinh nghiệm chọn mua đồ công nghệ, mẹo sử dụng bền bỉ và so sánh chuyên sâu từ đội ngũ TienTech."
      />
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 sm:p-10 space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-blue-300 text-xs font-bold uppercase tracking-wider">
          <BookOpen className="size-3.5" />
          TienTech Tech Hub
        </span>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Góc Công Nghệ, Cẩm Nang & Đánh Giá
            </h1>
            <p className="text-sm sm:text-base text-slate-300">
              Tổng hợp kinh nghiệm chọn mua đồ công nghệ, mẹo sử dụng bền bỉ và so sánh chuyên sâu từ đội ngũ TienTech.
            </p>
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm bài viết, hướng dẫn..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
        </div>
      </section>

      {/* Quick Feature Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/pc-builder"
          className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 flex items-center gap-3 transition-colors"
        >
          <span className="size-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Cpu className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">PC & Combo Builder</p>
            <p className="text-xs text-slate-500">Tự xây cấu hình & tính công suất</p>
          </div>
        </Link>
        <Link
          to="/flash-sale"
          className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-rose-500 flex items-center gap-3 transition-colors"
        >
          <span className="size-10 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <Zap className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Flash Sale Hôm Nay</p>
            <p className="text-xs text-slate-500">Săn deal công nghệ giảm sâu</p>
          </div>
        </Link>
        <Link
          to="/trade-in"
          className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 flex items-center gap-3 transition-colors"
        >
          <span className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Thu cũ đổi mới AI</p>
            <p className="text-xs text-slate-500">Định giá máy cũ trong 30 giây</p>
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
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              category === cat
                ? "bg-blue-600 text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          Không tìm thấy bài viết phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pagedArticles.map((article) => (
            <Link
              key={article.slug}
              to={`/tech-hub/${article.slug}`}
              className="group p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 hover:shadow-lg transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {article.readTime}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {article.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {article.summary}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-400">
                  {new Date(article.publishedAt).toLocaleDateString("vi-VN")}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                  Đọc chi tiết
                  <ArrowRight className="size-3.5" />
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
  );
};

export default TechHubPage;
