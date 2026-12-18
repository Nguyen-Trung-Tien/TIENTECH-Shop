import { useQuery, useMutation } from "@tanstack/react-query";
import { queryKeys } from "../shared/queries/queryKeys";
import {
  predictPrice,
  getFengShuiDetailApi,
  visualSearch,
  sendMessage,
  fengShuiChatApi,
} from "../../api/chatApi";
import { fetchFortuneProducts } from "../../api/productApi";

interface AiApiResponse<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
  error?: { code?: string };
}

export function extractAiErrorCode(err: unknown): string {
  const anyErr = err as {
    response?: { status?: number; data?: { error?: { code?: string } } };
    code?: string;
    message?: string;
  };
  const apiCode = anyErr?.response?.data?.error?.code;
  if (apiCode) return apiCode;
  if (anyErr?.response?.status === 429) return "AI_QUOTA_EXCEEDED";
  if (anyErr?.code === "ECONNABORTED" || /timeout/i.test(anyErr?.message || "")) {
    return "AI_TIMEOUT";
  }
  if (anyErr?.response?.status === 503) return "AI_SERVICE_UNAVAILABLE";
  return "DEFAULT";
}

export function usePricePredictionQuery(productId: string | number | undefined, enabled = false) {
  return useQuery({
    queryKey: queryKeys.ai.pricePredict(productId ?? ""),
    enabled: Boolean(enabled && productId),
    staleTime: 5 * 60 * 1000,
    retry: 1,
    queryFn: async () => {
      const res = (await predictPrice(productId)) as AiApiResponse;
      if (res?.errCode === 0 && res?.data) return res.data;
      const err = new Error(res?.errMessage || "AI_SERVICE_UNAVAILABLE");
      (err as Error & { code?: string }).code = res?.error?.code;
      throw err;
    },
  });
}

export function useFengShuiDetailQuery(birthYear: number, gender: string) {
  return useQuery({
    queryKey: queryKeys.ai.fengShuiDetail(birthYear, gender),
    enabled: Boolean(birthYear),
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const res = (await getFengShuiDetailApi(birthYear, gender)) as AiApiResponse;
      if (res?.errCode === 0 && res?.data) return res.data;
      throw new Error(res?.errMessage || "AI_SERVICE_UNAVAILABLE");
    },
  });
}

export function useFortuneProductsQuery(params: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.ai.fortuneProducts(params),
    enabled: Boolean(enabled && params.birthYear),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (await fetchFortuneProducts(params as never)) as AiApiResponse;
      if (res?.errCode === 0) return res;
      throw new Error(res?.errMessage || "AI_SERVICE_UNAVAILABLE");
    },
  });
}

export function useVisualSearchMutation() {
  return useMutation({
    mutationFn: (imageBase64: string) => visualSearch(imageBase64),
  });
}

export function useChatAskMutation() {
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => sendMessage(payload),
  });
}

export function useFengShuiChatMutation() {
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) => fengShuiChatApi(payload),
  });
}
