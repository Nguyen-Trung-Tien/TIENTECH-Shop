import React from "react";
import { useSelector } from "react-redux";
import { hasPermission } from "../../utils/rbac";

/**
 * Declarative Role-Based Access Control gate.
 * Renders children only when the active user's role is included in allowedRoles
 * and/or satisfies requiredPermission.
 */
const RoleGate = ({
  allowedRoles = [],
  requiredPermission = null,
  user: explicitUser,
  fallback = null,
  children,
}) => {
  const reduxUser = useSelector((state) => state?.user?.user);
  const currentUser = explicitUser !== undefined ? explicitUser : reduxUser;

  if (!currentUser) return fallback;

  if (requiredPermission && !hasPermission(currentUser.role, requiredPermission)) {
    return fallback;
  }

  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
    return children;
  }

  const userRole = String(currentUser.role || "").toLowerCase();
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());

  if (!normalizedAllowed.includes(userRole)) {
    return fallback;
  }

  return children;
};

export default RoleGate;
