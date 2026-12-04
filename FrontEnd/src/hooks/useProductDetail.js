import { useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { showErrorToast, showSuccessToast, showWarningToast } from "../utils/toastHelper";
import {
  getProductBySlugApi,
  getSmartRecommendationsApi,
} from "../api/productApi";
import { addCart } from "../api/cartApi";
import { addCartItem, addGuestCartItem } from "../redux/cartSlice";
import { buildGuestCartItem } from "../utils/guestCart";
import { getReviewsByProductApi, createReviewApi } from "../api/reviewApi";

const DEFAULT_REVIEWS_SUMMARY = {
  totalReviews: 0,
  averageRating: 5.0,
  ratingCounts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
};

const DEFAULT_PAGINATION = {
  totalPages: 1,
  currentPage: 1,
  totalItems: 0,
};

export const useProductDetail = (slug) => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector((state) => state.user.user);
  const userId = user?.id;

  const [reviewPage, setReviewPage] = useState(1);
  const [ratingFilter, setRatingFilter] = useState("");
  const [hasImageFilter, setHasImageFilter] = useState(false);

  const productQuery = useQuery({
    queryKey: ["product", "detail", slug],
    enabled: Boolean(slug),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await getProductBySlugApi(slug);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Không tìm thấy sản phẩm!");
      }
      const productData = res.product || res.data;
      if (!productData) {
        throw new Error("Không tìm thấy sản phẩm!");
      }
      return productData;
    },
  });

  const product = productQuery.data ?? null;
  const productId = product?.id;

  const reviewsQuery = useQuery({
    queryKey: ["product", "reviews", productId, reviewPage, ratingFilter, hasImageFilter],
    enabled: Boolean(productId),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await getReviewsByProductApi(
        productId,
        reviewPage,
        5,
        ratingFilter,
        hasImageFilter,
      );
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Không thể tải đánh giá");
      }
      return {
        reviews: res.data || [],
        summary: res.summary || res.meta?.summary || DEFAULT_REVIEWS_SUMMARY,
        pagination: res.pagination || res.meta?.pagination || DEFAULT_PAGINATION,
      };
    },
  });

  const smartRecsQuery = useQuery({
    queryKey: ["product", "smart-recs", productId],
    enabled: Boolean(productId),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = await getSmartRecommendationsApi(productId, 4);
      if (res?.errCode === 0 || res?.success === true) {
        return res.products || res.data || [];
      }
      return [];
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async ({ variantId, quantity }) => {
      const res = await addCart({
        productId: product.id,
        variantId: variantId || null,
        quantity,
      });
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Không thể thêm vào giỏ hàng");
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const createReviewMutation = useMutation({
    mutationFn: async (reviewData) => {
      const res = await createReviewApi({
        productId: product.id,
        ...reviewData,
      });
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Không thể gửi đánh giá");
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["product", "reviews", productId] });
    },
  });

  const changeReviewPage = useCallback((page) => {
    setReviewPage(page);
  }, []);

  const changeReviewFilter = useCallback((rating, hasImage = false) => {
    setRatingFilter(rating);
    setHasImageFilter(hasImage);
    setReviewPage(1);
  }, []);

  const fetchReviews = useCallback(
    async (page = 1, rating = ratingFilter, hasImage = hasImageFilter) => {
      setReviewPage(page);
      setRatingFilter(rating);
      setHasImageFilter(hasImage);
      if (productId) {
        await queryClient.invalidateQueries({
          queryKey: ["product", "reviews", productId],
        });
      }
    },
    [productId, ratingFilter, hasImageFilter, queryClient],
  );

  const handleAddToCart = async (variantId, quantity = 1, showToast = true) => {
    if (!variantId && product?.variants?.length > 0) {
      showWarningToast("Vui lòng chọn phiên bản sản phẩm!");
      return null;
    }

    const selectedVariant = variantId
      ? product?.variants?.find((v) => Number(v.id) === Number(variantId)) || null
      : null;

    if (!userId) {
      const guestItem = buildGuestCartItem({
        product,
        variant: selectedVariant,
        quantity,
      });
      dispatch(
        addGuestCartItem({
          product,
          variant: selectedVariant,
          quantity,
        }),
      );
      if (showToast) {
        showSuccessToast("Đã thêm vào giỏ hàng!");
      }
      return guestItem;
    }

    try {
      const itemData = await addToCartMutation.mutateAsync({ variantId, quantity });
      dispatch(addCartItem(itemData));
      if (showToast) {
        showSuccessToast("Đã thêm vào giỏ hàng!");
      }
      return itemData;
    } catch (err) {
      showErrorToast(err, "Không thể thêm vào giỏ hàng!");
      return null;
    }
  };

  const handleReviewSubmit = async (reviewData) => {
    if (!user) return showWarningToast("Vui lòng đăng nhập để đánh giá!");
    try {
      await createReviewMutation.mutateAsync(reviewData);
      showSuccessToast("Cảm ơn bạn đã đánh giá!");
      setReviewPage(1);
      return true;
    } catch (err) {
      showErrorToast(err, "Không thể gửi đánh giá lúc này");
      return false;
    }
  };

  return {
    product,
    loading: productQuery.isLoading,
    reviews: reviewsQuery.data?.reviews ?? [],
    reviewsSummary: reviewsQuery.data?.summary ?? DEFAULT_REVIEWS_SUMMARY,
    reviewPage,
    ratingFilter,
    hasImageFilter,
    pagination: reviewsQuery.data?.pagination ?? DEFAULT_PAGINATION,
    changeReviewPage,
    changeReviewFilter,
    fetchReviews,
    smartRecs: smartRecsQuery.data ?? [],
    addingCart: addToCartMutation.isPending,
    submittingReview: createReviewMutation.isPending,
    handleAddToCart,
    handleReviewSubmit,
    user,
  };
};
