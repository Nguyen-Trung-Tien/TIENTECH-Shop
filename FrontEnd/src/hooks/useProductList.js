import { useCallback, useMemo } from "react";
import { useSearchParams, useParams, useLocation } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { filterProductsApi } from "../api/productApi";

// Định nghĩa danh sách các thuộc tính lọc hỗ trợ
const ATTRIBUTE_KEYS = ["ram", "rom", "os", "screen", "battery", "refresh_rate"];

/**
 * Hook quản lý danh sách sản phẩm với bộ lọc nâng cao (TanStack Query + URL State Sync)
 */
export const useProductList = (limit = 12) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { slug } = useParams();
  const location = useLocation();

  // Xác định type từ URL path
  const isCategory = location.pathname.includes("/category/");
  const isBrand = location.pathname.includes("/brand/");

  const initialUrlPage = useMemo(() => {
    const parsed = Number(searchParams.get("page"));
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  }, [searchParams]);

  // Lấy các filter từ URL
  const filtersFromUrl = useMemo(() => {
    const isFlashSaleVal =
      searchParams.get("isFlashSale") ||
      searchParams.get("flashSale") ||
      searchParams.get("sale") ||
      "";

    const filters = {
      search: searchParams.get("search") || "",
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      sort: searchParams.get("sort") || "",
      // Luôn lấy từ SearchParams trước để ủng hộ việc đa chọn
      brandId: searchParams.get("brandId") || "",
      categoryId: searchParams.get("categoryId") || "",
      isFlashSale: isFlashSaleVal,
      flashSale: isFlashSaleVal,
      flashSaleOnly: isFlashSaleVal === "true" || isFlashSaleVal === true,
    };

    // Hỗ trợ fallback cho tham số 'price' dạng 'min,max' nếu có
    const priceRange = searchParams.get("price");
    if (priceRange && priceRange.includes(",")) {
      const [min, max] = priceRange.split(",");
      if (!filters.minPrice) filters.minPrice = min;
      if (!filters.maxPrice) filters.maxPrice = max;
    }

    // Nếu không có trong SearchParams nhưng có trong URL slug (trang Brand/Category) hoặc ?category= / ?brand=
    const brandQuery = searchParams.get("brand");
    const categoryQuery = searchParams.get("category");
    if (!filters.brandId) {
      if (isBrand && slug) filters.brand = slug;
      else if (brandQuery) filters.brand = brandQuery;
    }
    if (!filters.categoryId) {
      if (isCategory && slug) filters.category = slug;
      else if (categoryQuery) filters.category = categoryQuery;
    }

    // Thêm các thuộc tính động
    ATTRIBUTE_KEYS.forEach((key) => {
      const val = searchParams.get(key);
      if (val) filters[key] = val;
    });

    return filters;
  }, [searchParams, slug, isCategory, isBrand]);

  const isFlashSaleActive =
    filtersFromUrl.isFlashSale === "true" ||
    filtersFromUrl.flashSale === "true" ||
    filtersFromUrl.flashSaleOnly === true;

  const queryKey = useMemo(
    () => ["products", "list", { ...filtersFromUrl, isFlashSale: isFlashSaleActive, limit }],
    [filtersFromUrl, isFlashSaleActive, limit],
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    error: queryError,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey,
    initialPageParam: initialUrlPage,
    staleTime: 60 * 1000,
    queryFn: async ({ pageParam = 1 }) => {
      const res = await filterProductsApi({
        ...filtersFromUrl,
        isFlashSale: isFlashSaleActive,
        page: pageParam,
        limit,
      });

      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "Lỗi tải sản phẩm");
      }

      const items = res.products || res.data || [];
      const pagination = res.pagination || res.meta?.pagination || {};
      return {
        items,
        currentPage: Number(pagination.currentPage) || pageParam,
        totalPages: Number(pagination.totalPages) || 1,
      };
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.currentPage < lastPage.totalPages) {
        return lastPage.currentPage + 1;
      }
      return undefined;
    },
  });

  const products = useMemo(
    () => (data?.pages ? data.pages.flatMap((page) => page.items) : []),
    [data],
  );

  const lastPage = data?.pages?.[data.pages.length - 1];
  const currentPage = lastPage?.currentPage ?? initialUrlPage;
  const totalPages = lastPage?.totalPages ?? 1;

  const handleUpdateFilters = useCallback(
    (newFilters) => {
      const params = new URLSearchParams(searchParams);
      params.delete("page");

      Object.entries(newFilters).forEach(([key, value]) => {
        const paramKey =
          key === "brand" ? "brandId" : key === "category" ? "categoryId" : key;

        if (value && (Array.isArray(value) ? value.length > 0 : true)) {
          if (Array.isArray(value)) params.set(paramKey, value.join(","));
          else params.set(paramKey, String(value));
        } else {
          params.delete(paramKey);
        }
      });

      setSearchParams(params);
    },
    [searchParams, setSearchParams],
  );

  const handleLoadMore = useCallback(async () => {
    if (hasNextPage && !isFetchingNextPage) {
      const nextPage = currentPage + 1;
      const params = new URLSearchParams(searchParams);
      params.set("page", String(nextPage));
      setSearchParams(params, { replace: true });
      await fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, currentPage, searchParams, setSearchParams, fetchNextPage]);

  return {
    products,
    loading: isLoading,
    loadingMore: isFetchingNextPage,
    currentPage,
    totalPages,
    error: queryError ? "Không thể kết nối máy chủ. Vui lòng thử lại." : "",
    filters: filtersFromUrl,
    handleUpdateFilters,
    handleLoadMore,
  };
};
