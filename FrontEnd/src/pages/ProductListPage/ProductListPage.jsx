import React, { useMemo } from "react";
import { useParams, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import AllProducts from "../../components/AllProducts/AllProduct";
import Breadcrumbs from "../../components/Breadcrumbs/Breadcrumbs";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";

const ProductListPage = () => {
  const { t } = useTranslation("catalog");
  const { slug } = useParams();
  const location = useLocation();

  const isCategory = location.pathname.includes("/category/");
  const isBrand = location.pathname.includes("/brand/");

  const pageTitle = useMemo(() => {
    if (isCategory && slug) return slug.replace(/-/g, " ").toUpperCase();
    if (isBrand && slug) {
      return `${t("products.brandPrefix")}: ${slug.replace(/-/g, " ").toUpperCase()}`;
    }
    return t("products.allProductsTitle");
  }, [isCategory, isBrand, slug, t]);

  useDocumentMeta({
    title: pageTitle,
    description: t("products.subtitle"),
    canonicalPath: location.pathname,
  });

  return (
    <div className="flex-1 bg-surface-50 dark:bg-dark-bg transition-colors duration-300 overflow-x-clip">
      {/* Page Header */}
      <section className="bg-white dark:bg-dark-surface text-slate-900 dark:text-white pt-6 pb-8 border-b border-slate-200/80 dark:border-dark-border transition-colors duration-300">
        <div className="container-custom">
          <div className="max-w-3xl min-w-0">
            <div className="mb-3 text-slate-500 dark:text-slate-300">
              <Breadcrumbs />
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-2 uppercase break-words">
              {pageTitle}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed max-w-xl">
              {t("products.subtitle")}
            </p>
          </div>
        </div>
      </section>

      <div className="py-6 md:py-8">
        <AllProducts />
      </div>
    </div>
  );
};

export default ProductListPage;
