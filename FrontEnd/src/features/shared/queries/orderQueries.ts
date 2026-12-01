import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getOrdersByUserId, getOrderById } from "../../../api/orderApi";

export const orderQueryKeys = {
  userOrders: (userId: string | number, page = 1, limit = 10, status = "") =>
    ["orders", "user", String(userId), page, limit, status] as const,
  detail: (orderId: string | number) => ["orders", "detail", String(orderId)] as const,
};

interface ApiResult<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
  pagination?: {
    totalPages?: number;
    totalItems?: number;
    currentPage?: number;
  };
  meta?: unknown;
}

export const useUserOrdersQuery = (
  userId?: string | number,
  page = 1,
  limit = 10,
  status = ""
) =>
  useQuery({
    queryKey: orderQueryKeys.userOrders(userId ?? "", page, limit, status),
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = (await getOrdersByUserId(userId, page, limit, status)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải danh sách đơn hàng.");
      }
      return res;
    },
  });

export const useOrderDetailQuery = (orderId?: string | number) =>
  useQuery({
    queryKey: orderQueryKeys.detail(orderId ?? ""),
    enabled: Boolean(orderId),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = (await getOrderById(orderId)) as unknown as ApiResult;
      if (res?.errCode !== 0 || !res?.data) {
        throw new Error(res?.errMessage || "Không tìm thấy thông tin đơn hàng.");
      }
      return res.data;
    },
  });

export const useInvalidateOrders = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["orders"] });
};
