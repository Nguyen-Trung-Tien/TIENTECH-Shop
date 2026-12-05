const logger = require("../utils/logger");
const { sendError } = require("../utils/controllerHelper");

const validate = (schema) => (req, res, next) => {
  try {
    const parsed = schema.parse({
      body: req.body ?? {},
      query: req.query ?? {},
      params: req.params ?? {},
    });
    if (parsed && parsed.body !== undefined) {
      req.body = parsed.body;
    }
    next();
  } catch (error) {
    if (error.name === "ZodError" || Array.isArray(error.issues)) {
      const issues = error.issues || error.errors || [];
      return sendError(
        res,
        "VALIDATION_ERROR",
        400,
        issues.map((err) => ({
          field: (err.path || []).join("."),
          issue: err.message,
        })),
      );
    }
    logger.error("Zod Middleware Unexpected Error:", error);
    return sendError(res, "INTERNAL_SERVER_ERROR", 500, []);
  }
};

module.exports = { validate };
