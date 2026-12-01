import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getContactTicketsApi, getMyContactTicketsApi } from "../../../api/contactApi";

export const contactQueryKeys = {
  all: ["contact-tickets"] as const,
  adminList: (params: Record<string, unknown>) => ["contact-tickets", "admin", params] as const,
  myList: (params: Record<string, unknown>) => ["contact-tickets", "my", params] as const,
};

interface ApiResult<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
  counts?: Record<string, number>;
  pagination?: {
    totalPages?: number;
    totalItems?: number;
  };
}

export const useAdminContactTicketsQuery = (params: Record<string, unknown>) =>
  useQuery({
    queryKey: contactQueryKeys.adminList(params),
    placeholderData: keepPreviousData,
    staleTime: 20 * 1000,
    queryFn: async () => {
      const res = (await getContactTicketsApi(params)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải danh sách yêu cầu hỗ trợ.");
      }
      return res;
    },
  });

export const useMyContactTicketsQuery = (params: Record<string, unknown>, enabled = true) =>
  useQuery({
    queryKey: contactQueryKeys.myList(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 20 * 1000,
    queryFn: async () => {
      const res = (await getMyContactTicketsApi(params)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải danh sách phiếu hỗ trợ.");
      }
      return res;
    },
  });

export const useInvalidateContactTickets = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: contactQueryKeys.all });
};
