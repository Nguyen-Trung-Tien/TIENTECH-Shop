const logger = require("./logger");
const AppError = require("./AppError");
const { uploadToCloudinary } = require("../config/cloudinaryConfig");
const { validateImageBuffer } = require("./imageValidator");

const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  PAYMENT_REQUIRED: 402,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
};

const HTTP_STATUS_TEXT = {
  200: "OK",
  201: "CREATED",
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  402: "PAYMENT_REQUIRED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "UNPROCESSABLE_ENTITY",
  429: "TOO_MANY_REQUESTS",
  500: "INTERNAL_SERVER_ERROR",
  503: "SERVICE_UNAVAILABLE",
};

const SENSITIVE_KEYS = new Set([
  "password",
  "refreshTokenHash",
  "resetToken",
  "verificationToken",
  "tokenVersion",
  "resetTokenExpiresAt",
  "verificationTokenExpiresAt",
  "refreshTokenExpiresAt",
  "twoFactorSecret",
  "twoFactorBackupCodes",
  "embedding",
  "_previousDataValues",
  "isNewRecord",
]);

/**
 * Deep sanitization to prevent accidental leakage of sensitive fields or ORM internals
 */
const sanitizeOutputData = (data, depth = 0) => {
  if (data === null || data === undefined || depth > 8) return data;

  if (typeof data.toJSON === "function") {
    data = data.toJSON();
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeOutputData(item, depth + 1));
  }

  if (
    typeof data === "object" &&
    !(data instanceof Date) &&
    !(data instanceof RegExp) &&
    !Buffer.isBuffer(data)
  ) {
    const sanitized = {};
    for (const [key, value] of Object.entries(data)) {
      if (!SENSITIVE_KEYS.has(key)) {
        sanitized[key] = sanitizeOutputData(value, depth + 1);
      }
    }
    return sanitized;
  }

  return data;
};

const getRequestId = (res) =>
  res?.req?.requestId || res?.locals?.requestId || null;

/**
 * Unified Success Response Envelope:
 * { success: true, data, meta: { ...meta, requestId } }
 */
const sendSuccess = (
  res,
  data = null,
  meta = {},
  statusCode = HTTP_STATUS.OK,
) => {
  const sanitizedData = sanitizeOutputData(data);
  const requestId = getRequestId(res);
  return res.status(statusCode).json({
    success: true,
    data: sanitizedData === undefined ? null : sanitizedData,
    meta: {
      ...(meta && typeof meta === "object" ? meta : {}),
      requestId,
    },
  });
};

/**
 * Unified Error Response Envelope:
 * { success: false, error: { code, details }, meta: { requestId } }
 */
const sendError = (
  res,
  code = "INTERNAL_SERVER_ERROR",
  statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
  details = [],
) => {
  const requestId = getRequestId(res);
  const normalizedDetails = Array.isArray(details)
    ? details
    : details
      ? [details]
      : [];
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      details: normalizedDetails,
    },
    meta: {
      requestId,
    },
  });
};

const inferHttpStatus = (result) => {
  const explicitStatus =
    result.statusCode ||
    (typeof result.status === "number" ? result.status : null);
  if (explicitStatus) return explicitStatus;

  const rawMsg = (result.errMessage || result.message || "").toLowerCase();

  if (
    result.errCode === 401 ||
    result.errCode === "UNAUTHORIZED" ||
    rawMsg.includes("unauthorized") ||
    rawMsg.includes("chưa kích hoạt") ||
    rawMsg.includes("mật khẩu không chính xác") ||
    rawMsg.includes("sai mật khẩu") ||
    rawMsg.includes("token không hợp lệ") ||
    rawMsg.includes("token đã hết hạn") ||
    rawMsg.includes("phiên đăng nhập") ||
    rawMsg.includes("chưa đăng nhập") ||
    rawMsg.includes("no token")
  ) {
    return HTTP_STATUS.UNAUTHORIZED;
  }
  if (
    result.errCode === 402 ||
    result.errCode === "PAYMENT_REQUIRED" ||
    rawMsg.includes("payment required") ||
    rawMsg.includes("chưa thanh toán") ||
    rawMsg.includes("yêu cầu thanh toán")
  ) {
    return HTTP_STATUS.PAYMENT_REQUIRED;
  }
  if (
    result.errCode === 403 ||
    result.errCode === "FORBIDDEN" ||
    rawMsg.includes("forbidden") ||
    rawMsg.includes("không có quyền") ||
    rawMsg.includes("không được phép") ||
    rawMsg.includes("bị từ chối") ||
    rawMsg.includes("bị khóa")
  ) {
    return HTTP_STATUS.FORBIDDEN;
  }
  if (
    result.errCode === 404 ||
    result.errCode === "NOT_FOUND" ||
    rawMsg.includes("not found") ||
    rawMsg.includes("không tìm thấy") ||
    rawMsg.includes("không tồn tại")
  ) {
    return HTTP_STATUS.NOT_FOUND;
  }
  if (
    result.errCode === 409 ||
    result.errCode === "CONFLICT" ||
    rawMsg.includes("already exists") ||
    rawMsg.includes("đã tồn tại") ||
    rawMsg.includes("đã được đăng ký") ||
    rawMsg.includes("đã có người") ||
    rawMsg.includes("đã được sử dụng") ||
    rawMsg.includes("trùng lặp") ||
    rawMsg.includes("unique violation")
  ) {
    return HTTP_STATUS.CONFLICT;
  }
  if (
    result.errCode === 429 ||
    result.errCode === "TOO_MANY_REQUESTS" ||
    rawMsg.includes("too many requests") ||
    rawMsg.includes("quá nhiều yêu cầu") ||
    rawMsg.includes("quá nhanh")
  ) {
    return HTTP_STATUS.TOO_MANY_REQUESTS;
  }
  if (
    result.errCode === 422 ||
    result.errCode === "UNPROCESSABLE_ENTITY" ||
    rawMsg.includes("không đủ số lượng") ||
    rawMsg.includes("hết hàng") ||
    rawMsg.includes("tồn kho") ||
    rawMsg.includes("vượt quá")
  ) {
    return HTTP_STATUS.UNPROCESSABLE_ENTITY;
  }
  if (result.errCode === 500 || result.errCode === -1) {
    return HTTP_STATUS.INTERNAL_SERVER_ERROR;
  }
  return HTTP_STATUS.BAD_REQUEST;
};

const inferErrorCode = (result, status) => {
  if (result.code && typeof result.code === "string") {
    return result.code;
  }
  const exactMsg = String(result.errMessage || result.message || "").trim();
  if (exactMsg && /^[A-Z][A-Z0-9_]{2,}$/.test(exactMsg)) {
    return exactMsg;
  }
  const rawMsg = exactMsg.toLowerCase();

  if (status === 401) {
    if (rawMsg.includes("expired") || rawMsg.includes("hết hạn")) return "AUTH_TOKEN_EXPIRED";
    if (rawMsg.includes("revoked") || rawMsg.includes("thu hồi")) return "AUTH_TOKEN_REVOKED";
    return "AUTH_INVALID_CREDENTIALS";
  }
  if (status === 403) {
    if (rawMsg.includes("khóa") || rawMsg.includes("locked")) return "AUTH_ACCOUNT_LOCKED";
    if (rawMsg.includes("xác thực") || rawMsg.includes("verified")) return "AUTH_EMAIL_NOT_VERIFIED";
    if (rawMsg.includes("người dùng khác") || rawMsg.includes("sở hữu")) return "FORBIDDEN_RESOURCE_ACCESS";
    return "FORBIDDEN_ROLE";
  }
  if (status === 404) return "RESOURCE_NOT_FOUND";
  if (status === 409) {
    if (rawMsg.includes("hết hàng") || rawMsg.includes("tồn kho") || rawMsg.includes("stock")) {
      return "INVENTORY_OUT_OF_STOCK";
    }
    if (rawMsg.includes("voucher") || rawMsg.includes("mã giảm giá")) return "VOUCHER_USAGE_EXCEEDED";
    if (rawMsg.includes("đã hủy") || rawMsg.includes("already cancelled")) return "ORDER_ALREADY_CANCELLED";
    return "RESOURCE_CONFLICT";
  }
  if (status === 422 || status === 400) {
    if (rawMsg.includes("voucher") || rawMsg.includes("mã giảm giá")) return "VOUCHER_INVALID_OR_EXPIRED";
    if (rawMsg.includes("tồn kho") || rawMsg.includes("hết hàng") || rawMsg.includes("số lượng")) {
      return "INVENTORY_OUT_OF_STOCK";
    }
    if (rawMsg.includes("điểm tích lũy") || rawMsg.includes("points")) return "INSUFFICIENT_LOYALTY_POINTS";
    if (rawMsg.includes("otp") || rawMsg.includes("mã xác nhận")) return "AUTH_OTP_INVALID";
    if (rawMsg.includes("phương thức thanh toán") || rawMsg.includes("payment method")) {
      return "PAYMENT_METHOD_DISABLED";
    }
    return "VALIDATION_ERROR";
  }
  if (status === 429) return "RATE_LIMIT_EXCEEDED";
  if (status === 503) return "SERVICE_UNAVAILABLE";
  if (status >= 500) return "INTERNAL_SERVER_ERROR";
  if (status === 400) {
    if (rawMsg.includes("chuyển trạng thái") || rawMsg.includes("transition")) return "ORDER_INVALID_TRANSITION";
    if (rawMsg.includes("tối thiểu") && (rawMsg.includes("voucher") || rawMsg.includes("mã giảm giá"))) {
      return "VOUCHER_MIN_ORDER_NOT_MET";
    }
    if (rawMsg.includes("hết lượt") && (rawMsg.includes("voucher") || rawMsg.includes("mã giảm giá"))) {
      return "VOUCHER_USAGE_EXCEEDED";
    }
    if (rawMsg.includes("voucher") || rawMsg.includes("mã giảm giá")) return "VOUCHER_INVALID_OR_EXPIRED";
    if (rawMsg.includes("tồn kho") || rawMsg.includes("hết hàng")) return "INVENTORY_OUT_OF_STOCK";
    if (rawMsg.includes("chữ ký") || rawMsg.includes("signature")) return "PAYMENT_SIGNATURE_INVALID";
    if (rawMsg.includes("số tiền") || rawMsg.includes("amount")) return "PAYMENT_AMOUNT_MISMATCH";
  }
  return "VALIDATION_ERROR";
};

const handleError = (res, e, method = "API") => {
  if (e instanceof AppError || e?.isOperational) {
    return sendError(
      res,
      e.code || "VALIDATION_ERROR",
      e.statusCode || HTTP_STATUS.BAD_REQUEST,
      e.details || [],
    );
  }
  const requestId = getRequestId(res);
  logger.error(
    `[Controller Error]${requestId ? ` [${requestId}]` : ""} in ${method}:`,
    e,
  );
  return sendError(
    res,
    "INTERNAL_SERVER_ERROR",
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    [],
  );
};

const handleResponse = (res, result, successStatus = HTTP_STATUS.OK) => {
  if (!result || typeof result !== "object") {
    return sendError(
      res,
      "INTERNAL_SERVER_ERROR",
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      [],
    );
  }

  const sanitizedResult = { ...result };
  for (const key of ["data", "products", "user", "order", "items"]) {
    if (sanitizedResult[key] !== undefined) {
      sanitizedResult[key] = sanitizeOutputData(sanitizedResult[key]);
    }
  }

  if (sanitizedResult.errCode === 0) {
    const meta = {};
    if (sanitizedResult.pagination && typeof sanitizedResult.pagination === "object") {
      Object.assign(meta, sanitizedResult.pagination);
    }
    for (const pKey of ["page", "limit", "total", "totalPages", "unreadCount"]) {
      if (sanitizedResult[pKey] !== undefined) {
        meta[pKey] = sanitizedResult[pKey];
      }
    }

    let payloadData = null;
    if (sanitizedResult.data !== undefined) {
      payloadData = sanitizedResult.data;
    } else {
      const IGNORED = new Set([
        "errCode",
        "errMessage",
        "message",
        "status",
        "statusCode",
        "pagination",
        "page",
        "limit",
        "total",
        "totalPages",
        "unreadCount",
      ]);
      const extraKeys = Object.keys(sanitizedResult).filter(
        (k) => !IGNORED.has(k),
      );
      if (extraKeys.length === 1) {
        payloadData = sanitizedResult[extraKeys[0]];
      } else if (extraKeys.length > 1) {
        payloadData = {};
        for (const k of extraKeys) {
          payloadData[k] = sanitizedResult[k];
        }
      }
    }

    return sendSuccess(res, payloadData, meta, successStatus);
  }

  const status = inferHttpStatus(result);
  const errorCode = inferErrorCode(result, status);
  let details = Array.isArray(result.details)
    ? result.details
    : Array.isArray(result.errors)
      ? result.errors
      : [];

  if (details.length === 0 && errorCode === "VALIDATION_ERROR") {
    const fallbackIssue = (result.code || result.errMessage || result.message || "").trim();
    if (fallbackIssue && /^[A-Z][A-Z0-9_]{2,}$/.test(fallbackIssue)) {
      details = [{ issue: fallbackIssue }];
    }
  }

  return sendError(res, errorCode, status, details);
};

const handleFileUpload = async (req, folder) => {
  if (req.file) {
    if (!validateImageBuffer(req.file.buffer)) {
      throw new AppError("VALIDATION_ERROR", HTTP_STATUS.BAD_REQUEST, [
        { field: "file", issue: "INVALID_IMAGE_MAGIC_BYTES" },
      ]);
    }
    const upload = await uploadToCloudinary(req.file.buffer, folder);
    return upload.secure_url;
  }
  return null;
};

module.exports = {
  HTTP_STATUS,
  HTTP_STATUS_TEXT,
  AppError,
  sendSuccess,
  sendError,
  handleError,
  handleResponse,
  handleFileUpload,
  sanitizeOutputData,
};
