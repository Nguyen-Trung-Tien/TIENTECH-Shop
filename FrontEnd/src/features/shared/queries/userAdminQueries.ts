import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { userApi } from "../../../api/userApi";
import { queryKeys } from "./queryKeys";

export const userAdminQueryKeys = {
  metrics: queryKeys.admin.userMetrics(),
  auditLogs: queryKeys.admin.userAuditLogs,
};

export const useAdminUserMetricsQuery = () =>
  useQuery({
    queryKey: userAdminQueryKeys.metrics,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = (await userApi.getMetrics()) as unknown as {
        errCode?: number;
        data?: unknown;
      };
      if (res?.errCode !== 0 || !res?.data) {
        return null;
      }
      return res.data;
    },
  });

export const useUserAuditLogsQuery = (
  targetUserId: string | number | undefined,
  page = 1,
  limit = 6,
  enabled = true,
) =>
  useQuery({
    queryKey: userAdminQueryKeys.auditLogs(targetUserId, page, limit),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    queryFn: async () => {
      const params: Record<string, unknown> = { page, limit };
      if (targetUserId) {
        params.targetUserId = targetUserId;
      }
      const res = (await userApi.getAuditLogs(params)) as unknown as {
        errCode?: number;
        errMessage?: string;
        data?: unknown[];
        pagination?: {
          currentPage?: number;
          totalPages?: number;
          totalItems?: number;
        };
      };
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "AUDIT_LOGS_LOAD_FAILED");
      }
      return res;
    },
  });

export const useInvalidateUserMetrics = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: userAdminQueryKeys.metrics });
};
