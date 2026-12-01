import { useQuery, useQueryClient } from "@tanstack/react-query";
import { userApi } from "../../../api/userApi";

export const userAdminQueryKeys = {
  metrics: ["admin", "users", "metrics"] as const,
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

export const useInvalidateUserMetrics = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: userAdminQueryKeys.metrics });
};
