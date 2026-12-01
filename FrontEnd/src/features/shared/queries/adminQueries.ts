import { useQuery } from "@tanstack/react-query";
import { getDashboard, getRevenueStats } from "../../../api/adminApi";

export const adminQueryKeys = {
  dashboard: ["admin", "dashboard"] as const,
  revenue: (range: string) => ["admin", "revenue", range] as const,
};

interface ApiResult<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
}

export const useAdminDashboardQuery = () =>
  useQuery({
    queryKey: adminQueryKeys.dashboard,
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (await getDashboard()) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải thống kê Dashboard.");
      }
      return res.data;
    },
  });

export const useAdminRevenueQuery = (period = "month") =>
  useQuery({
    queryKey: adminQueryKeys.revenue(period),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (await getRevenueStats(period)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "Không thể tải dữ liệu doanh thu.");
      }
      return res.data;
    },
  });
