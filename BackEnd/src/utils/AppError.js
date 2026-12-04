class AppError extends Error {
  /**
   * @param {string} code UPPER_SNAKE_CASE error code from docs/04-API-CONTRACT.md
   * @param {number} statusCode HTTP status code
   * @param {Array|Object} details Structured error details
   */
  constructor(code = "INTERNAL_SERVER_ERROR", statusCode = 500, details = []) {
    super(code);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = Array.isArray(details)
      ? details
      : details
        ? [details]
        : [];
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
