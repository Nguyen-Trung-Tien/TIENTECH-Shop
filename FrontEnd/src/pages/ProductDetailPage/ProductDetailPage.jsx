import { Zap as FiZap, Info as FiInfo, Cpu as FiCpu, Monitor as FiMonitor, Battery as FiBattery, Smartphone as FiSmartphone, Maximize as FiMaximize, MoreHorizontal as FiMoreHorizontal, Settings as FiSettings, ChevronRight as FiChevronRight, ShoppingCart as FiShoppingCart, Shield as FiShield, Gift as FiGift, PhoneCall as FiPhoneCall, CheckCircle2 as FiCheckCircle, Star } from "lucide-react";
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";
import { Link, useParams, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDispatch } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { setBuyNowCheckout } from "../../redux/checkoutSlice";
import {
  calculateDiscountPercent,
  calculateFinalPrice,
  calculateOriginalPrice,
} from "../../utils/priceHelper";
import { formatCurrency } from "../../utils/format";
import { DEFAULT_PRODUCT_IMAGE, handleImageError } from "../../utils/imageHelper";
import { recordRecentlyViewed } from "../../utils/recentlyViewed";
import { useProductDetail } from "../../hooks/useProductDetail";
import { useProductVariants, getVariantStock } from "../../hooks/useProductVariants";
import { useDocumentMeta } from "../../features/shared/hooks/useDocumentMeta";
import { showErrorToast, showSuccessToast, showWarningToast, showInfoToast } from "../../utils/toastHelper";
import { m as Motion, AnimatePresence } from "framer-motion";
import {
  addToWishlistApi,
  removeFromWishlistApi,
  checkWishlistStatusApi,
} from "../../api/wishlistApi";
import { EmptyState, ErrorState } from "../../components/ui/EmptyState";

const PricePredictionModal = React.lazy(
  () => import("../../components/PricePredictionModal/PricePredictionModal")
);

// Sub-components
import ImageGallery from "./components/ImageGallery";
import ProductInfo from "./components/ProductInfo";
import ProductDescriptionTabs from "./components/ProductDescriptionTabs";
import SmartRecommendations from "./components/SmartRecommendations";
import ProductDetailSkeleton from "./components/ProductDetailSkeleton";

const specIconMap = {
  screen: <FiMonitor className="size-4" />,
  cpu: <FiCpu className="size-4" />,
  ram: <FiSmartphone className="size-4" />,
  rom: <FiMaximize className="size-4" />,
  battery: <FiBattery className="size-4" />,
  os: <FiInfo className="size-4" />,
  refresh_rate: <FiZap className="size-4" />,
  connectivity: <FiMoreHorizontal className="size-4" />,
};

const specLabelMap = {
  screen: "Màn hình",
  cpu: "Vi xử lý (CPU)",
  ram: "Bộ nhớ RAM",
  rom: "Bộ nhớ trong",
  battery: "Dung lượng Pin",
  os: "Hệ điều hành",
  refresh_rate: "Tần số quét",
  connectivity: "Kết nối",
};

const VALID_TABS = new Set(["description", "specs", "reviews", "fengshui", "warranty"]);

const ProductDetailPage = () => {
  const { t } = useTranslation("catalog");
  const { slug } = useParams();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();
  const initialScrollResetRef = useRef("");
  const {
    product,
    loading,
    isError,
    isNotFound,
    refetchProduct,
    reviews,
    reviewsSummary,
    reviewPage,
    ratingFilter,
    hasImageFilter,
    pagination,
    reviewEligibility,
    changeReviewPage,
    changeReviewFilter,
    smartRecs,
    handleAddToCart,
    addingCart,
    user,
    handleReviewSubmit,
    submittingReview,
  } = useProductDetail(slug);

  const rawTab = searchParams.get("tab");
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "description";

  const handleTabChange = useCallback(
    (nextTab) => {
      const next = new URLSearchParams(searchParams);
      if (nextTab === "description") {
        next.delete("tab");
      } else {
        next.set("tab", nextTab);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleOpenReviewsTab = useCallback(() => {
    handleTabChange("reviews");
    document
      .getElementById("product-tabs-section")
      ?.scrollIntoView({ behavior: "smooth" });
  }, [handleTabChange]);

  useDocumentMeta({
    title: product?.name ? product.name : "Chi tiết sản phẩm",
    description: product?.name
      ? `Mua ${product.name} chính hãng tại TIENTECH Shop — xem thông số kỹ thuật, so sánh hiệu năng và dự báo giá AI.`
      : undefined,
    canonicalPath: slug ? `/product-detail/${slug}` : undefined,
  });

  useEffect(() => {
    if (product?.id) {
      recordRecentlyViewed(product);
    }
  }, [product]);

  const averageRating = useMemo(() => {
    if (
      reviewsSummary?.averageRating !== undefined &&
      reviewsSummary?.averageRating !== null
    ) {
      return Number(reviewsSummary.averageRating).toFixed(1);
    }
    return "5.0";
  }, [reviewsSummary]);

  const ratingStars = useMemo(() => {
    const fullStars = Math.floor(Number(averageRating));
    return (
      <span className="inline-flex items-center gap-0.5" aria-label={`${averageRating} trên 5 sao`}>
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={`size-3.5 ${
              i < fullStars
                ? "fill-amber-400 text-amber-400"
                : "fill-transparent text-slate-300 dark:text-slate-600"
            }`}
          />
        ))}
      </span>
    );
  }, [averageRating]);

  const {
    allAttributes,
    selectedAttributes,
    selectedVariant,
    displayVariant,
    onSelectAttribute,
    checkAttributeAvailability,
  } = useProductVariants(product);

  const [mainImage, setMainImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [flashSaleExpired, setFlashSaleExpired] = useState(false);
  const [showPrediction, setShowPrediction] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  const activeStock = useMemo(() => {
    if (!product) return 0;
    if (product.variants?.length > 0) {
      const target = selectedVariant || displayVariant;
      return target ? getVariantStock(target) : 0;
    }
    return Number(product.totalStock ?? product.stock ?? product.stock_quantity ?? 0);
  }, [product, selectedVariant, displayVariant]);

  const prevVariantIdRef = useRef(null);
  useEffect(() => {
    const currentId = selectedVariant?.id ?? null;
    if (prevVariantIdRef.current !== null && currentId !== null && prevVariantIdRef.current !== currentId) {
      setQuantity(1);
    }
    if (currentId !== null) {
      prevVariantIdRef.current = currentId;
    }
  }, [selectedVariant?.id]);

  useEffect(() => {
    setQuantity(1);
  }, [slug]);

  useEffect(() => {
    if (activeStock > 0 && quantity > activeStock) {
      setQuantity(activeStock);
    }
  }, [activeStock, quantity]);

  const queryClient = useQueryClient();
  const wishlistQuery = useQuery({
    queryKey: ["wishlist", "status", product?.id, user?.id],
    enabled: Boolean(user?.id && product?.id),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await checkWishlistStatusApi(product.id);
      return res?.errCode === 0 || res?.success === true
        ? Boolean(res.isInWishlist ?? res.data?.isInWishlist)
        : false;
    },
  });
  const isWishlisted = Boolean(wishlistQuery.data);

  const toggleWishlistMutation = useMutation({
    mutationFn: async (currentlyWishlisted) => {
      if (currentlyWishlisted) {
        return removeFromWishlistApi(product.id);
      }
      return addToWishlistApi(product.id);
    },
    onSuccess: (_, currentlyWishlisted) => {
      queryClient.setQueryData(
        ["wishlist", "status", product?.id, user?.id],
        !currentlyWishlisted,
      );
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      if (currentlyWishlisted) {
        showInfoToast("Đã xóa khỏi danh sách yêu thích");
      } else {
        showSuccessToast("Đã thêm vào danh sách yêu thích");
      }
    },
    onError: (err) => {
      showErrorToast(err, "Không thể cập nhật danh sách yêu thích");
    },
  });
  const loadingWishlist = toggleWishlistMutation.isPending;

  useLayoutEffect(() => {
    if (hash) return;
    const targetKey = `${slug || ""}:${loading ? "loading" : "ready"}`;
    if (initialScrollResetRef.current === targetKey) return;
    initialScrollResetRef.current = targetKey;

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [slug, loading, hash]);

  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 450);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Specifications logic - Normalized and Merged
  const mergedSpecs = useMemo(() => {
    if (!product) return [];
    const specsMap = new Map();

    const parseSpecsObj = (raw) => {
      if (!raw) return {};
      if (typeof raw === "string") {
        try {
          return JSON.parse(raw);
        } catch {
          return {};
        }
      }
      return typeof raw === "object" ? raw : {};
    };

    // 1. Relational Product Attributes
    if (Array.isArray(product.attributes)) {
      product.attributes.forEach((a) => {
        if (a.attribute && a.value) {
          const code = (a.attribute.code || "").toLowerCase();
          specsMap.set(code, {
            name: a.attribute.name || specLabelMap[code] || code,
            value: String(a.value).trim(),
            icon: specIconMap[code] || <FiSettings className="size-4" />,
          });
        }
      });
    }

    // 2. Product Specifications (JSON field: specs or specifications)
    const mainSpecsObj = parseSpecsObj(product.specs ?? product.specifications);
    Object.entries(mainSpecsObj).forEach(([key, value]) => {
      if (!value || String(value).trim() === "") return;
      const normalizedKey = key.toLowerCase();
      const existing = specsMap.get(normalizedKey);
      if (!existing) {
        specsMap.set(normalizedKey, {
          name: specLabelMap[normalizedKey] || key,
          value: String(value).trim(),
          icon: specIconMap[normalizedKey] || <FiInfo className="size-4" />,
        });
      } else {
        specsMap.set(normalizedKey, {
          ...existing,
          value: String(value).trim(),
        });
      }
    });

    // 3. Relational Display Variant Attributes
    if (displayVariant && Array.isArray(displayVariant.attributes)) {
      displayVariant.attributes.forEach((a) => {
        if (a.attribute && a.value) {
          const code = (a.attribute.code || "").toLowerCase();
          specsMap.set(code, {
            name: a.attribute.name || specLabelMap[code] || code,
            value: String(a.value).trim(),
            icon: specIconMap[code] || <FiSettings className="size-4" />,
          });
        }
      });
    }

    // 4. Display Variant Specifications
    if (displayVariant) {
      const variantSpecsObj = parseSpecsObj(displayVariant.specifications);
      Object.entries(variantSpecsObj).forEach(([key, value]) => {
        if (!value || String(value).trim() === "") return;
        const normalizedKey = key.toLowerCase();
        specsMap.set(normalizedKey, {
          name: specLabelMap[normalizedKey] || key,
          value: String(value).trim(),
          icon: specIconMap[normalizedKey] || <FiInfo className="size-4" />,
        });
      });
    }

    return Array.from(specsMap.values());
  }, [product, displayVariant]);

  useEffect(() => {
    if (product?.images?.length > 0) {
      const primary =
        product.images.find((img) => img.isPrimary) || product.images[0];
      setMainImage(primary.imageUrl);
    }
  }, [product]);

  const flashSaleEndDate = product?.flashSale?.endDate ?? product?.flashSaleEnd ?? null;
  const rawFlashSaleActive = Boolean(
    product?.flashSale?.isActive ?? product?.flashSaleActive,
  );

  useEffect(() => {
    setFlashSaleExpired(false);
    if (!rawFlashSaleActive || !flashSaleEndDate) return undefined;
    const msRemaining = new Date(flashSaleEndDate).getTime() - Date.now();
    if (msRemaining <= 0) {
      setFlashSaleExpired(true);
      return undefined;
    }
    const timeoutId = window.setTimeout(
      () => setFlashSaleExpired(true),
      Math.min(msRemaining, 2_147_483_647),
    );
    return () => window.clearTimeout(timeoutId);
  }, [rawFlashSaleActive, flashSaleEndDate]);

  useEffect(() => {
    if (displayVariant) {
      const variantImg = product?.images?.find(
        (img) => img.variantId === displayVariant.id,
      );
      if (variantImg) setMainImage(variantImg.imageUrl);
      else if (displayVariant.imageUrl) setMainImage(displayVariant.imageUrl);
    }
  }, [displayVariant, product]);

  const displayImages = useMemo(() => {
    if (!product?.images) return [];
    if (!selectedVariant) return product.images;
    const variantImages = product.images.filter(
      (img) => img.variantId === selectedVariant.id,
    );
    return variantImages.length > 0 ? variantImages : product.images;
  }, [product, selectedVariant]);

  if (loading) {
    return <ProductDetailSkeleton />;
  }

  if (isError && !isNotFound) {
    return (
      <div className="container-custom py-12 md:py-20 max-w-xl mx-auto">
        <ErrorState
          title={t("productDetail.errorTitle", { defaultValue: "Không thể tải thông tin sản phẩm" })}
          description={t("productDetail.errorDescription", {
            defaultValue: "Đã xảy ra sự cố kết nối máy chủ. Vui lòng thử lại sau.",
          })}
          retryText={t("products.retry", { defaultValue: "Thử lại" })}
          onRetry={() => refetchProduct()}
        />
      </div>
    );
  }

  if (!product || isNotFound) {
    return (
      <div className="container-custom py-12 md:py-20 max-w-xl mx-auto">
        <EmptyState
          icon={FiInfo}
          title={t("productDetail.notFoundTitle", { defaultValue: "Sản phẩm không tồn tại" })}
          description={t("productDetail.notFoundDescription", {
            defaultValue: "Sản phẩm này có thể đã bị gỡ, hết kinh doanh hoặc đường dẫn không chính xác.",
          })}
          actionText={t("productDetail.backHome", { defaultValue: "Quay lại trang chủ" })}
          onAction={() => navigate("/")}
          secondaryActionText={t("productDetail.browseCatalog", { defaultValue: "Xem tất cả sản phẩm" })}
          onSecondaryAction={() => navigate("/products")}
        />
      </div>
    );
  }

  const handleWishlist = async () => {
    if (!user) return showWarningToast("Vui lòng đăng nhập để lưu sản phẩm!");
    await toggleWishlistMutation.mutateAsync(isWishlisted);
  };

  const handleBuyNow = async () => {
    if (product?.variants?.length > 0 && !selectedVariant) {
      showErrorToast("Vui lòng chọn loại sản phẩm (Màu sắc, kích thước...)");
      return;
    }
    if (activeStock <= 0) {
      showWarningToast("Sản phẩm hiện đã hết hàng!");
      return;
    }

    const safeQty = Math.max(1, Math.min(activeStock, quantity));
    const activeVariant = selectedVariant || null;
    const buyNowItem = {
      id: `buynow_${product.id}_${activeVariant?.id || "base"}`,
      productId: product.id,
      variantId: activeVariant?.id || null,
      quantity: safeQty,
      product,
      variant: activeVariant,
      finalPrice: currentPrice,
    };

    dispatch(setBuyNowCheckout([buyNowItem]));
    if (!user) {
      showInfoToast("Vui lòng đăng nhập để hoàn tất đơn hàng!");
      navigate("/login?redirect=/checkout");
      return;
    }

    navigate("/checkout", {
      state: { selectedItems: [buyNowItem], mode: "buy_now" },
    });
  };

  const onAddToCart = (e) => {
    e?.preventDefault?.();
    if (product?.variants?.length > 0 && !selectedVariant) {
      showErrorToast("Vui lòng chọn loại sản phẩm (Màu sắc, kích thước...)");
      return;
    }
    if (activeStock <= 0) {
      showWarningToast("Sản phẩm hiện đã hết hàng!");
      return;
    }
    const safeQty = Math.max(1, Math.min(activeStock, quantity));
    const itemId = product?.variants?.length > 0 ? selectedVariant?.id : null;
    handleAddToCart(itemId, safeQty);
  };

  const isFlashSale = Boolean(
    rawFlashSaleActive &&
      flashSaleEndDate &&
      !flashSaleExpired &&
      new Date(flashSaleEndDate).getTime() > Date.now(),
  );
  const flashSalePrice = Number(
    product?.flashSale?.price ?? product?.flashSalePrice ?? 0,
  );
  const flashNormalizedProduct = product
    ? {
        ...product,
        isFlashSale,
        flashSalePrice,
        basePrice: Number(
          product.originalPrice || product.basePrice || product.price || 0,
        ),
      }
    : null;
  const originalPrice = flashNormalizedProduct
    ? calculateOriginalPrice(flashNormalizedProduct, displayVariant)
    : 0;

  let currentPrice = originalPrice;
  let discountPercent = 0;

  if (flashNormalizedProduct && isFlashSale && flashSalePrice > 0) {
    currentPrice = calculateFinalPrice(flashNormalizedProduct, displayVariant);
    discountPercent = calculateDiscountPercent(
      flashNormalizedProduct,
      displayVariant,
    );
  } else {
    const variantDisc =
      displayVariant?.discount != null && Number(displayVariant.discount) > 0
        ? Number(displayVariant.discount)
        : 0;

    if (
      displayVariant &&
      Number(displayVariant.salePrice) > 0 &&
      Number(displayVariant.salePrice) < originalPrice
    ) {
      currentPrice = Number(displayVariant.salePrice);
      discountPercent = Math.round(
        ((originalPrice - currentPrice) / originalPrice) * 100,
      );
    } else if (variantDisc > 0) {
      discountPercent = variantDisc;
      currentPrice = Math.round(originalPrice * (1 - discountPercent / 100));
    } else {
      discountPercent = Number(
        product?.discountPercent ||
          product?.discount ||
          0,
      );
      if (discountPercent > 0 && originalPrice > 0) {
        currentPrice = Math.round(originalPrice * (1 - discountPercent / 100));
      }
    }
  }

  return (
    <div className="container-custom pt-4 sm:pt-6 pb-24 md:pb-8 flex-1 min-w-0 [overflow-anchor:none]">
      {/* Editorial Breadcrumb with Auspicious Status */}
      <nav className="flex items-center justify-between text-xs text-slate-400 dark:text-dark-text-secondary mb-4 pb-2.5 border-b border-slate-100 dark:border-dark-border">
        <div className="flex items-center space-x-2 truncate min-w-0">
          <Link
            to="/"
            className="hover:text-primary transition-colors shrink-0"
          >
            Trang chủ
          </Link>
          <FiChevronRight className="size-3 shrink-0" />
          <Link
            to="/products"
            className="hover:text-primary transition-colors shrink-0"
          >
            Sản phẩm
          </Link>
          <FiChevronRight className="size-3 shrink-0" />
          <span className="text-slate-800 dark:text-white font-semibold truncate max-w-[200px] sm:max-w-md">
            {product.name}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0 text-[11px] text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-900/50 font-bold">
          <FiZap className="size-3 fill-current" /> Chính Hãng 100%
        </div>
      </nav>

      {/* Tier 1: Hero Showcase & Buy Center (5 : 7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <ImageGallery
          mainImage={mainImage}
          setMainImage={setMainImage}
          displayImages={displayImages}
          discountPercent={discountPercent}
          productName={product.name}
        />

        <ProductInfo
          product={product}
          isFlashSale={isFlashSale}
          flashSaleEndDate={flashSaleEndDate}
          currentPrice={currentPrice}
          originalPrice={originalPrice}
          discountPercent={discountPercent}
          ratingStars={ratingStars}
          averageRating={averageRating}
          allAttributes={allAttributes}
          selectedAttributes={selectedAttributes}
          onSelectAttribute={onSelectAttribute}
          checkAttributeAvailability={checkAttributeAvailability}
          onAddToCart={onAddToCart}
          handleBuyNow={handleBuyNow}
          handleWishlist={handleWishlist}
          isWishlisted={isWishlisted}
          loadingWishlist={loadingWishlist}
          setShowPrediction={setShowPrediction}
          selectedVariant={selectedVariant}
          displayVariant={displayVariant}
          addingCart={addingCart}
          activeStock={activeStock}
          quantity={quantity}
          onQuantityChange={setQuantity}
          onOpenReviewsTab={handleOpenReviewsTab}
          reviewsTotal={reviewsSummary?.totalReviews ?? 0}
        />
      </div>

      {/* Tier 2: Interactive Content Tabs & Trust Sidebar (8 : 4 Grid Layout) */}
      <div id="product-tabs-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 mt-12 items-start">
        {/* Main Content Sanctuary (8 cols) */}
        <div className="lg:col-span-8 min-w-0">
          <ProductDescriptionTabs
            product={product}
            mergedSpecs={mergedSpecs}
            displayVariant={displayVariant}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            reviews={reviews}
            reviewsSummary={reviewsSummary}
            user={user}
            pagination={pagination}
            reviewPage={reviewPage}
            ratingFilter={ratingFilter}
            hasImageFilter={hasImageFilter}
            onPageChange={changeReviewPage}
            onFilterChange={changeReviewFilter}
            onSubmitReview={handleReviewSubmit}
            submittingReview={submittingReview}
            reviewEligibility={reviewEligibility}
          />
        </div>

        {/* Wealth & Trust Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Privilege & Auspicious Gift Box */}
          <div className="p-5 rounded-3xl bg-gradient-to-br from-amber-500/10 via-white to-primary/5 dark:from-dark-card dark:to-dark-surface border border-amber-200/80 dark:border-dark-border shadow-xs space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-black text-amber-800 dark:text-amber-400 uppercase tracking-wider">
              <FiGift className="size-4" /> Đặc Quyền Setup &amp; Bảo Hành
            </div>

            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <FiCheckCircle className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Tặng gói vệ sinh &amp; bảo dưỡng phần cứng định kỳ miễn phí 1 năm</span>
              </li>
              <li className="flex items-start gap-2">
                <FiCheckCircle className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Giảm ngay 20% khi mua kèm phụ kiện đồng bộ góc setup</span>
              </li>
              <li className="flex items-start gap-2">
                <FiCheckCircle className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Giao hàng niêm phong nguyên seal, đóng thùng chống sốc 3 lớp</span>
              </li>
            </ul>
          </div>

          {/* Diamond Warranty Assurance */}
          <div className="p-5 rounded-3xl bg-white dark:bg-dark-surface border border-slate-200/80 dark:border-dark-border shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              <FiShield className="text-primary size-4" /> Bảo Chứng Kim Cương
            </div>
            <p className="text-xs text-slate-500 dark:text-dark-text-secondary leading-relaxed">
              Mọi sản phẩm bán ra tại TIENTECH đều được cấp mã bảo hành điện tử chính hãng, bảo vệ quyền lợi trọn vẹn cho khách hàng.
            </p>
            <div className="pt-2 border-t border-slate-100 dark:border-dark-border flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
              <span>Đổi trả 30 ngày</span>
              <span className="text-emerald-600 dark:text-emerald-400">Không lý do</span>
            </div>
          </div>

          {/* Hotline & Dedicated Support */}
          <div className="p-4.5 rounded-3xl bg-slate-50 dark:bg-dark-card border border-slate-100 dark:border-dark-border flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm shadow-primary/25">
                <FiPhoneCall size={18} />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-dark-text-secondary uppercase">
                  Chuyên viên hỗ trợ 24/7
                </div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  1800 6868 (Miễn cước)
                </div>
              </div>
            </div>
            <a
              href="tel:18006868"
              className="px-3 py-1.5 text-xs font-bold text-primary dark:text-primary-light bg-white dark:bg-dark-surface border border-slate-200 dark:border-dark-border rounded-xl hover:shadow-xs transition"
            >
              Gọi ngay
            </a>
          </div>
        </div>
      </div>

      {/* Tier 3: Related Products & AI Recommendations */}
      <SmartRecommendations smartRecs={smartRecs} />

      {/* AI Price Prediction Modal */}
      {showPrediction && (
        <React.Suspense fallback={null}>
          <PricePredictionModal
            productId={product?.id}
            isOpen={showPrediction}
            onClose={() => setShowPrediction(false)}
          />
        </React.Suspense>
      )}

      {/* Floating Sticky Buy Bar */}
      <AnimatePresence>
        {showStickyBar && (
          <Motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-dark-surface/92 backdrop-blur-xl border-t border-slate-200/80 dark:border-dark-border shadow-2xl pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] px-3 sm:px-4"
          >
            <div className="container-custom flex items-center justify-between gap-2.5 sm:gap-4 min-w-0">
              {/* Product Short Info */}
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={mainImage || product?.thumbnail || DEFAULT_PRODUCT_IMAGE}
                  alt={product?.name}
                  onError={handleImageError}
                  className="size-11 object-cover rounded-xl bg-slate-100 dark:bg-dark-card shrink-0 border border-slate-200/80 dark:border-dark-border"
                />
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {product?.name}
                  </h4>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400 tabular-nums truncate">
                      {formatCurrency(currentPrice)}
                    </span>
                    {discountPercent > 0 && (
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 line-through tabular-nums hidden sm:inline">
                        {formatCurrency(originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onAddToCart}
                  disabled={addingCart || activeStock <= 0 || (!selectedVariant && product?.variants?.length > 0)}
                  aria-label={
                    activeStock <= 0
                      ? t("products.outOfStock", { defaultValue: "Hết hàng" })
                      : t("products.addToCart", { defaultValue: "Thêm vào giỏ" })
                  }
                  className="flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-3 sm:px-4 py-2 text-xs font-bold text-primary dark:text-primary-light bg-primary/10 hover:bg-primary hover:text-white rounded-xl transition border border-primary/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FiShoppingCart className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {addingCart
                      ? t("products.adding", { defaultValue: "Đang xử lý..." })
                      : activeStock <= 0
                        ? t("products.outOfStock", { defaultValue: "Hết hàng" })
                        : t("products.addToCart", { defaultValue: "Thêm vào giỏ" })}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={addingCart || activeStock <= 0 || (!selectedVariant && product?.variants?.length > 0)}
                  className="min-h-[40px] px-4 sm:px-6 py-2 text-xs font-extrabold text-white bg-gradient-to-r from-primary via-indigo-600 to-primary hover:opacity-95 rounded-xl shadow-md shadow-primary/25 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t("products.buyNow", { defaultValue: "Mua ngay" })}
                </button>
              </div>
            </div>
          </Motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProductDetailPage;
