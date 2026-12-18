const UPPER_SNAKE_RE = /^[A-Z][A-Z0-9_]+$/;

class ServiceResult {
  /**
   * Trả về kết quả thành công
   * @param {any} data Dữ liệu trả về
   * @param {string} message Thông điệp thành công
   * @param {object|null} pagination Thông tin phân trang (nếu có)
   */
  static success(data = null, message = "OK", pagination = null) {
    return {
      errCode: 0,
      errMessage: message,
      data,
      ...(pagination && { pagination }),
    };
  }

  /**
   * Trả về kết quả lỗi chuẩn hóa UPPER_SNAKE_CASE
   * @param {string} code Mã lỗi UPPER_SNAKE_CASE
   * @param {number} statusCode HTTP status code
   * @param {Array|Object|null} details Chi tiết lỗi có cấu trúc
   */
  static fail(code = "BAD_REQUEST", statusCode = 400, details = []) {
    return {
      errCode: statusCode >= 500 ? -1 : 1,
      code,
      statusCode,
      data: null,
      details: Array.isArray(details) ? details : details ? [details] : [],
    };
  }

  /**
   * Trả về kết quả lỗi (tương thích ngược + hỗ trợ code UPPER_SNAKE_CASE)
   * @param {string} messageOrCode Mã lỗi UPPER_SNAKE_CASE hoặc thông điệp
   * @param {number} errCode Mã lỗi tùy chỉnh (mặc định 1)
   * @param {any} errors Dữ liệu chi tiết lỗi (nếu có)
   * @param {number|null} statusCode HTTP status code
   */
  static error(messageOrCode = "VALIDATION_ERROR", errCode = 1, errors = null, statusCode = null) {
    const isCode = typeof messageOrCode === "string" && UPPER_SNAKE_RE.test(messageOrCode);
    return {
      errCode: typeof errCode === "number" ? errCode : 1,
      ...(isCode ? { code: messageOrCode } : { errMessage: messageOrCode }),
      data: null,
      ...(statusCode && { statusCode }),
      ...(errors && { errors }),
    };
  }
}

module.exports = ServiceResult;
