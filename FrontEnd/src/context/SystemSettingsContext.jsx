import React, { useContext, useState, useMemo, useCallback } from "react";
import { QueryClient, QueryClientContext, useQuery } from "@tanstack/react-query";
import { getPublicSettingsApi } from "../api/systemSettingApi";
import {
  SystemSettingsContext,
  DEFAULT_SYSTEM_SETTINGS,
} from "./themeContextObjects";

const parsePublicSettings = (res) => {
  if (!res || res.errCode !== 0 || !res.data) {
    return DEFAULT_SYSTEM_SETTINGS;
  }
  const parsed = { ...DEFAULT_SYSTEM_SETTINGS };
  for (const [k, v] of Object.entries(res.data)) {
    if (v === "true" || v === true) parsed[k] = true;
    else if (v === "false" || v === false) parsed[k] = false;
    else if (
      !isNaN(v) &&
      v !== "" &&
      v !== null &&
      (k.includes("FEE") || k.includes("ORDER") || k.includes("MIN"))
    ) {
      parsed[k] = Number(v);
    } else {
      parsed[k] = v;
    }
  }
  return parsed;
};

export const SystemSettingsProvider = ({ children }) => {
  const parentQueryClient = useContext(QueryClientContext);
  const [fallbackQueryClient] = useState(() =>
    parentQueryClient
      ? null
      : new QueryClient({
          defaultOptions: { queries: { retry: false } },
        }),
  );
  const queryClient = parentQueryClient ?? fallbackQueryClient;

  const {
    data: settings = DEFAULT_SYSTEM_SETTINGS,
    isLoading: loading,
    refetch,
  } = useQuery(
    {
      queryKey: ["system-settings", "public"],
      queryFn: async () => {
        const res = await getPublicSettingsApi();
        return parsePublicSettings(res);
      },
      staleTime: 5 * 60 * 1000,
      retry: (failureCount, err) => {
        const status = err?.response?.status || err?.statusCode;
        return failureCount < 2 && (!status || status >= 500);
      },
      retryDelay: (attemptIndex) => 1500 * (attemptIndex + 1),
    },
    queryClient,
  );

  const refetchSettings = useCallback(() => refetch(), [refetch]);

  const defaultShippingFee = Number(settings.DEFAULT_SHIPPING_FEE) || 30000;
  const freeshipMinOrder = Number(settings.FREESHIP_MIN_ORDER) || 1000000;

  const contextValue = useMemo(
    () => ({
      settings,
      loading,
      refetchSettings,
      storeName: settings.STORE_NAME || "TIENTECH Store",
      storeHotline: settings.STORE_HOTLINE || "1900 6868",
      storeEmail: settings.STORE_EMAIL || "support@tientech.vn",
      storeAddress:
        settings.STORE_ADDRESS ||
        "Tầng 5, Tòa Nhà Công Nghệ TIENTECH, Cầu Giấy, Hà Nội",
      storeFacebook: settings.STORE_FACEBOOK,
      storeZalo: settings.STORE_ZALO,
      storeTiktok: settings.STORE_TIKTOK,
      defaultShippingFee,
      freeshipMinOrder,
      isCodEnabled: settings.PAYMENT_COD_ENABLED !== false,
      isVnpayEnabled: settings.PAYMENT_VNPAY_ENABLED !== false,
      isPaypalEnabled: settings.PAYMENT_PAYPAL_ENABLED !== false,
      isMaintenance: settings.MAINTENANCE_MODE === true,
      maintenanceMessage: settings.MAINTENANCE_MESSAGE,
      isAiEnabled: settings.AI_BOT_ENABLED !== false,
    }),
    [settings, loading, refetchSettings, defaultShippingFee, freeshipMinOrder]
  );

  return (
    <SystemSettingsContext.Provider value={contextValue}>
      {children}
    </SystemSettingsContext.Provider>
  );
};

export default SystemSettingsProvider;
