import { toast } from "react-toastify";
import i18n from "../i18n";

const LEGACY_ERROR_KEY_MAP = {
  "Network Error": "NETWORK_ERROR",
  "Failed to fetch": "NETWORK_ERROR",
  "timeout of 10000ms exceeded": "TIMEOUT",
  ECONNABORTED: "TIMEOUT",
  Unauthorized: "UNAUTHORIZED",
  Forbidden: "FORBIDDEN",
  "No token provided": "UNAUTHORIZED",
  "Token has been revoked": "AUTH_TOKEN_REVOKED",
  "Access token has expired": "AUTH_TOKEN_EXPIRED",
  "Invalid token": "AUTH_TOKEN_REVOKED",
  "Refresh token failed": "AUTH_TOKEN_EXPIRED",
  "Invalid credentials": "AUTH_INVALID_CREDENTIALS",
  "User not found": "RESOURCE_NOT_FOUND",
  "Cannot delete root user": "CANNOT_DELETE_ROOT_USER",
  "Validation error": "VALIDATION_ERROR",
  "Order not found": "RESOURCE_NOT_FOUND",
  "Product not found": "PRODUCT_NOT_FOUND",
  "Voucher not found": "VOUCHER_INVALID_OR_EXPIRED",
  "Voucher has expired": "VOUCHER_INVALID_OR_EXPIRED",
  "Voucher usage limit reached": "VOUCHER_USAGE_EXCEEDED",
  "Insufficient stock": "INVENTORY_OUT_OF_STOCK",
  "Quantity exceeds available stock": "INVENTORY_OUT_OF_STOCK",
  "Account locked": "AUTH_ACCOUNT_LOCKED",
  "Your account has been locked": "AUTH_ACCOUNT_LOCKED",
  "Internal server error": "INTERNAL_SERVER_ERROR",
  "Too many requests": "RATE_LIMIT_EXCEEDED",
  BAD_REQUEST: "BAD_REQUEST",
  CONFLICT: "CONFLICT",
};

const translateErrorCode = (code) => {
  if (!code || typeof code !== "string") return null;
  const trimmed = code.trim();
  const key = `errors:${trimmed}`;
  if (i18n.exists(key)) {
    return i18n.t(key);
  }
  return null;
};

const isGenericToken = (msg) => {
  if (!msg || typeof msg !== "string") return true;
  const lower = msg.trim().toLowerCase();
  return [
    "ok",
    "ok.",
    "success",
    "successful",
    "done",
    "completed",
    "true",
    "undefined",
    "null",
  ].includes(lower);
};

const SUCCESS_TRANSLATIONS = {
  "Product deleted successfully": "Đã xóa sản phẩm thành công!",
  "Order deleted successfully": "Đã xóa đơn hàng thành công!",
  "Payment deleted successfully": "Đã xóa thông tin thanh toán thành công!",
  "Payment completed": "Thanh toán hoàn tất thành công!",
  "Payment refunded": "Đã hoàn tiền thành công!",
  "Create order successfully": "Đặt hàng thành công!",
  "Payment status updated": "Cập nhật trạng thái thanh toán thành công!",
  "OrderItem deleted successfully": "Đã xóa sản phẩm khỏi đơn hàng!",
};

export const sanitizeSuccessMessage = (message, fallback) => {
  const defaultSuccess = fallback || i18n.t("common:status.success");
  if (!message || typeof message !== "string" || isGenericToken(message)) {
    return defaultSuccess;
  }
  const trimmed = message.trim();
  if (!i18n.language?.startsWith("en") && SUCCESS_TRANSLATIONS[trimmed]) {
    return SUCCESS_TRANSLATIONS[trimmed];
  }
  const translatedCode = translateErrorCode(trimmed);
  if (translatedCode) return translatedCode;
  return trimmed;
};

/**
 * Extract localized error message from Error / API Envelope / ServiceResult.
 * Prioritizes Backend error.code (`UPPER_SNAKE_CASE`) -> errors.json.
 */
export const extractErrorMessage = (error, defaultFallback) => {
  const fallback = defaultFallback || i18n.t("errors:DEFAULT");
  if (!error) return fallback;

  if (typeof error === "string") {
    const trimmed = error.trim();
    if (isGenericToken(trimmed)) return fallback;
    const byCode = translateErrorCode(trimmed);
    if (byCode) return byCode;
    const mapped = LEGACY_ERROR_KEY_MAP[trimmed];
    if (mapped) return translateErrorCode(mapped) || fallback;
    return trimmed;
  }

  // 1. Standard Backend Error Envelope: error.response?.data?.error?.code or error.code
  const envelopeCode =
    error.response?.data?.error?.code ||
    error.response?.data?.code ||
    error.code;

  if (envelopeCode && typeof envelopeCode === "string") {
    if (envelopeCode === "ERR_NETWORK") {
      return i18n.t("errors:NETWORK_ERROR");
    }
    if (envelopeCode === "ECONNABORTED") {
      return i18n.t("errors:TIMEOUT");
    }
    if (envelopeCode === "VALIDATION_ERROR") {
      const details =
        error.response?.data?.error?.details ||
        error.details ||
        [];
      if (Array.isArray(details) && details.length > 0) {
        const firstIssue = details[0]?.issue;
        if (typeof firstIssue === "string" && firstIssue.trim()) {
          const translatedIssue = translateErrorCode(firstIssue);
          if (translatedIssue) return translatedIssue;
          if (!/^[A-Z0-9_]+$/.test(firstIssue.trim())) {
            return firstIssue.trim();
          }
        }
      }
    }
    const translated = translateErrorCode(envelopeCode);
    if (translated) return translated;
  }

  // 2. Legacy errMessage / message fields
  const candidateMessages = [
    error.response?.data?.errMessage,
    error.response?.data?.message,
    error.errMessage,
    error.data?.errMessage,
    error.data?.message,
    error.serverMessage,
    error.message,
  ];

  for (const raw of candidateMessages) {
    if (typeof raw === "string" && !isGenericToken(raw)) {
      const trimmed = raw.trim();
      const byCode = translateErrorCode(trimmed);
      if (byCode) return byCode;
      const mapped = LEGACY_ERROR_KEY_MAP[trimmed];
      if (mapped) return translateErrorCode(mapped) || fallback;
      if (trimmed.includes("Network Error")) return i18n.t("errors:NETWORK_ERROR");
      if (trimmed.includes("timeout")) return i18n.t("errors:TIMEOUT");
      return trimmed;
    }
  }

  // 3. HTTP status code fallback
  const status = error.response?.status || error.statusCode;
  if (status) {
    const httpKey = status >= 500 ? "HTTP_500" : `HTTP_${status}`;
    const byStatus = translateErrorCode(httpKey);
    if (byStatus) return byStatus;
  }

  return fallback;
};

export const showErrorToast = (error, defaultFallback, options = {}) => {
  const msg = extractErrorMessage(error, defaultFallback);
  const toastId =
    options.toastId ||
    (typeof msg === "string" ? `err_${msg.slice(0, 50)}` : undefined);
  toast.error(msg, { toastId, ...options });
  return msg;
};

export const showSuccessToast = (message, fallback, options = {}) => {
  const finalMsg = sanitizeSuccessMessage(message, fallback);
  const toastId =
    options.toastId ||
    (typeof finalMsg === "string" ? `succ_${finalMsg.slice(0, 50)}` : undefined);
  toast.success(finalMsg, { toastId, ...options });
  return finalMsg;
};

export const showWarningToast = (message, options = {}) => {
  const finalMsg = message || i18n.t("common:status.error");
  const toastId =
    options.toastId ||
    (typeof finalMsg === "string" ? `warn_${finalMsg.slice(0, 50)}` : undefined);
  toast.warning(finalMsg, { toastId, ...options });
};

export const showInfoToast = (message, options = {}) => {
  const finalMsg = message || i18n.t("common:app.name");
  const toastId =
    options.toastId ||
    (typeof finalMsg === "string" ? `info_${finalMsg.slice(0, 50)}` : undefined);
  toast.info(finalMsg, { toastId, ...options });
};

export const handleApiResponseToast = (
  res,
  successFallback,
  errorFallback,
  options = {},
) => {
  if (res && (res.errCode === 0 || res.success === true)) {
    if (!options.silentSuccess) {
      showSuccessToast(res.errMessage || res.message, successFallback, options);
    }
    return true;
  }
  showErrorToast(res, errorFallback, options);
  return false;
};

export default {
  extractErrorMessage,
  sanitizeSuccessMessage,
  showErrorToast,
  showSuccessToast,
  showWarningToast,
  showInfoToast,
  handleApiResponseToast,
};
