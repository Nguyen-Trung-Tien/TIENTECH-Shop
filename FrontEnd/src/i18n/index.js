import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import viCommon from "../locales/vi/common.json";
import viAuth from "../locales/vi/auth.json";
import viCatalog from "../locales/vi/catalog.json";
import viCheckout from "../locales/vi/checkout.json";
import viOrders from "../locales/vi/orders.json";
import viAdmin from "../locales/vi/admin.json";
import viErrors from "../locales/vi/errors.json";
import viFeatures from "../locales/vi/features.json";

import enCommon from "../locales/en/common.json";
import enAuth from "../locales/en/auth.json";
import enCatalog from "../locales/en/catalog.json";
import enCheckout from "../locales/en/checkout.json";
import enOrders from "../locales/en/orders.json";
import enAdmin from "../locales/en/admin.json";
import enErrors from "../locales/en/errors.json";
import enFeatures from "../locales/en/features.json";

export const LANGUAGE_STORAGE_KEY = "tientech_lang";
export const SUPPORTED_LANGUAGES = ["vi", "en"];

export const getInitialLanguage = () => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.includes(saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return "vi";
};

const syncHtmlLang = (lang) => {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
  }
};

const initialLng = getInitialLanguage();
syncHtmlLang(initialLng);

i18n.use(initReactI18next).init({
  resources: {
    vi: {
      common: viCommon,
      auth: viAuth,
      catalog: viCatalog,
      checkout: viCheckout,
      orders: viOrders,
      admin: viAdmin,
      errors: viErrors,
      features: viFeatures,
    },
    en: {
      common: enCommon,
      auth: enAuth,
      catalog: enCatalog,
      checkout: enCheckout,
      orders: enOrders,
      admin: enAdmin,
      errors: enErrors,
      features: enFeatures,
    },
  },
  lng: initialLng,
  fallbackLng: "vi",
  defaultNS: "common",
  ns: ["common", "auth", "catalog", "checkout", "orders", "admin", "errors", "features"],
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export const setAppLanguage = async (lang) => {
  const nextLng = SUPPORTED_LANGUAGES.includes(lang) ? lang : "vi";
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLng);
    }
  } catch {
    // Ignore storage access errors
  }
  syncHtmlLang(nextLng);
  await i18n.changeLanguage(nextLng);
  return nextLng;
};

export default i18n;
