import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getAllPayments, getPaymentSummary } from "../../../api/paymentApi";

export const paymentQueryKeys = {
  all: ["payments"] as const,
  list: (params: Record<string, unknown>) => ["payments", "list", params] as const,
  summary: (startDate: string, endDate: string) =>
    ["payments", "summary", startDate, endDate] as const,
};

interface ApiResult<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
  pagination?: {
    currentPage?: number;
    totalPages?: number;
    totalItems?: number;
  };
}

export const usePaymentsListQuery = (params: Record<string, unknown>) =>
  useQuery({
    queryKey: paymentQueryKeys.list(params),
    placeholderData: keepPreviousData,
    staleTime: 20 * 1000,
    queryFn: async () => {
      const res = (await getAllPayments(params)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Lỗi tải danh sách thanh toán");
      }
      return res;
    },
  });

export const usePaymentSummaryQuery = (startDate = "", endDate = "") =>
  useQuery({
    queryKey: paymentQueryKeys.summary(startDate, endDate),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = (await getPaymentSummary({ startDate, endDate })) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Lỗi tải tổng hợp thanh toán");
      }
      return res.data ?? null;
    },
  });

export const useInvalidatePayments = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all });
};
