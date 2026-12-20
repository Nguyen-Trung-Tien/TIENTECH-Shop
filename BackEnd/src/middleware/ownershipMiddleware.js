const db = require("../models");
const { sendError } = require("../utils/controllerHelper");
const { isAdminRole, hasPermission } = require("../config/rbac");

/**
 * Centralized anti-IDOR middleware for DB-backed resources.
 * Verifies record[ownerField] === req.user.id unless allowAdminBypass is true
 * and the user is admin/root OR holds the explicitly supplied bypassPermission.
 */
const checkResourceOwnership = (
  modelName,
  paramKey = "id",
  ownerField = "userId",
  { allowAdminBypass = true, bypassPermission = null } = {},
) => {
  return async (req, res, next) => {
    if (!req.user) {
      return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
        { issue: "UNAUTHENTICATED" },
      ]);
    }

    const role = req.user.role;
    if (
      allowAdminBypass &&
      (isAdminRole(role) || (bypassPermission && hasPermission(role, bypassPermission)))
    ) {
      return next();
    }

    const resourceId = req.params?.[paramKey];
    if (!resourceId) {
      return sendError(res, "VALIDATION_ERROR", 400, [
        { field: paramKey, issue: "MISSING_RESOURCE_ID" },
      ]);
    }

    try {
      const model = db[modelName];
      if (!model || typeof model.findByPk !== "function") {
        return sendError(res, "INTERNAL_SERVER_ERROR", 500, []);
      }

      const record = await model.findByPk(resourceId, {
        attributes: ["id", ownerField],
      });

      if (!record) {
        return sendError(res, "RESOURCE_NOT_FOUND", 404, [
          { resource: modelName, id: resourceId },
        ]);
      }

      if (String(record[ownerField]) !== String(req.user.id)) {
        return sendError(res, "FORBIDDEN_RESOURCE_ACCESS", 403, [
          { resource: modelName, id: resourceId },
        ]);
      }

      req.resource = record;
      return next();
    } catch {
      return sendError(res, "SERVICE_UNAVAILABLE", 503, [
        { component: "database" },
      ]);
    }
  };
};

/**
 * Anti-IDOR middleware for routes parameterized by :userId (e.g., /order/user/:userId).
 */
const checkParamUserOwnership = (
  paramKey = "userId",
  { allowAdminBypass = true, bypassPermission = null } = {},
) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, "AUTH_TOKEN_REVOKED", 401, [
        { issue: "UNAUTHENTICATED" },
      ]);
    }

    const role = req.user.role;
    if (
      allowAdminBypass &&
      (isAdminRole(role) || (bypassPermission && hasPermission(role, bypassPermission)))
    ) {
      return next();
    }

    const targetUserId = req.params?.[paramKey];
    if (String(targetUserId) !== String(req.user.id)) {
      return sendError(res, "FORBIDDEN_RESOURCE_ACCESS", 403, [
        { field: paramKey, issue: "OWNERSHIP_MISMATCH" },
      ]);
    }

    return next();
  };
};

module.exports = {
  checkResourceOwnership,
  checkParamUserOwnership,
};
