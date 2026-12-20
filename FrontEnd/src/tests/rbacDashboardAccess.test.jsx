import { describe, it, expect } from "vitest";
import { isStaffRole, hasPermission, hasAnyPermission, PERMISSIONS } from "../utils/rbac";
import { filterAdminDomainsByRole, getAdminDomains } from "../Admin/config/adminNavigation";

const t = (k) => k;

describe("RBAC Dashboard Access & Navigation Filtering", () => {
  it("recognizes all staff roles and excludes customer", () => {
    for (const role of ["root", "admin", "manager", "sales", "support", "warehouse", "content"]) {
      expect(isStaffRole(role)).toBe(true);
      expect(hasPermission(role, PERMISSIONS.DASHBOARD_VIEW)).toBe(true);
    }
    expect(isStaffRole("customer")).toBe(false);
    expect(isStaffRole(undefined)).toBe(false);
    expect(hasPermission("customer", PERMISSIONS.DASHBOARD_VIEW)).toBe(false);
  });

  it("supports hasAnyPermission correctly", () => {
    expect(hasAnyPermission("sales", [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.ORDERS_READ])).toBe(true);
    expect(hasAnyPermission("content", [PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.AUDIT_LOGS_VIEW])).toBe(false);
    expect(hasAnyPermission("admin", [PERMISSIONS.SETTINGS_MANAGE])).toBe(true);
  });

  it("filters sidebar domains strictly by role permissions", () => {
    const allDomains = getAdminDomains(t);

    const contentDomains = filterAdminDomainsByRole(allDomains, "content");
    const contentPaths = contentDomains.flatMap((d) => d.items.map((i) => i.to));
    expect(contentPaths).toContain("/admin/dashboard");
    expect(contentPaths).toContain("/admin/articles");
    expect(contentPaths).not.toContain("/admin/settings");
    expect(contentPaths).not.toContain("/admin/audit-logs");
    expect(contentPaths).not.toContain("/admin/users");

    const adminDomains = filterAdminDomainsByRole(allDomains, "admin");
    const adminPaths = adminDomains.flatMap((d) => d.items.map((i) => i.to));
    expect(adminPaths).toContain("/admin/settings");
    expect(adminPaths).toContain("/admin/audit-logs");
  });
});
