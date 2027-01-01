/**
 * Single Source of Truth for Role-Based Access Control (RBAC).
 * `root` always retains full wildcard ("*") access to the entire system.
 * `admin` retains wildcard ("*") access except `ROOT_ONLY_PERMISSIONS`.
 */

const ROLES = {
  ROOT: "root",
  ADMIN: "admin",
  MANAGER: "manager",
  SALES: "sales",
  SUPPORT: "support",
  WAREHOUSE: "warehouse",
  CONTENT: "content",
  CUSTOMER: "customer",
};

const PERMISSIONS = {
  ALL: "*",
  DASHBOARD_VIEW: "dashboard:view",
  REVENUE_VIEW: "revenue:view",
  USERS_READ: "users:read",
  USERS_MANAGE: "users:manage",
  ORDERS_READ: "orders:read",
  ORDERS_UPDATE: "orders:update",
  ORDERS_DELETE: "orders:delete",
  PRODUCTS_READ: "products:read",
  PRODUCTS_MANAGE: "products:manage",
  CATEGORIES_MANAGE: "categories:manage",
  BRANDS_MANAGE: "brands:manage",
  ATTRIBUTES_MANAGE: "attributes:manage",
  INVENTORY_READ: "inventory:read",
  INVENTORY_MANAGE: "inventory:manage",
  PAYMENTS_READ: "payments:read",
  PAYMENTS_MANAGE: "payments:manage",
  INVOICES_READ: "invoices:read",
  INVOICES_MANAGE: "invoices:manage",
  WARRANTY_READ: "warranty:read",
  WARRANTY_MANAGE: "warranty:manage",
  TRADE_IN_READ: "trade_in:read",
  TRADE_IN_MANAGE: "trade_in:manage",
  LIVE_CHAT_MANAGE: "live_chat:manage",
  TICKETS_MANAGE: "tickets:manage",
  REVIEWS_READ: "reviews:read",
  REVIEWS_MANAGE: "reviews:manage",
  VOUCHERS_READ: "vouchers:read",
  VOUCHERS_MANAGE: "vouchers:manage",
  LOYALTY_MANAGE: "loyalty:manage",
  ARTICLES_MANAGE: "articles:manage",
  ABANDONED_CARTS_MANAGE: "abandoned_carts:manage",
  AUDIT_LOGS_VIEW: "audit_logs:view",
  SETTINGS_MANAGE: "settings:manage",
  SETTINGS_SECURITY_MANAGE: "settings:security_manage",
};

const ROOT_ONLY_PERMISSIONS = new Set([
  PERMISSIONS.SETTINGS_SECURITY_MANAGE,
]);

const ROLE_PERMISSIONS = {
  [ROLES.ROOT]: [PERMISSIONS.ALL],
  [ROLES.ADMIN]: [PERMISSIONS.ALL],
  [ROLES.MANAGER]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.REVENUE_VIEW,
    PERMISSIONS.USERS_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_UPDATE,
    PERMISSIONS.PRODUCTS_READ,
    PERMISSIONS.PRODUCTS_MANAGE,
    PERMISSIONS.CATEGORIES_MANAGE,
    PERMISSIONS.BRANDS_MANAGE,
    PERMISSIONS.ATTRIBUTES_MANAGE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_MANAGE,
    PERMISSIONS.PAYMENTS_READ,
    PERMISSIONS.INVOICES_READ,
    PERMISSIONS.INVOICES_MANAGE,
    PERMISSIONS.WARRANTY_READ,
    PERMISSIONS.WARRANTY_MANAGE,
    PERMISSIONS.TRADE_IN_READ,
    PERMISSIONS.TRADE_IN_MANAGE,
    PERMISSIONS.LIVE_CHAT_MANAGE,
    PERMISSIONS.TICKETS_MANAGE,
    PERMISSIONS.REVIEWS_READ,
    PERMISSIONS.REVIEWS_MANAGE,
    PERMISSIONS.VOUCHERS_READ,
    PERMISSIONS.VOUCHERS_MANAGE,
    PERMISSIONS.LOYALTY_MANAGE,
    PERMISSIONS.ARTICLES_MANAGE,
    PERMISSIONS.ABANDONED_CARTS_MANAGE,
  ],
  [ROLES.SALES]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_UPDATE,
    PERMISSIONS.PRODUCTS_READ,
    PERMISSIONS.VOUCHERS_READ,
    PERMISSIONS.INVOICES_READ,
    PERMISSIONS.INVOICES_MANAGE,
    PERMISSIONS.TRADE_IN_READ,
    PERMISSIONS.TRADE_IN_MANAGE,
    PERMISSIONS.ABANDONED_CARTS_MANAGE,
  ],
  [ROLES.SUPPORT]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.USERS_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.LIVE_CHAT_MANAGE,
    PERMISSIONS.TICKETS_MANAGE,
    PERMISSIONS.REVIEWS_READ,
    PERMISSIONS.REVIEWS_MANAGE,
    PERMISSIONS.WARRANTY_READ,
    PERMISSIONS.WARRANTY_MANAGE,
  ],
  [ROLES.WAREHOUSE]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.PRODUCTS_READ,
    PERMISSIONS.ORDERS_READ,
    PERMISSIONS.ORDERS_UPDATE,
    PERMISSIONS.INVENTORY_READ,
    PERMISSIONS.INVENTORY_MANAGE,
    PERMISSIONS.WARRANTY_READ,
  ],
  [ROLES.CONTENT]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.PRODUCTS_READ,
    PERMISSIONS.REVIEWS_READ,
    PERMISSIONS.ARTICLES_MANAGE,
  ],
  [ROLES.CUSTOMER]: [],
};

const getPermissionsForRole = (role) => {
  const key = String(role || "").toLowerCase();
  return ROLE_PERMISSIONS[key] || [];
};

const hasPermission = (role, permission) => {
  const key = String(role || "").toLowerCase();
  if (ROOT_ONLY_PERMISSIONS.has(permission)) {
    return key === ROLES.ROOT;
  }
  const perms = getPermissionsForRole(key);
  if (perms.includes(PERMISSIONS.ALL)) return true;
  return perms.includes(permission);
};

const hasAnyPermission = (role, permissions = []) => {
  if (!Array.isArray(permissions) || permissions.length === 0) return false;
  return permissions.some((p) => hasPermission(role, p));
};

const isAdminRole = (role) => {
  const key = String(role || "").toLowerCase();
  return key === ROLES.ADMIN || key === ROLES.ROOT;
};

const isStaffRole = (role) => {
  const key = String(role || "").toLowerCase();
  return key !== ROLES.CUSTOMER && Object.prototype.hasOwnProperty.call(ROLE_PERMISSIONS, key);
};

module.exports = {
  ROLES,
  PERMISSIONS,
  ROOT_ONLY_PERMISSIONS,
  ROLE_PERMISSIONS,
  getPermissionsForRole,
  hasPermission,
  hasAnyPermission,
  isAdminRole,
  isStaffRole,
};
