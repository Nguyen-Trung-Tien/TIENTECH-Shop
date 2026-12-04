const request = require("supertest");
const express = require("express");
const cookieParser = require("cookie-parser");
const db = require("../../src/models");
const { generateAccessToken } = require("../../src/utils/jwtHelper");
const { authenticateToken } = require("../../src/middleware/authMiddleware");
const { checkResourceOwnership } = require("../../src/middleware/ownershipMiddleware");
const { sendSuccess, sendError } = require("../../src/utils/controllerHelper");
const AppError = require("../../src/utils/AppError");
const redis = require("../../src/config/redis");

describe("Phase 1 RBAC, Fail-Closed Auth, IDOR & API Envelope", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const createTestApp = () => {
    const testApp = express();
    testApp.use(express.json());
    testApp.use(cookieParser());
    testApp.use((req, _res, next) => {
      req.requestId = "req_test_123";
      next();
    });

    testApp.get(
      "/api/v1/order/get-order/:id",
      authenticateToken,
      checkResourceOwnership("Order", "id", "userId"),
      (req, res) => sendSuccess(res, { id: req.params.id }),
    );

    testApp.delete(
      "/api/v1/address/delete-address/:addressId",
      authenticateToken,
      checkResourceOwnership("UserAddress", "addressId", "userId", {
        allowAdminBypass: false,
      }),
      (req, res) => sendSuccess(res, { deleted: true }),
    );

    testApp.get("/api/v1/test-app-error", (_req, _res, next) => {
      next(new AppError("VALIDATION_ERROR", 400, [{ field: "email", issue: "INVALID" }]));
    });

    testApp.use((err, req, res, _next) => {
      if (err instanceof AppError || err?.isOperational) {
        return sendError(res, err.code, err.statusCode, err.details);
      }
      return sendError(res, "INTERNAL_SERVER_ERROR", 500, []);
    });

    return testApp;
  };

  test("User B accessing User A's order returns 403 FORBIDDEN_RESOURCE_ACCESS", async () => {
    const testApp = createTestApp();
    jest.spyOn(redis, "getCache").mockResolvedValue(null);
    jest.spyOn(redis, "setCache").mockResolvedValue(undefined);
    jest.spyOn(db.User, "findByPk").mockResolvedValue({
      id: 2,
      isActive: true,
      role: "customer",
      tokenVersion: 1,
    });
    jest.spyOn(db.Order, "findByPk").mockResolvedValue({
      id: 99,
      userId: 1, // Owned by User A (id=1)
    });

    const tokenUserB = generateAccessToken({ id: 2, role: "customer", ver: 1 });
    const res = await request(testApp)
      .get("/api/v1/order/get-order/99")
      .set("Authorization", `Bearer ${tokenUserB}`);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "FORBIDDEN_RESOURCE_ACCESS",
        details: [{ resource: "Order", id: "99" }],
      },
      meta: {
        requestId: "req_test_123",
      },
    });
  });

  test("User B deleting User A's address returns 403 FORBIDDEN_RESOURCE_ACCESS", async () => {
    const testApp = createTestApp();
    jest.spyOn(redis, "getCache").mockResolvedValue(null);
    jest.spyOn(redis, "setCache").mockResolvedValue(undefined);
    jest.spyOn(db.User, "findByPk").mockResolvedValue({
      id: 2,
      isActive: true,
      role: "customer",
      tokenVersion: 1,
    });
    jest.spyOn(db.UserAddress, "findByPk").mockResolvedValue({
      id: 55,
      userId: 1, // Owned by User A
    });

    const tokenUserB = generateAccessToken({ id: 2, role: "customer", ver: 1 });
    const res = await request(testApp)
      .delete("/api/v1/address/delete-address/55")
      .set("Authorization", `Bearer ${tokenUserB}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("FORBIDDEN_RESOURCE_ACCESS");
  });

  test("User A accessing own order succeeds with unified envelope", async () => {
    const testApp = createTestApp();
    jest.spyOn(redis, "getCache").mockResolvedValue(null);
    jest.spyOn(redis, "setCache").mockResolvedValue(undefined);
    jest.spyOn(db.User, "findByPk").mockResolvedValue({
      id: 1,
      isActive: true,
      role: "customer",
      tokenVersion: 1,
    });
    jest.spyOn(db.Order, "findByPk").mockResolvedValue({
      id: 99,
      userId: 1,
    });

    const tokenUserA = generateAccessToken({ id: 1, role: "customer", ver: 1 });
    const res = await request(testApp)
      .get("/api/v1/order/get-order/99")
      .set("Authorization", `Bearer ${tokenUserA}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      data: { id: "99" },
      meta: { requestId: "req_test_123" },
    });
  });

  test("Fail-Closed Auth: returns 503 SERVICE_UNAVAILABLE when DB lookup fails", async () => {
    const testApp = createTestApp();
    jest.spyOn(redis, "getCache").mockResolvedValue(null);
    jest
      .spyOn(db.User, "findByPk")
      .mockRejectedValue(new Error("ECONNREFUSED"));

    const tokenUserA = generateAccessToken({ id: 1, role: "customer", ver: 1 });
    const res = await request(testApp)
      .get("/api/v1/order/get-order/99")
      .set("Authorization", `Bearer ${tokenUserA}`);

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        details: [{ component: "auth_database" }],
      },
      meta: { requestId: "req_test_123" },
    });
  });

  test("AppError is formatted by global error handler into unified envelope", async () => {
    const testApp = createTestApp();
    const res = await request(testApp).get("/api/v1/test-app-error");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        details: [{ field: "email", issue: "INVALID" }],
      },
      meta: { requestId: "req_test_123" },
    });
  });
});
