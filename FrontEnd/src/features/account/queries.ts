import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAddressesApi,
  createAddressApi,
  updateAddressApi,
  deleteAddressApi,
  setDefaultAddressApi,
} from "../../api/addressApi";
import {
  updateUserApi,
  updatePasswordApi,
  getSessionsApi,
  revokeSessionApi,
  revokeOtherSessionsApi,
} from "../../api/userApi";

export const accountQueryKeys = {
  addresses: () => ["account", "addresses"] as const,
  sessions: () => ["account", "sessions"] as const,
};

interface ApiResponse<T = unknown> {
  errCode?: number;
  errMessage?: string;
  data?: T;
}

const unwrapResponse = <T>(res: ApiResponse<T>): T => {
  if (res?.errCode !== 0) {
    const err = new Error(res?.errMessage || "REQUEST_FAILED");
    (err as Error & { response?: { data: ApiResponse<T> } }).response = {
      data: res,
    };
    throw err;
  }
  return res.data as T;
};

export const useAddressesQuery = () =>
  useQuery({
    queryKey: accountQueryKeys.addresses(),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = (await getAddressesApi()) as unknown as ApiResponse<unknown[]>;
      return unwrapResponse(res) ?? [];
    },
  });

export const useCreateAddressMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = (await createAddressApi(payload)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses() });
    },
  });
};

export const useUpdateAddressMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string | number;
      data: Record<string, unknown>;
    }) => {
      const res = (await updateAddressApi(id, data)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses() });
    },
  });
};

export const useDeleteAddressMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string | number) => {
      const res = (await deleteAddressApi(id)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses() });
    },
  });
};

export const useSetDefaultAddressMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string | number) => {
      const res = (await setDefaultAddressApi(id)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.addresses() });
    },
  });
};

export const useUpdateProfileMutation = () =>
  useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = (await updateUserApi(payload)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
  });

export const useChangePasswordMutation = () =>
  useMutation({
    mutationFn: async (payload: { oldPassword: string; newPassword: string }) => {
      const res = (await updatePasswordApi(payload)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
  });

export const useSessionsQuery = () =>
  useQuery({
    queryKey: accountQueryKeys.sessions(),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = (await getSessionsApi()) as unknown as ApiResponse<unknown[]>;
      return unwrapResponse(res) ?? [];
    },
  });

export const useRevokeSessionMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string | number) => {
      const res = (await revokeSessionApi(sessionId)) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.sessions() });
    },
  });
};

export const useRevokeOtherSessionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = (await revokeOtherSessionsApi()) as unknown as ApiResponse;
      return unwrapResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.sessions() });
    },
  });
};
