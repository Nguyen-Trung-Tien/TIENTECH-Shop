import { Heart as FiHeart, ShoppingBag as FiShoppingBag } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { m as Motion, AnimatePresence } from "framer-motion";
import { AlertBanner, Button, EmptyState, ErrorState } from "../../components/ui";
import AccountLayout from "../../components/LayoutComponent/AccountLayout";
import { getWishlistApi } from "../../api/wishlistApi";
import ProductCard from "../../components/ProductCard/ProductCard";
import { ProductCardSkeleton as SkeletonCard } from "../../components/Loading";
import { showErrorToast, showSuccessToast, showWarningToast } from "../../utils/toastHelper";

const WishlistPage = () => {
  const { t } = useTranslation("catalog");
  const navigate = useNavigate();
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
        <Button
          variant="primary"
          size="sm"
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
        >
          <FiShoppingBag className="size-3.5" aria-hidden="true" />
          <span>{addingAll ? t("wishlist.addingAll") : t("wishlist.addAllToCart")}</span>
        </Button>
      <div className="h-9 inline-flex items-center gap-1.5 px-3 bg-primary/10 border border-primary/20 rounded-md tabular-nums">
        <span className="text-primary dark:text-primary-light font-bold text-xs">{wishlist.length}</span>
        <span className="text-[var(--text-muted)] text-[11px] font-semibold uppercase tracking-wider leading-none">{t("wishlist.itemsLabel")}</span>
      </div>
    </>
  ) : null;

  return (
    <AccountLayout
      title={t("wishlist.title")}
      actions={wishlistActions}
    >
      {wishlist.length > 0 && error && (
        <AlertBanner variant="error" message={error} onRetry={fetchWishlist} className="mb-4" />
      )}
      <AnimatePresence mode="wait">
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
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
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
            >
                {wishlist.map((product, index) => (
                <Motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.03, 0.2) }}
                >
                    <ProductCard product={product} />
                </Motion.div>
                ))}
            </Motion.div>
            ) : (
            <EmptyState
              icon={FiHeart}
              title={t("wishlist.emptyTitle")}
              description={t("wishlist.emptyDescription")}
              actionLabel={t("wishlist.exploreNow")}
              onAction={() => navigate("/products")}
            />
            )}
        </AnimatePresence>
    </AccountLayout>
  );
};

export default WishlistPage;
