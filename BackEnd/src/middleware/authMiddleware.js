const logger = require("../utils/logger");
const { verifyAccessTokenDetailed } = require("../utils/jwtHelper");
const { getCache } = require("../config/redis");
const { getTokenBlacklistKey } = require("../services/user/AuthHelper");
const { resolveUserStatus, isTokenVersionStale } = require("../utils/authTokenValidator");
const { sendError } = require("../utils/controllerHelper");
const { hasPermission, hasAnyPermission, isStaffRole, PERMISSIONS } = require("../config/rbac");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  let token = authHeader && authHeader.split(" ")[1];

  // Nếu không có token trong header, thử lấy từ cookie
  if (!token) {
    token = req.cookies?.accessToken;
  }

  if (!token) {
    return sendError(res, "AUTH_TOKEN_REVOKED", 401, [{ issue: "NO_TOKEN" }]);
  }

  const result = verifyAccessTokenDetailed(token);
  if (!result.valid) {
    if (result.expired) {
      return sendError(res, "AUTH_TOKEN_EXPIRED", 401, [
        { issue: "TOKEN_EXPIRED" },
      ]);
    }
    return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
      { issue: "INVALID_TOKEN" },
    ]);
  }

  // Check Redis Token Blacklist after verifying JWT signature to prevent Redis amplification DoS
  const isBlacklisted = await getCache(getTokenBlacklistKey(token));
  if (isBlacklisted) {
    return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
      { issue: "TOKEN_BLACKLISTED" },
    ]);
  }

  const userId = result.decoded?.id;
  if (userId) {
    const { notFound, userStatus, dbError } = await resolveUserStatus(userId);
    if (dbError) {
      logger.warn(
        { requestId: req.requestId, userId, path: req.originalUrl },
        "authenticateToken fail-closed 503 due to auth_database error",
      );
      return sendError(res, "SERVICE_UNAVAILABLE", 503, [
        { component: "auth_database" },
      ]);
    }

    if (notFound) {
      return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
        { issue: "USER_NOT_FOUND" },
      ]);
    }

    if (userStatus && !userStatus.isActive) {
      return sendError(res, "AUTH_ACCOUNT_LOCKED", 403, [
        { issue: "ACCOUNT_LOCKED" },
      ]);
    }

    if (isTokenVersionStale(result.decoded, userStatus)) {
      return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
        { issue: "TOKEN_VERSION_STALE" },
      ]);
    }

    req.user = {
      ...result.decoded,
      role: userStatus?.role || result.decoded.role,
    };
  } else {
    req.user = result.decoded;
  }
  next();
};

const optionalAuthenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  let token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    token = req.cookies?.accessToken;
  }

  if (token) {
    const result = verifyAccessTokenDetailed(token);
    if (result.valid) {
      const isBlacklisted = await getCache(getTokenBlacklistKey(token));
      if (!isBlacklisted) {
        const userId = result.decoded?.id;
        if (userId) {
          const { userStatus } = await resolveUserStatus(userId);
          if (userStatus && userStatus.isActive && !isTokenVersionStale(result.decoded, userStatus)) {
            req.user = { ...result.decoded, role: userStatus.role || result.decoded.role };
          }
        } else {
          req.user = result.decoded;
        }
      }
    }
  }
  next();
};

const authorizeRoles = (...roles) => {
  const allowedRoles = Array.isArray(roles[0]) ? roles[0] : roles;
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
        { issue: "UNAUTHENTICATED" },
      ]);
    }
    const userRole = req.user.role;
    const hasRole =
      (allowedRoles.length > 0 && allowedRoles.includes(userRole)) ||
      (userRole === "root" && allowedRoles.includes("admin")) ||
      (allowedRoles.includes("customer") && isStaffRole(userRole));

    if (!hasRole) {
      return sendError(res, "FORBIDDEN_ROLE", 403, [
        { requiredRoles: allowedRoles, currentRole: userRole },
      ]);
    }
    next();
  };
};

const authorizeRole = authorizeRoles;

const authorizePermission = (...requiredPermissions) => {
  const permissions = Array.isArray(requiredPermissions[0])
    ? requiredPermissions[0]
    : requiredPermissions;
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
        { issue: "UNAUTHENTICATED" },
      ]);
    }
    const userRole = req.user.role;
    const allowed =
      permissions.length === 1
        ? hasPermission(userRole, permissions[0])
        : hasAnyPermission(userRole, permissions);
    if (!allowed) {
      return sendError(res, "FORBIDDEN_ROLE", 403, [
        { requiredPermissions: permissions, currentRole: userRole },
      ]);
    }
    next();
  };
};

const checkMaintenanceMode = async (req, res, next) => {
  const rawPath = req.originalUrl || req.path || "";
  const normalizedPath = rawPath.split("?")[0].replace(/\/+$/, "") || "/";

  // Bypass maintenance for admin routes, system settings, health/readiness probes, auth refresh/logout, VNPay callbacks
  const MAINTENANCE_EXEMPT_EXACT = [
    "/healthz",
    "/readyz",
    "/api/v1/user/login",
    "/api/v1/user/2fa/verify-login",
    "/api/v1/user/auth/google",
    "/api/v1/user/auth/google/callback",
    "/api/v1/user/refresh-token",
    "/api/v1/user/logout",
    "/api/v1/system/public",
    "/api/v1/system-settings/public",
  ];
  const MAINTENANCE_EXEMPT_PREFIXES = [
    "/api/v1/admin",
    "/api/v1/system-settings",
    "/api/v1/vnpay/vnpay_ipn",
    "/api/v1/vnpay/vnpay-ipn",
    "/api/v1/vnpay/vnpay_return",
    "/api/v1/vnpay/vnpay-return",
  ];

  const isExempt =
    MAINTENANCE_EXEMPT_EXACT.includes(normalizedPath) ||
    MAINTENANCE_EXEMPT_PREFIXES.some(
      (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`)
    );

  if (isExempt) {
    return next();
  }

  try {
    const SystemSettingService = require("../services/system/SystemSettingService");
    const isMaintenance = await SystemSettingService.getSetting("MAINTENANCE_MODE", false);
    if (isMaintenance === true || isMaintenance === "true") {
      // If user is an active, non-revoked admin/root, allow bypass
      const authHeader = req.headers["authorization"];
      let token = authHeader && authHeader.split(" ")[1];
      if (!token) token = req.cookies?.accessToken;
      if (token) {
        const isBlacklisted = await getCache(getTokenBlacklistKey(token));
        if (!isBlacklisted) {
          const result = verifyAccessTokenDetailed(token);
          if (
            result.valid &&
            hasPermission(result.decoded.role, PERMISSIONS.SETTINGS_MANAGE)
          ) {
            const { notFound, userStatus } = await resolveUserStatus(result.decoded.id);
            if (
              !notFound &&
              userStatus?.isActive &&
              !isTokenVersionStale(result.decoded, userStatus) &&
              hasPermission(userStatus.role, PERMISSIONS.SETTINGS_MANAGE)
            ) {
              return next();
            }
          }
        }
      }

      logger.info(
        { requestId: req.requestId, path: normalizedPath },
        "checkMaintenanceMode blocked request with 503",
      );
      return sendError(res, "SERVICE_UNAVAILABLE", 503, [
        { component: "maintenance" },
      ]);
    }
  } catch (err) {
    logger.error("Maintenance check error:", err);
  }

  next();
};

module.exports = {
  authenticateToken,
  authenticate: authenticateToken,
  optionalAuthenticateToken,
  authorizeRole,
  authorizeRoles,
  authorizePermission,
  checkMaintenanceMode,
};

