import { useCallback, useMemo } from "react";
import { useSearchParams, useParams, useLocation } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { filterProductsApi } from "../api/productApi";

const ATTRIBUTE_KEYS = ["ram", "rom", "os", "screen", "battery", "refresh_rate"];
const NUMERIC_LIST_REGEX = /^\d+(,\d+)*$/;

/**
 * Hook quản lý danh sách sản phẩm với bộ lọc đa chiều,
 * đồng bộ URL SearchParams và TanStack Query (keepPreviousData).
 */
export const useProductList = (limit = 12) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { slug } = useParams();
  const location = useLocation();

  const isCategoryRoute = location.pathname.includes("/category/");
  const isBrandRoute = location.pathname.includes("/brand/");

  const currentPage = useMemo(() => {
    const parsed = Number(searchParams.get("page"));
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  }, [searchParams]);

  const filters = useMemo(() => {
    const q = searchParams.get("q") ?? searchParams.get("search") ?? "";
    const categoryParam =
      searchParams.get("category") ??
      searchParams.get("categoryId") ??
      (isCategoryRoute && slug ? slug : "");
    const brandParam =
      searchParams.get("brand") ??
      searchParams.get("brandId") ??
      (isBrandRoute && slug ? slug : "");

    const isFlashSaleVal =
      searchParams.get("isFlashSale") ||
      searchParams.get("flashSale") ||
      searchParams.get("sale") ||
      "";
    const inStockVal = searchParams.get("inStock") || "";

    const nextFilters = {
      q,
      search: q,
      category: categoryParam,
      brand: brandParam,
      categoryId: NUMERIC_LIST_REGEX.test(categoryParam) ? categoryParam : "",
      brandId: NUMERIC_LIST_REGEX.test(brandParam) ? brandParam : "",
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      inStock: inStockVal === "true" || inStockVal === "1" ? "true" : "",
      sort: searchParams.get("sort") || "newest",
      isFlashSale: isFlashSaleVal === "true" ? "true" : "",
      flashSale: isFlashSaleVal === "true" ? "true" : "",
      flashSaleOnly: isFlashSaleVal === "true",
    };

    const priceRange = searchParams.get("price");
    if (priceRange && priceRange.includes(",")) {
      const [min, max] = priceRange.split(",");
      if (!nextFilters.minPrice) nextFilters.minPrice = min;
      if (!nextFilters.maxPrice) nextFilters.maxPrice = max;
    }

    ATTRIBUTE_KEYS.forEach((key) => {
      const val = searchParams.get(key);
      if (val) nextFilters[key] = val;
    });

    return nextFilters;
  }, [searchParams, slug, isCategoryRoute, isBrandRoute]);

  const apiParams = useMemo(() => {
    const params = {
      search: filters.q,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      sort: filters.sort || "newest",
      inStock: filters.inStock === "true",
      isFlashSale: filters.flashSaleOnly,
      page: currentPage,
      limit,
    };

    if (filters.categoryId) params.categoryId = filters.categoryId;
    else if (filters.category) params.category = filters.category;

    if (filters.brandId) params.brandId = filters.brandId;
    else if (filters.brand) params.brand = filters.brand;

    ATTRIBUTE_KEYS.forEach((key) => {
      if (filters[key]) params[key] = filters[key];
    });

    return params;
  }, [filters, currentPage, limit]);

  const queryKey = useMemo(
    () => ["products", "catalog", apiParams],
    [apiParams],
  );

  const {
    data,
    isLoading,
    isFetching,
    isPlaceholderData,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey,
    staleTime: 30 * 1000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await filterProductsApi(apiParams);
      if (res?.errCode !== 0 && res?.success !== true) {
        throw new Error(res?.errMessage || "CATALOG_LOAD_ERROR");
      }

      const items = res.products || res.data || [];
      const pagination = res.pagination || res.meta?.pagination || {};
      return {
        items,
        total: Number(pagination.totalItems ?? pagination.total ?? items.length),
        currentPage: Number(pagination.currentPage) || currentPage,
        totalPages: Math.max(1, Number(pagination.totalPages) || 1),
      };
    },
  });

  const handleUpdateFilters = useCallback(
    (newFilters) => {
      const params = new URLSearchParams(searchParams);
      params.delete("page");
      params.delete("search");
      params.delete("categoryId");
      params.delete("brandId");
      params.delete("flashSale");
      params.delete("sale");

      Object.entries(newFilters).forEach(([key, value]) => {
        const paramKey =
          key === "search"
            ? "q"
            : key === "brandId"
              ? "brand"
              : key === "categoryId"
                ? "category"
                : key === "flashSale"
                  ? "isFlashSale"
                  : key;

        if (value && (Array.isArray(value) ? value.length > 0 : String(value).trim() !== "")) {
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

  const handlePageChange = useCallback(
    (nextPage) => {
      const params = new URLSearchParams(searchParams);
      if (nextPage > 1) {
        params.set("page", String(nextPage));
      } else {
        params.delete("page");
      }
      setSearchParams(params);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [searchParams, setSearchParams],
  );

  const handleClearFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  return {
    products: data?.items || [],
    total: data?.total ?? 0,
    loading: isLoading,
    isFetching,
    isPlaceholderData,
    currentPage: data?.currentPage ?? currentPage,
    totalPages: data?.totalPages ?? 1,
    error: queryError ? queryError.message : null,
    filters,
    handleUpdateFilters,
    handlePageChange,
    handleClearFilters,
    refetch,
  };
};
