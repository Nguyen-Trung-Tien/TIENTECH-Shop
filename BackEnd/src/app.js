require("./config/env");
const express = require("express");
const crypto = require("crypto");
const helmet = require("helmet");
const compression = require("compression");
const pinoHttp = require("pino-http");
const routes = require("./routes");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const passport = require("passport");
const logger = require("./utils/logger");
const { generalLimiter } = require("./middleware/rateLimiter");
const { sanitizePagination } = require("./middleware/paginationMiddleware");
const { getAllowedOrigins } = require("./config/corsConfig");
const { sendSuccess, sendError } = require("./utils/controllerHelper");
const AppError = require("./utils/AppError");

const isProduction = process.env.NODE_ENV === "production";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

// Request ID Middleware for error tracing
app.use((req, res, next) => {
  const reqId = req.headers["x-request-id"] || crypto.randomUUID();
  req.requestId = String(reqId);
  res.setHeader("X-Request-Id", req.requestId);
  next();
});

// Structured HTTP Request Logging
if (process.env.NODE_ENV !== "test") {
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId,
      autoLogging: {
        ignore: (req) =>
          req.url === "/health" || req.url === "/healthz" || req.url === "/readyz",
      },
    }),
  );
}

// Compression
app.use(compression());

// Security Headers Middleware via Helmet + Permissions-Policy
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'", "https:"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    frameguard: { action: "deny" },
    xssFilter: false,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: isProduction
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
  }),
);

app.use((req, res, next) => {
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  next();
});

app.use(passport.initialize());

/*
CORS CONFIG
*/
const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        // Return false to let CORS middleware block the origin without throwing an uncaught 500 error
        callback(null, false);
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-XSRF-TOKEN",
      "X-Idempotency-Key",
      "Accept",
      "Cache-Control",
      "Pragma",
    ],
    exposedHeaders: ["X-XSRF-TOKEN", "X-Idempotency-Replayed"],
  }),
);

/*
BODY PARSER & COOKIE PARSER
*/
app.use(
  express.json({
    limit: "100kb",
    verify: (req, _res, buf) => {
      if (buf && buf.length) {
        req.rawBody = buf.toString("utf8");
      }
    },
  }),
);
app.use(express.urlencoded({ limit: "100kb", extended: true }));
app.use(cookieParser());

/*
EXPOSE XSRF-TOKEN HEADER FOR CROSS-ORIGIN FRONTENDS (CORS-RESTRICTED)
*/
app.use((req, res, next) => {
  if (req.cookies && req.cookies["XSRF-TOKEN"]) {
    res.setHeader("X-XSRF-TOKEN", req.cookies["XSRF-TOKEN"]);
  }
  next();
});

/*
CSRF PROTECTION FOR COOKIE-AUTHENTICATED MUTATIONS
*/
app.use((req, res, next) => {
  const mutationMethods = ["POST", "PUT", "PATCH", "DELETE"];
  if (!mutationMethods.includes(req.method)) {
    return next();
  }

  // Bypass CSRF for public payment webhooks / unauthenticated endpoints
  // Strip query parameters to prevent query-string injection bypass (e.g. ?bypass=/webhook)
  const normalizedPath =
    (req.originalUrl || req.path || "").split("?")[0].replace(/\/+$/, "") ||
    "/";
  const CSRF_EXEMPT_EXACT = [
    "/api/v1/vnpay/vnpay_ipn",
    "/api/v1/vnpay/vnpay-ipn",
    "/api/v1/user/forgot-password",
    "/api/v1/user/reset-password",
    "/api/v1/user/login",
    "/api/v1/user/create",
    "/api/v1/user/create-new-user",
    "/api/v1/user/verify-otp",
    "/api/v1/user/verify-email",
  ];

  const isExempt =
    CSRF_EXEMPT_EXACT.includes(normalizedPath) ||
    normalizedPath.startsWith("/api/v1/webhook") ||
    normalizedPath.startsWith("/api/v1/vnpay/vnpay_ipn") ||
    normalizedPath.startsWith("/api/v1/vnpay/vnpay-ipn");

  if (isExempt) {
    return next();
  }

  const hasAuthCookie =
    req.cookies && (req.cookies.accessToken || req.cookies.refreshToken);
  if (hasAuthCookie) {
    const origin = req.headers["origin"];
    const referer = req.headers["referer"];

    let requestOrigin = null;
    if (origin) {
      requestOrigin = origin;
    } else if (referer) {
      try {
        const parsed = new URL(referer);
        requestOrigin = parsed.origin;
      } catch (_err) {}
    }

    if (requestOrigin) {
      const isAllowed = allowedOrigins.some((allowed) => {
        return requestOrigin.toLowerCase() === allowed.toLowerCase();
      });
      if (!isAllowed) {
        return sendError(res, "CSRF_TOKEN_INVALID", 403, [
          { issue: "ORIGIN_NOT_ALLOWED" },
        ]);
      }
    } else if (process.env.NODE_ENV !== "test") {
      return sendError(res, "CSRF_TOKEN_INVALID", 403, [
        { issue: "ORIGIN_HEADER_MISSING" },
      ]);
    }

    const xsrfCookie = req.cookies["XSRF-TOKEN"];
    if (xsrfCookie) {
      const xsrfHeader = req.headers["x-xsrf-token"];
      const cookieBuf = Buffer.from(String(xsrfCookie));
      const headerBuf = Buffer.from(String(xsrfHeader || ""));
      if (
        cookieBuf.length !== headerBuf.length ||
        !crypto.timingSafeEqual(cookieBuf, headerBuf)
      ) {
        return sendError(res, "CSRF_TOKEN_INVALID", 403, [
          { issue: "TOKEN_MISMATCH" },
        ]);
      }
    } else if (process.env.NODE_ENV === "production") {
      return sendError(res, "CSRF_TOKEN_INVALID", 403, [
        { issue: "TOKEN_MISSING" },
      ]);
    }
  }

  next();
});

/*
RATE LIMITER
*/
app.use("/api/", generalLimiter);

/*
HEALTH & READINESS CHECKS
*/
app.get("/health", async (req, res) => {
  const db = require("./models");
  try {
    await db.sequelize.authenticate();
    return sendSuccess(
      res,
      {
        status: "ok",
        database: "connected",
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
      {},
      200,
    );
  } catch (err) {
    logger.error({ err, requestId: req.requestId }, "Health check DB failure");
    return sendError(res, "SERVICE_UNAVAILABLE", 503, [
      { component: "database", issue: "DISCONNECTED" },
    ]);
  }
});

app.get("/healthz", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get("/readyz", async (req, res) => {
  const db = require("./models");
  const redis = require("./config/redis");

  let dbOk = false;
  try {
    await db.sequelize.authenticate();
    dbOk = true;
  } catch {
    dbOk = false;
  }

  const redisConnected = redis.isRedisConnected();
  const redisRequired = process.env.REDIS_REQUIRED === "true";
  const ready = dbOk && (!redisRequired || redisConnected);

  return res.status(ready ? 200 : 503).json({
    status: ready ? "ready" : "not_ready",
    database: dbOk ? "ok" : "error",
    redis: redisConnected
      ? "connected"
      : redisRequired
        ? "error"
        : "optional_offline",
    timestamp: new Date().toISOString(),
  });
});

/*
MAINTENANCE MODE CHECK
*/
const { checkMaintenanceMode } = require("./middleware/authMiddleware");
app.use(checkMaintenanceMode);

/*
PAGINATION CAP & ROUTES
*/
app.use(sanitizePagination);
if (process.env.NODE_ENV !== "production" || process.env.ENABLE_API_DOCS === "true") {
  const { buildOpenApiSpec } = require("./config/openapi");
  app.get("/api/v1/docs/openapi.json", (_req, res) => {
    return res.status(200).json(buildOpenApiSpec());
  });
}
routes(app);

/*
GLOBAL ERROR HANDLER
*/
app.use((err, req, res, _next) => {
  if (err instanceof AppError || err?.isOperational) {
    return sendError(
      res,
      err.code || "VALIDATION_ERROR",
      err.statusCode || 400,
      err.details || [],
    );
  }

  if (err?.name === "SequelizeUniqueConstraintError") {
    const details = (err.errors || []).map((e) => ({
      field: e.path || "unknown",
      issue: "UNIQUE_VIOLATION",
    }));
    return sendError(res, "RESOURCE_CONFLICT", 409, details);
  }

  if (err?.name === "SequelizeValidationError") {
    const details = (err.errors || []).map((e) => ({
      field: e.path || "unknown",
      issue: e.validatorKey || "VALIDATION_ERROR",
    }));
    return sendError(res, "VALIDATION_ERROR", 400, details);
  }

  if (err?.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return sendError(res, "BAD_REQUEST", 400, [
      { field: "body", issue: "INVALID_JSON" },
    ]);
  }

  if (err?.type === "entity.too.large" || err?.status === 413) {
    return sendError(res, "PAYLOAD_TOO_LARGE", 413, [
      { field: "body", issue: "PAYLOAD_TOO_LARGE" },
    ]);
  }

  if (err?.name === "MulterError") {
    return sendError(res, "VALIDATION_ERROR", 400, [
      { field: err.field || "file", issue: err.code || "FILE_UPLOAD_ERROR" },
    ]);
  }

  const statusCode =
    err.statusCode || (typeof err.status === "number" ? err.status : 500);
  if (statusCode >= 400 && statusCode < 500) {
    return sendError(
      res,
      err.code || (statusCode === 400 ? "BAD_REQUEST" : "VALIDATION_ERROR"),
      statusCode,
      err.details || [],
    );
  }

  logger.error({ err, requestId: req.requestId }, "Unhandled server error");
  return sendError(
    res,
    "INTERNAL_SERVER_ERROR",
    500,
    process.env.NODE_ENV === "development" && err?.message
      ? [{ issue: err.message }]
      : [],
  );
});

module.exports = app;
