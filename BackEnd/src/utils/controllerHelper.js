const logger = require("./logger");
const { uploadToCloudinary } = require("../config/cloudinaryConfig");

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
};

const VIETNAMESE_FALLBACK_MESSAGES = {
  200: "Thao tác thành công!",
  201: "Tạo mới thành công!",
  400: "Dữ liệu yêu cầu không hợp lệ hoặc thiếu thông tin.",
  401: "Phiên đăng nhập đã hết hạn hoặc thông tin xác thực không đúng.",
  402: "Giao dịch thanh toán chưa hoàn tất hoặc yêu cầu thanh toán trước khi tiếp tục.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy dữ liệu yêu cầu.",
  409: "Dữ liệu đã tồn tại trên hệ thống hoặc xảy ra xung đột.",
  422: "Dữ liệu không thể xử lý. Vui lòng kiểm tra lại số lượng hoặc thông số.",
  429: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.",
  500: "Lỗi máy chủ nội bộ. Đội ngũ kỹ thuật đang xử lý.",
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

const handleError = (res, e, method = "API") => {
  const requestId = res.req?.requestId || res.locals?.requestId;
  logger.error(`[Controller Error]${requestId ? ` [${requestId}]` : ""} in ${method}:`, e);
  return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
    status: HTTP_STATUS_TEXT[500],
    statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    errCode: -1,
    errMessage: "Lỗi máy chủ nội bộ. Vui lòng thử lại sau.",
    message: process.env.NODE_ENV === "production" ? "Internal server error" : (e.message || "Internal server error"),
    ...(requestId ? { requestId } : {}),
    details: process.env.NODE_ENV === "development" ? e.stack : undefined,
  });
};

const handleResponse = (res, result, successStatus = HTTP_STATUS.OK) => {
  const sanitizedResult = { ...result };
  for (const key of ["data", "products", "user", "order", "items"]) {
    if (sanitizedResult[key] !== undefined) {
      sanitizedResult[key] = sanitizeOutputData(sanitizedResult[key]);
    }
  }

  if (sanitizedResult.errCode === 0) {
    const responsePayload = {
      status: successStatus === 201 ? "CREATED" : "SUCCESS",
      statusCode: successStatus,
      errCode: 0,
      errMessage: sanitizedResult.errMessage || VIETNAMESE_FALLBACK_MESSAGES[successStatus] || "Thao tác thành công!",
      message: sanitizedResult.message || (successStatus === 201 ? "Created" : "OK"),
      ...sanitizedResult,
    };
    return res.status(successStatus).json(responsePayload);
  }

  // Determine standard HTTP status code
  let status = result.statusCode || (typeof result.status === "number" ? result.status : null);

  if (!status) {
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
      status = HTTP_STATUS.UNAUTHORIZED; // 401
    } else if (
      result.errCode === 402 ||
      result.errCode === "PAYMENT_REQUIRED" ||
      rawMsg.includes("payment required") ||
      rawMsg.includes("chưa thanh toán") ||
      rawMsg.includes("yêu cầu thanh toán")
    ) {
      status = HTTP_STATUS.PAYMENT_REQUIRED; // 402
    } else if (
      result.errCode === 403 ||
      result.errCode === "FORBIDDEN" ||
      rawMsg.includes("forbidden") ||
      rawMsg.includes("không có quyền") ||
      rawMsg.includes("không được phép") ||
      rawMsg.includes("bị từ chối")
    ) {
      status = HTTP_STATUS.FORBIDDEN; // 403
    } else if (
      result.errCode === 404 ||
      result.errCode === "NOT_FOUND" ||
      rawMsg.includes("not found") ||
      rawMsg.includes("không tìm thấy") ||
      rawMsg.includes("không tồn tại")
    ) {
      status = HTTP_STATUS.NOT_FOUND; // 404
    } else if (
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
      status = HTTP_STATUS.CONFLICT; // 409
    } else if (
      result.errCode === 429 ||
      result.errCode === "TOO_MANY_REQUESTS" ||
      rawMsg.includes("too many requests") ||
      rawMsg.includes("quá nhiều yêu cầu") ||
      rawMsg.includes("quá nhanh") ||
      rawMsg.includes("vui lòng thử lại sau 15 phút")
    ) {
      status = HTTP_STATUS.TOO_MANY_REQUESTS; // 429
    } else if (
      result.errCode === 422 ||
      result.errCode === "UNPROCESSABLE_ENTITY" ||
      rawMsg.includes("không đủ số lượng") ||
      rawMsg.includes("hết hàng") ||
      rawMsg.includes("tồn kho") ||
      rawMsg.includes("vượt quá")
    ) {
      status = HTTP_STATUS.UNPROCESSABLE_ENTITY; // 422
    } else if (
      result.errCode === 500 ||
      result.errCode === -1 ||
      rawMsg.includes("internal server error") ||
      rawMsg.includes("lỗi máy chủ") ||
      rawMsg.includes("lỗi hệ thống")
    ) {
      status = HTTP_STATUS.INTERNAL_SERVER_ERROR; // 500
    } else {
      status = HTTP_STATUS.BAD_REQUEST; // 400
    }
  }

  // Ensure Vietnamese errMessage is polite and informative
  let finalErrMessage = result.errMessage || result.message;
  if (!finalErrMessage || finalErrMessage === "Error" || finalErrMessage === "Validation error" || finalErrMessage === "Internal server error") {
    finalErrMessage = VIETNAMESE_FALLBACK_MESSAGES[status] || "Đã xảy ra lỗi trong quá trình xử lý.";
  }

  const requestId = res.req?.requestId || res.locals?.requestId;
  const errorPayload = {
    status: HTTP_STATUS_TEXT[status] || "ERROR",
    statusCode: status,
    errCode: result.errCode || 1,
    ...(result.code ? { code: result.code } : {}),
    errMessage: finalErrMessage,
    message: result.message || HTTP_STATUS_TEXT[status] || "Error",
    errors: result.errors || null,
    data: result.data || null,
    ...(requestId ? { requestId } : {}),
  };

  return res.status(status).json(errorPayload);
};

const { validateImageBuffer } = require("./imageValidator");

const handleFileUpload = async (req, folder) => {
  if (req.file) {
    if (!validateImageBuffer(req.file.buffer)) {
      throw new Error("Tệp tải lên không phải là định dạng hình ảnh hợp lệ (Magic bytes mismatch).");
    }
    const upload = await uploadToCloudinary(req.file.buffer, folder);
    return upload.secure_url;
  }
  return null;
};

module.exports = {
  HTTP_STATUS,
  HTTP_STATUS_TEXT,
  VIETNAMESE_FALLBACK_MESSAGES,
  handleError,
  handleResponse,
  handleFileUpload,
  sanitizeOutputData,
};
