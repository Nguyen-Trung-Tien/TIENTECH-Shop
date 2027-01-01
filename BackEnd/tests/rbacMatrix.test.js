const {
  ROLES,
  PERMISSIONS,
  ROOT_ONLY_PERMISSIONS,
  hasPermission,
  isAdminRole,
  isStaffRole,
} = require("../src/config/rbac");
const { authorizePermission } = require("../src/middleware/authMiddleware");

const createMockRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = jest.fn((code) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn((payload) => {
    res.body = payload;
    return res;
  });
  return res;
};

describe("RBAC Matrix & authorizePermission middleware", () => {
  it("grants root full wildcard access and admin wildcard access except root-only permissions", () => {
    Object.values(PERMISSIONS).forEach((perm) => {
      expect(hasPermission(ROLES.ROOT, perm)).toBe(true);
      expect(hasPermission(ROLES.ADMIN, perm)).toBe(
        !ROOT_ONLY_PERMISSIONS.has(perm)
      );
    });
    expect(hasPermission(ROLES.ROOT, PERMISSIONS.SETTINGS_SECURITY_MANAGE)).toBe(true);
    expect(hasPermission(ROLES.ADMIN, PERMISSIONS.SETTINGS_SECURITY_MANAGE)).toBe(false);
    expect(isAdminRole(ROLES.ADMIN)).toBe(true);
    expect(isAdminRole(ROLES.ROOT)).toBe(true);
    expect(isAdminRole(ROLES.MANAGER)).toBe(false);
  });

  it("restricts root-only permissions to root in authorizePermission middleware", () => {
    const mw = authorizePermission(PERMISSIONS.SETTINGS_SECURITY_MANAGE);
    const adminRes = createMockRes();
    const adminNext = jest.fn();
    mw({ user: { id: 1, role: ROLES.ADMIN } }, adminRes, adminNext);
    expect(adminNext).not.toHaveBeenCalled();
    expect(adminRes.statusCode).toBe(403);

    const rootNext = jest.fn();
    mw({ user: { id: 99, role: ROLES.ROOT } }, createMockRes(), rootNext);
    expect(rootNext).toHaveBeenCalledTimes(1);
  });

  it("scopes specialist roles strictly", () => {
    expect(hasPermission(ROLES.WAREHOUSE, PERMISSIONS.INVENTORY_MANAGE)).toBe(true);
    expect(hasPermission(ROLES.WAREHOUSE, PERMISSIONS.SETTINGS_MANAGE)).toBe(false);

    expect(hasPermission(ROLES.SUPPORT, PERMISSIONS.LIVE_CHAT_MANAGE)).toBe(true);
    expect(hasPermission(ROLES.SUPPORT, PERMISSIONS.AUDIT_LOGS_VIEW)).toBe(false);

    expect(hasPermission(ROLES.SALES, PERMISSIONS.INVOICES_MANAGE)).toBe(true);
    expect(hasPermission(ROLES.SALES, PERMISSIONS.USERS_MANAGE)).toBe(false);

    expect(hasPermission(ROLES.CONTENT, PERMISSIONS.ARTICLES_MANAGE)).toBe(true);
    expect(hasPermission(ROLES.CONTENT, PERMISSIONS.PAYMENTS_MANAGE)).toBe(false);

    expect(hasPermission(ROLES.MANAGER, PERMISSIONS.REVENUE_VIEW)).toBe(true);
    expect(hasPermission(ROLES.MANAGER, PERMISSIONS.SETTINGS_MANAGE)).toBe(false);
  });

  it("denies customer all admin permissions", () => {
    expect(isStaffRole(ROLES.CUSTOMER)).toBe(false);
    expect(hasPermission(ROLES.CUSTOMER, PERMISSIONS.DASHBOARD_VIEW)).toBe(false);

    const mw = authorizePermission(PERMISSIONS.ORDERS_READ);
    const req = { user: { id: 10, role: ROLES.CUSTOMER } };
    const res = createMockRes();
    const next = jest.fn();

    mw(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
  });

  it("allows admin and authorized specialist through authorizePermission", () => {
    const mw = authorizePermission(PERMISSIONS.INVENTORY_MANAGE);
    const next = jest.fn();

    mw({ user: { id: 1, role: ROLES.ADMIN } }, createMockRes(), next);
    mw({ user: { id: 2, role: ROLES.WAREHOUSE } }, createMockRes(), next);
    expect(next).toHaveBeenCalledTimes(2);
  });
});
