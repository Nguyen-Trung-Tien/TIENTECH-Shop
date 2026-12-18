import { Heart as FiHeart, ShoppingBag as FiShoppingBag } from "lucide-react";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { m as Motion, AnimatePresence } from "framer-motion";
import { AlertBanner, ErrorState, PageShell } from "../../components/ui";
import { getWishlistApi } from "../../api/wishlistApi";
import ProductCard from "../../components/ProductCard/ProductCard";
import { ProductCardSkeleton as SkeletonCard } from "../../components/Loading";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";

const WishlistPage = () => {
  const { t } = useTranslation("catalog");
  const [addingAll, setAddingAll] = useState(false);

  const {
    data: wishlist = [],
    isLoading: loading,
    error: queryError,
    refetch: fetchWishlist,
  } = useQuery({
    queryKey: ["wishlist", "list"],
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await getWishlistApi();
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || t("wishlist.loadError"));
      }
      return (res.data || [])
        .filter((item) => item?.product)
        .map((item) => ({
          ...item.product,
          image:
            item.product.images?.find((img) => img.isPrimary)?.imageUrl ||
            item.product.images?.[0]?.imageUrl,
          wishlists: [{ userId: item.userId }],
        }));
    },
  });

  const error = queryError
    ? queryError.message || t("wishlist.networkError")
    : null;

  const wishlistActions = wishlist.length > 0 ? (
    <>
      <button
        type="button"
        disabled={addingAll}
        onClick={async () => {
          if (addingAll) return;
          setAddingAll(true);
          const { addCart } = await import("../../api/cartApi");
          const { addCartItem } = await import("../../redux/cartSlice");
          const { store } = await import("../../redux/store");
          try {
            const inStockItems = wishlist.filter((item) => (item.totalStock ?? item.stock ?? 1) > 0);
            if (inStockItems.length === 0) {
              showWarningToast(t("wishlist.allOutOfStock"));
              return;
            }
            for (const item of inStockItems) {
              const defaultVariantId =
                item.hasVariants && Array.isArray(item.variants) && item.variants.length > 0
                  ? (item.variants.find((v) => (v.stock ?? 0) > 0)?.id || item.variants[0]?.id)
                  : null;
              const res = await addCart({
                productId: item.id,
                variantId: defaultVariantId,
                quantity: 1,
              });
              if (res?.errCode === 0 && res?.data) {
                store.dispatch(addCartItem(res.data));
              }
            }
            showSuccessToast(t("wishlist.addedCount", { count: inStockItems.length }));
          } catch (err) {
            showErrorToast(err, t("wishlist.addPartialError"));
          } finally {
            setAddingAll(false);
          }
        }}
        className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-xs font-black uppercase tracking-widest rounded-2xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <FiShoppingBag size={14} /> {addingAll ? t("wishlist.addingAll") : t("wishlist.addAllToCart")}
      </button>
      <div className="flex items-center gap-2 px-4 py-2.5 bg-primary/10 border border-primary/20 rounded-2xl">
        <span className="text-primary dark:text-primary-light font-black text-sm">{wishlist.length}</span>
        <span className="text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-widest leading-none">{t("wishlist.itemsLabel")}</span>
      </div>
    </>
  ) : null;

  return (
    <PageShell
      title={t("wishlist.title")}
      backTo="/"
      backLabel={t("wishlist.backHome")}
      actions={wishlistActions}
    >
      {wishlist.length > 0 && (
        <AlertBanner variant="error" message={error} onRetry={fetchWishlist} className="mb-6" />
      )}
      <AnimatePresence mode="wait">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5 md:gap-6 lg:gap-8">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : error && wishlist.length === 0 ? (
            <ErrorState
              title={t("wishlist.loadError")}
              description={error}
              onRetry={fetchWishlist}
            />
          ) : wishlist.length > 0 ? (
            <Motion.div 
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5 md:gap-6 lg:gap-8"
            >
                {wishlist.map((product, index) => (
                <Motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                >
                    <ProductCard product={product} />
                </Motion.div>
                ))}
            </Motion.div>
            ) : (
            <Motion.div 
                key="empty"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-2xl mx-auto bg-gray-50 dark:bg-gray-950 rounded-[3rem] p-12 md:p-20 text-center border border-slate-100 dark:border-gray-900 shadow-sm"
            >
                <div className="relative size-24 mx-auto mb-8">
                    <Motion.div 
                        animate={{ scale: [1, 1.2, 1] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="absolute inset-0 bg-primary/10 rounded-full blur-xl"
                    ></Motion.div>
                    <div className="relative w-full h-full bg-white dark:bg-gray-900 rounded-3xl shadow-lg border border-slate-100 dark:border-gray-800 flex items-center justify-center text-slate-200 dark:text-gray-700">
                        <FiHeart size={40} />
                    </div>
                </div>
                
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-4 uppercase tracking-tight">{t("wishlist.emptyTitle")}</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm md:text-base font-medium mb-10 max-w-sm mx-auto leading-relaxed">
                    {t("wishlist.emptyDescription")}
                </p>
                
                <Link to="/products" className="inline-block">
                    <button className="h-14 px-10 bg-primary text-white font-black text-sm rounded-2xl hover:bg-primary-hover shadow-xl shadow-primary/20 transition-all flex items-center gap-3 uppercase tracking-widest active:scale-95 cursor-pointer">
                        <FiShoppingBag size={18} />
                        {t("wishlist.exploreNow")}
                    </button>
                </Link>
            </Motion.div>
            )}
        </AnimatePresence>
    </PageShell>
  );
};

export default WishlistPage;
