jest.mock("../../src/models", () => ({
  sequelize: {
    transaction: jest.fn(),
  },
  WarrantyRecord: { findAndCountAll: jest.fn() },
  InventoryLog: { findAndCountAll: jest.fn(), create: jest.fn() },
  Product: { findByPk: jest.fn(), count: jest.fn() },
  ProductVariant: { findOne: jest.fn() },
  AuditLog: { findAndCountAll: jest.fn() },
  AbandonedCartLog: { findAndCountAll: jest.fn(), count: jest.fn() },
  Order: {},
  User: {},
  Cart: {},
}));

const db = require("../../src/models");
const WarrantyService = require("../../src/services/order/WarrantyService");
const InventoryLogService = require("../../src/services/common/InventoryLogService");
const AuditLogService = require("../../src/services/common/AuditLogService");
const AbandonedCartQueryService = require("../../src/services/common/AbandonedCartQueryService");
const InventoryLogRouter = require("../../src/routes/InventoryLogRouter");
const AuditLogRouter = require("../../src/routes/AuditLogRouter");
const AbandonedCartRouter = require("../../src/routes/AbandonedCartRouter");
const WarrantyRouter = require("../../src/routes/WarrantyRouter");

const getRoutePaths = (router) =>
  router.stack
    .filter((layer) => layer.route)
    .map((layer) => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods),
      stackLen: layer.route.stack.length,
    }));

describe("Phase 1 Admin Modules (Warranty, Inventory, Audit, AbandonedCart)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("routers register expected admin routes with auth/RBAC middleware layers", () => {
    const warrantyRoutes = getRoutePaths(WarrantyRouter);
    const adminWarranty = warrantyRoutes.find((r) => r.path === "/admin/all");
    expect(adminWarranty).toBeDefined();
    expect(adminWarranty.methods).toContain("get");
    expect(adminWarranty.stackLen).toBeGreaterThanOrEqual(3); // auth + role + controller

    const invRoutes = getRoutePaths(InventoryLogRouter);
    expect(invRoutes.find((r) => r.path === "/" && r.methods.includes("get")).stackLen).toBeGreaterThanOrEqual(3);
    expect(invRoutes.find((r) => r.path === "/adjust" && r.methods.includes("post")).stackLen).toBeGreaterThanOrEqual(5);

    const auditRoutes = getRoutePaths(AuditLogRouter);
    expect(auditRoutes.find((r) => r.path === "/" && r.methods.includes("get")).stackLen).toBeGreaterThanOrEqual(3);

    const abandonedRoutes = getRoutePaths(AbandonedCartRouter);
    expect(abandonedRoutes.find((r) => r.path === "/" && r.methods.includes("get")).stackLen).toBeGreaterThanOrEqual(3);
  });

  test("WarrantyService.getAllWarranties returns paginated result", async () => {
    db.WarrantyRecord.findAndCountAll.mockResolvedValue({
      rows: [{ id: 1, serialOrImei: "IMEI1234" }],
      count: 1,
    });

    const result = await WarrantyService.getAllWarranties({ page: 1, limit: 10, search: "imei1234" });
    expect(result.errCode).toBe(0);
    expect(result.data.items).toHaveLength(1);
    expect(result.data.pagination).toEqual({
      page: 1,
      limit: 10,
      totalItems: 1,
      totalPages: 1,
    });
  });

  test("InventoryLogService.adjustStock rejects zero delta without starting transaction", async () => {
    const result = await InventoryLogService.adjustStock({ productId: 1, changeAmount: 0, note: "test" }, 99);
    expect(result.errCode).toBe(1);
    expect(result.errMessage).toBe("INVALID_STOCK_DELTA");
    expect(db.sequelize.transaction).not.toHaveBeenCalled();
  });

  test("InventoryLogService.adjustStock rolls back on insufficient stock", async () => {
    const tx = { commit: jest.fn(), rollback: jest.fn(), LOCK: { UPDATE: "UPDATE" } };
    db.sequelize.transaction.mockResolvedValue(tx);
    db.Product.findByPk.mockResolvedValue({ id: 5, totalStock: 2, update: jest.fn() });

    const result = await InventoryLogService.adjustStock({ productId: 5, changeAmount: -5, note: "xuất lỗi" }, 1);
    expect(result.errCode).toBe(4);
    expect(result.errMessage).toBe("INSUFFICIENT_STOCK");
    expect(tx.rollback).toHaveBeenCalledTimes(1);
    expect(tx.commit).not.toHaveBeenCalled();
  });

  test("AuditLogService.getAuditLogs returns paginated records", async () => {
    db.AuditLog.findAndCountAll.mockResolvedValue({
      rows: [{ id: 7, action: "UPDATE_ROLE", status: "SUCCESS" }],
      count: 1,
    });
    const res = await AuditLogService.getAuditLogs({ page: 1, limit: 25, status: "SUCCESS" });
    expect(res.errCode).toBe(0);
    expect(res.data.items).toHaveLength(1);
  });

  test("AbandonedCartQueryService.getAbandonedCarts computes recovery rate accurately", async () => {
    db.AbandonedCartLog.findAndCountAll.mockResolvedValue({ rows: [{ id: 1 }], count: 1 });
    db.AbandonedCartLog.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(3);

    const res = await AbandonedCartQueryService.getAbandonedCarts({ page: 1, limit: 20 });
    expect(res.errCode).toBe(0);
    expect(res.data.summary).toEqual({
      totalCount: 10,
      recoveredCount: 3,
      pendingCount: 7,
      recoveryRate: 30,
      recoveredRevenue: 0,
    });
  });
});
