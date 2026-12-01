import { useQuery } from "@tanstack/react-query";
import {
  getProductByIdApi,
  getProductBySlugApi,
  filterProductsApi,
  getFlashSaleProductsApi,
  getSmartRecommendationsApi,
} from "../../../api/productApi";

export const productQueryKeys = {
  detail: (idOrSlug: string | number) => ["product", "detail", String(idOrSlug)] as const,
  filter: (params: Record<string, unknown>) => ["product", "filter", params] as const,
  flashSale: (page = 1, limit = 12) => ["product", "flash-sale", page, limit] as const,
  smartRecs: (id: string | number, limit = 6) => ["product", "smart-recs", String(id), limit] as const,
};

interface ApiResult<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
  products?: unknown[];
  pagination?: unknown;
}

export const useProductDetailQuery = (idOrSlug?: string | number, bySlug = false) =>
  useQuery({
    queryKey: productQueryKeys.detail(idOrSlug ?? ""),
    enabled: Boolean(idOrSlug),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (bySlug
        ? await getProductBySlugApi(String(idOrSlug))
        : await getProductByIdApi(String(idOrSlug))) as unknown as ApiResult;
      if (res?.errCode !== 0 || !res?.data) {
        throw new Error(res?.errMessage || "Không tìm thấy sản phẩm.");
      }
      return res.data;
    },
  });

export const useFilteredProductsQuery = (params: Record<string, unknown>, enabled = true) =>
  useQuery({
    queryKey: productQueryKeys.filter(params),
    enabled,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = (await filterProductsApi(params)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải danh sách sản phẩm.");
      }
      return res;
    },
  });

export const useFlashSaleQuery = (page = 1, limit = 12) =>
  useQuery({
    queryKey: productQueryKeys.flashSale(page, limit),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (await getFlashSaleProductsApi(page, limit)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải Flash Sale.");
      }
      return res;
    },
  });

export const useSmartRecommendationsQuery = (productId?: string | number, limit = 6) =>
  useQuery({
    queryKey: productQueryKeys.smartRecs(productId ?? "", limit),
    enabled: Boolean(productId),
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = (await getSmartRecommendationsApi(String(productId), limit)) as unknown as ApiResult;
      return res?.errCode === 0 && Array.isArray(res.products) ? res.products : [];
    },
  });
