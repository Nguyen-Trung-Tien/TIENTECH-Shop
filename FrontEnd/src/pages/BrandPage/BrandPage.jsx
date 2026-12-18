import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  Package,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Breadcrumbs from "../../components/Breadcrumbs/Breadcrumbs";
import { useBrandsQuery } from "../../features/shared/queries/catalogQueries";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const getBrandInitialGroup = (name = "") => {
  const firstChar = String(name).trim().charAt(0).toUpperCase();
  if (/^[A-Z]$/.test(firstChar)) return firstChar;
  return "#";
};

const BrandPage = () => {
  const { t } = useTranslation("catalog");
  const {
    data: brands = [],
    isLoading,
    isError,
    refetch,
  } = useBrandsQuery(100, true);

  const [searchTerm, setSearchTerm] = useState("");
  const [activeLetter, setActiveLetter] = useState("ALL");
  const [sortBy, setSortBy] = useState("most_products");

  useDocumentMeta({
    title: t("brandDirectory.metaTitle"),
    description: t("brandDirectory.metaDescription"),
    canonicalPath: "/brand",
  });

  const totalProducts = useMemo(
    () => brands.reduce((sum, b) => sum + Number(b.productCount || 0), 0),
    [brands],
  );

  const availableLetters = useMemo(() => {
    const set = new Set();
    brands.forEach((b) => {
      set.add(getBrandInitialGroup(b.name));
    });
    return set;
  }, [brands]);

  const featuredBrands = useMemo(() => {
    return [...brands]
      .sort((a, b) => Number(b.productCount || 0) - Number(a.productCount || 0))
      .slice(0, 4);
  }, [brands]);

  const filteredBrands = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = brands.filter((brand) => {
      const matchesSearch =
        !q ||
        brand.name?.toLowerCase().includes(q) ||
        brand.description?.toLowerCase().includes(q);
      const matchesLetter =
        activeLetter === "ALL" ||
        getBrandInitialGroup(brand.name) === activeLetter;
      return matchesSearch && matchesLetter;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name_asc") {
        return String(a.name || "").localeCompare(String(b.name || ""));
      }
      if (sortBy === "name_desc") {
        return String(b.name || "").localeCompare(String(a.name || ""));
      }
      const countDiff = Number(b.productCount || 0) - Number(a.productCount || 0);
      if (countDiff !== 0) return countDiff;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }, [brands, searchTerm, activeLetter, sortBy]);

  const hasActiveFilter = searchTerm.trim() !== "" || activeLetter !== "ALL";

  const handleResetFilters = () => {
    setSearchTerm("");
    setActiveLetter("ALL");
  };

  return (
    <div className="flex-1 bg-surface-50 dark:bg-dark-bg transition-colors duration-300 overflow-x-clip">
      {/* Hero Header */}
      <section className="bg-white dark:bg-dark-surface text-slate-900 dark:text-white pt-6 pb-8 border-b border-slate-200/80 dark:border-dark-border transition-colors duration-300">
        <div className="container-custom">
          <div className="mb-3 text-slate-500 dark:text-slate-300">
            <Breadcrumbs />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 min-w-0">
            <div className="max-w-2xl min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary dark:text-cyan-400 text-xs font-bold uppercase tracking-wider mb-3">
                <Award className="size-3.5 shrink-0" />
                <span>{t("brandDirectory.badge")}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-2 uppercase break-words">
                {t("brandDirectory.title")}
              </h1>
              <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed">
                {t("brandDirectory.subtitle")}
              </p>
            </div>

            {!isLoading && !isError && brands.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="text-lg font-black text-slate-900 dark:text-white leading-none">
                    {brands.length}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                    {t("brandDirectory.statBrands")}
                  </div>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80">
                  <div className="text-lg font-black text-primary dark:text-cyan-400 leading-none">
                    {totalProducts}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
                    {t("brandDirectory.statProducts")}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="container-custom py-8 space-y-8 min-w-0">
        {/* Loading State */}
        {isLoading && (
          <div className="space-y-8" aria-busy="true">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={`bento-skel-${idx}`}
                  className="h-44 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-5 animate-pulse flex flex-col justify-between"
                >
                  <div className="h-10 w-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-2">
                    <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={`grid-skel-${idx}`}
                  className="h-40 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 p-5 animate-pulse flex flex-col justify-between"
                >
                  <div className="h-10 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
                  <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="p-8 rounded-2xl bg-white dark:bg-slate-900/80 border border-rose-200 dark:border-rose-900/50 text-center max-w-lg mx-auto">
            <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="size-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              {t("brandDirectory.errorTitle")}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {t("brandDirectory.errorSubtitle")}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
            >
              <RotateCcw className="size-4" />
              <span>{t("brandDirectory.retry")}</span>
            </button>
          </div>
        )}

        {/* Empty DB State */}
        {!isLoading && !isError && brands.length === 0 && (
          <div className="p-10 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-center max-w-lg mx-auto">
            <div className="size-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto mb-4">
              <Building2 className="size-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
              {t("brandDirectory.emptyTitle")}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {t("brandDirectory.emptySubtitle")}
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              <span>{t("brandDirectory.browseProducts")}</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        )}

        {/* Populated Content */}
        {!isLoading && !isError && brands.length > 0 && (
          <>
            {/* Featured Brands Bento */}
            {!hasActiveFilter && featuredBrands.length > 0 && (
              <section aria-labelledby="featured-brands-heading" className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary dark:text-cyan-400 mb-1">
                      <Sparkles className="size-3.5" />
                      <span>{t("brandDirectory.featuredTitle")}</span>
                    </div>
                    <h2
                      id="featured-brands-heading"
                      className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white"
                    >
                      {t("brandDirectory.featuredSubtitle")}
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {featuredBrands.map((brand) => (
                    <Link
                      key={`featured-${brand.id}`}
                      to={`/brand/${brand.slug}`}
                      className="group relative rounded-2xl p-5 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 hover:border-cyan-500/50 dark:hover:border-cyan-400/50 shadow-2xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between min-w-0"
                    >
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="h-11 px-3 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0 max-w-[130px]">
                          {brand.image ? (
                            <img
                              src={brand.image}
                              alt={brand.name}
                              loading="lazy"
                              className="max-h-7 max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <span className="text-sm font-black text-slate-800 truncate">
                              {brand.name}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary dark:text-cyan-400 text-[11px] font-bold shrink-0">
                          <Package className="size-3" />
                          <span>{brand.productCount ?? 0}</span>
                        </span>
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1 truncate group-hover:text-primary dark:group-hover:text-cyan-400 transition-colors">
                          {brand.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {brand.description || t("brandDirectory.noDescription")}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold text-primary dark:text-cyan-400">
                        <span>{t("brandDirectory.exploreBrand")}</span>
                        <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Search, Sort & A-Z Filter Toolbar */}
            <section className="p-4 sm:p-5 rounded-2xl bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Search */}
                <div className="relative flex-1 max-w-md min-w-0">
                  <Search className="size-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t("brandDirectory.searchPlaceholder")}
                    aria-label={t("brandDirectory.searchPlaceholder")}
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm("")}
                      aria-label={t("brandDirectory.clearSearch")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort + Count */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full md:w-auto">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {t("brandDirectory.showingCount", { count: filteredBrands.length })}
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label={t("brandDirectory.sortLabel")}
                    className="w-full sm:w-auto px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
                  >
                    <option value="most_products">
                      {t("brandDirectory.sortMostProducts")}
                    </option>
                    <option value="name_asc">
                      {t("brandDirectory.sortNameAsc")}
                    </option>
                    <option value="name_desc">
                      {t("brandDirectory.sortNameDesc")}
                    </option>
                  </select>
                </div>
              </div>

              {/* A-Z Alphabet Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setActiveLetter("ALL")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    activeLetter === "ALL"
                      ? "bg-primary text-white shadow-2xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {t("brandDirectory.filterAll")}
                </button>
                {[...ALPHABET, "#"].map((letter) => {
                  const isAvailable = availableLetters.has(letter);
                  const isActive = activeLetter === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setActiveLetter(letter)}
                      className={`min-w-[28px] h-7 px-1.5 rounded-lg text-xs font-bold transition-colors ${
                        isActive
                          ? "bg-primary text-white shadow-2xs cursor-pointer"
                          : isAvailable
                            ? "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            : "bg-transparent text-slate-300 dark:text-slate-700 cursor-not-allowed"
                      }`}
                    >
                      {letter}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* All Brands Grid or Filtered Empty State */}
            {filteredBrands.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-center max-w-lg mx-auto">
                <div className="size-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto mb-4">
                  <Search className="size-6" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                  {t("brandDirectory.noMatchTitle")}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                  {t("brandDirectory.noMatchSubtitle")}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
                >
                  <RotateCcw className="size-4" />
                  <span>{t("brandDirectory.resetFilters")}</span>
                </button>
              </div>
            ) : (
              <section aria-labelledby="all-brands-heading" className="space-y-4">
                <h2
                  id="all-brands-heading"
                  className="text-lg font-bold text-slate-900 dark:text-white"
                >
                  {t("brandDirectory.allTitle")}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredBrands.map((brand) => (
                    <Link
                      key={brand.id}
                      to={`/brand/${brand.slug}`}
                      className="group rounded-2xl p-4 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 hover:border-cyan-500/50 dark:hover:border-cyan-400/50 shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between min-w-0"
                    >
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="h-10 px-2.5 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0 max-w-[120px]">
                          {brand.image ? (
                            <img
                              src={brand.image}
                              alt={brand.name}
                              loading="lazy"
                              className="max-h-6 max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <span className="text-xs font-black text-slate-800 truncate">
                              {brand.name}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                          {t("brandDirectory.productCount", {
                            count: brand.productCount ?? 0,
                          })}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-primary dark:group-hover:text-cyan-400 transition-colors">
                            {brand.name}
                          </h3>
                          <ArrowRight className="size-3.5 text-slate-400 group-hover:text-primary dark:group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                          {brand.description || t("brandDirectory.noDescription")}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default BrandPage;
