import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { getPublicSettingsApi } from "../api/systemSettingApi";
import {
  SystemSettingsContext,
  DEFAULT_SYSTEM_SETTINGS,
} from "./themeContextObjects";

export const SystemSettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [loading, setLoading] = useState(true);
  const retryTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const fetchPublicSettings = useCallback(async (attempt = 0) => {
    try {
      const res = await getPublicSettingsApi();
      if (!mountedRef.current) return;
      if (res && res.errCode === 0 && res.data) {
        const raw = res.data;
        const parsed = { ...DEFAULT_SYSTEM_SETTINGS };
        for (const [k, v] of Object.entries(raw)) {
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
        setSettings(parsed);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const status = err?.response?.status || err?.statusCode;
      if (attempt < 2 && (!status || status >= 500)) {
        const delayMs = 1500 * (attempt + 1);
        retryTimerRef.current = setTimeout(() => {
          fetchPublicSettings(attempt + 1);
        }, delayMs);
        return;
      }
      console.warn("Using default system settings:", err.message);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchPublicSettings(0);
    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, [fetchPublicSettings]);

  const defaultShippingFee = Number(settings.DEFAULT_SHIPPING_FEE) || 30000;
  const freeshipMinOrder = Number(settings.FREESHIP_MIN_ORDER) || 500000;

  const contextValue = useMemo(
    () => ({
      settings,
      loading,
      refetchSettings: fetchPublicSettings,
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
    [settings, loading, fetchPublicSettings, defaultShippingFee, freeshipMinOrder]
  );

  return (
    <SystemSettingsContext.Provider value={contextValue}>
      {children}
    </SystemSettingsContext.Provider>
  );
};

export default SystemSettingsProvider;
