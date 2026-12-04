import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getOrdersByUserId,
  getOrderById,
  updateOrderStatus,
} from "../../../api/orderApi";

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

export const useCancelOrderMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      orderId,
      reason = "",
    }: {
      orderId: string | number;
      reason?: string;
    }) => {
      const res = (await updateOrderStatus(
        orderId,
        "cancelled",
        reason,
      )) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        const err = new Error(res?.errMessage || "ORDER_CANCEL_FAILED");
        (err as Error & { response?: { data: ApiResult } }).response = {
          data: res,
        };
        throw err;
      }
      return res.data;
    },
    onSuccess: (updatedOrder, { orderId, reason }) => {
      queryClient.setQueryData(
        orderQueryKeys.detail(orderId),
        (prev: Record<string, unknown> | undefined) =>
          prev
            ? {
                ...prev,
                ...(updatedOrder && typeof updatedOrder === "object"
                  ? updatedOrder
                  : {}),
                status: "cancelled",
                cancelReason: reason || prev.cancelReason,
              }
            : prev,
      );
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
};
