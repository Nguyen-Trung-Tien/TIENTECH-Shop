import { useQuery } from "@tanstack/react-query";
import {
  getDashboard,
  getRevenueStats,
  getAIInsights,
  getRevenueForecastApi,
} from "../../../api/adminApi";
import { queryKeys } from "./queryKeys";

export const adminQueryKeys = queryKeys.admin;

interface ApiResult<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
}

export const useAdminDashboardQuery = (
  period = "7d",
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: adminQueryKeys.dashboard(period),
    staleTime: 60 * 1000,
    enabled: options?.enabled ?? true,
    queryFn: async () => {
      const res = (await getDashboard(period)) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "ADMIN_DASHBOARD_LOAD_FAILED");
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
        throw new Error(res?.errMessage || "ADMIN_REVENUE_LOAD_FAILED");
      }
      return res.data;
    },
  });

export const useAIInsightsQuery = (enabled = true) =>
  useQuery({
    queryKey: adminQueryKeys.aiInsights(),
    enabled,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = (await getAIInsights()) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "AI_INSIGHTS_LOAD_FAILED");
      }
      return res.data;
    },
  });

export const useRevenueForecastQuery = (enabled = true) =>
  useQuery({
    queryKey: adminQueryKeys.revenueForecast(),
    enabled,
    staleTime: 2 * 60 * 1000,
    queryFn: async () => {
      const res = (await getRevenueForecastApi()) as unknown as ApiResult;
      if (res?.errCode !== 0) {
        throw new Error(res?.errMessage || "REVENUE_FORECAST_LOAD_FAILED");
      }
      return res.data;
    },
  });
