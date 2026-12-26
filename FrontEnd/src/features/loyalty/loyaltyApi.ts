import axiosClient from "../../utils/axiosClient";

export const getLoyaltySummaryApi = () => axiosClient.get("/loyalty/summary");

export const getLoyaltyHistoryApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/loyalty/history", { params });

export const getMyLoyaltyVouchersApi = () =>
  axiosClient.get("/loyalty/my-vouchers");

export const listLoyaltyRewardsApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/loyalty/rewards", { params });

export const redeemLoyaltyRewardApi = (rewardId: number, idempotencyKey: string) =>
  axiosClient.post(
    "/loyalty/redeem",
    { rewardId },
    { headers: { "X-Idempotency-Key": idempotencyKey } },
  );

export const createLoyaltyRewardApi = (payload: Record<string, unknown>) =>
  axiosClient.post("/loyalty/admin/rewards", payload);

export const updateLoyaltyRewardApi = (id: number, payload: Record<string, unknown>) =>
  axiosClient.put(`/loyalty/admin/rewards/${id}`, payload);

export const deleteLoyaltyRewardApi = (id: number) =>
  axiosClient.delete(`/loyalty/admin/rewards/${id}`);

export const adjustLoyaltyPointsApi = (payload: {
  userId: number;
  points: number;
  reason?: string;
}) => axiosClient.post("/loyalty/admin/adjust-points", payload);

export const getAdminLoyaltyOverviewApi = () =>
  axiosClient.get("/loyalty/admin/overview");

export const getAdminLoyaltyTransactionsApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/loyalty/admin/transactions", { params });
