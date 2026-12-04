import i18n from "../i18n";

const resolveLocale = (lang) => {
  const active = lang || i18n?.language || "vi";
  return active.startsWith("en") ? "en-US" : "vi-VN";
};

/**
 * Format currency in VND without FX conversion, localized to active language.
 * - vi-VN: 15.990.000 ₫
 * - en-US: 15,990,000 VND
 * @param {number|string} amount
 * @param {string} [lang]
 * @returns {string}
 */
export const formatCurrency = (amount, lang) => {
  const numeric = amount === undefined || amount === null || amount === "" ? 0 : Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  const locale = resolveLocale(lang);

  if (locale === "en-US") {
    const formatted = new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 0,
    }).format(safeValue);
    return `${formatted} VND`;
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  })
    .format(safeValue)
    .replace(/\u00a0/g, " ");
};

/**
 * Format date & time using Intl.DateTimeFormat according to active locale.
 * @param {string|Date} date
 * @param {string} [lang]
 * @returns {string}
 */
export const formatDate = (date, lang) => {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "";
  const locale = resolveLocale(lang);

  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
};

export const formatDateTime = formatDate;
