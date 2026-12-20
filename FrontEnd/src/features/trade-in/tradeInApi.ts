import axiosClient from "../../utils/axiosClient";

export type ConditionGrade = "like_new" | "good" | "fair" | "damaged";

export interface TradeInEstimateResult {
  estimatedMinPrice: number;
  estimatedMaxPrice: number;
  reasoning: string;
  source: "ai" | "heuristic";
}

export interface TradeInTargetProduct {
  id: number;
  name: string;
  slug: string;
  basePrice?: number;
}

export interface TradeInRequestItem {
  id: number;
  requestCode: string;
  customerName: string;
  customerPhone: string;
  deviceCategory: string;
  deviceModel: string;
  storageCapacity?: string;
  conditionGrade: ConditionGrade;
  estimatedMinPrice: number;
  estimatedMaxPrice: number;
  finalOfferPrice?: number | null;
  aiAssessment?: TradeInEstimateResult | null;
  targetProductId?: number | null;
  targetProduct?: TradeInTargetProduct | null;
  estimatedUpgradeDelta?: number | null;
  status: string;
  createdAt: string;
}

export const estimateTradeInApi = (payload: {
  deviceCategory: string;
  deviceModel: string;
  storageCapacity?: string;
  conditionGrade: ConditionGrade;
  conditionNotes?: string;
}) => axiosClient.post("/trade-in/estimate", payload);

export const createTradeInRequestApi = (payload: {
  customerName: string;
  customerPhone: string;
  deviceCategory: string;
  deviceModel: string;
  storageCapacity?: string;
  conditionGrade: ConditionGrade;
  conditionNotes?: string;
  targetProductId?: number | null;
}) => axiosClient.post("/trade-in/request", payload);

export const getMyTradeInRequestsApi = () => axiosClient.get("/trade-in/my-requests");

export const getAllTradeInRequestsApi = (params: Record<string, unknown> = {}) =>
  axiosClient.get("/trade-in/admin/all", { params });

export const updateTradeInQuoteApi = (
  id: number,
  payload: { status?: string; finalOfferPrice?: number | null }
) => axiosClient.put(`/trade-in/admin/${id}`, payload);
