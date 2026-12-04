const request = require("supertest");
const sharp = require("sharp");

jest.mock("../../src/config/redis", () => {
  const store = new Map();
  return {
    redisClient: { isOpen: false, once: jest.fn(), quit: jest.fn() },
    getCache: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    setCache: jest.fn(async (key, val) => {
      store.set(key, val);
      return true;
    }),
    deleteCache: jest.fn(async (key) => {
      store.delete(key);
      return true;
    }),
    deleteCacheByPattern: jest.fn(async () => 0),
    isRedisConnected: jest.fn(() => false),
    acquireCronLock: jest.fn(async () => "lock-token-1"),
    releaseLock: jest.fn(async () => true),
    __clearMockStore: () => store.clear(),
  };
});

jest.mock("../../src/models", () => {
  const mockSequelize = {
    transaction: jest.fn(),
    close: jest.fn(async () => undefined),
    authenticate: jest.fn(async () => undefined),
  };
  return {
    sequelize: mockSequelize,
    Order: { findAll: jest.fn() },
    OrderItem: { findAll: jest.fn() },
    Product: { findByPk: jest.fn() },
    ProductVariant: { findByPk: jest.fn() },
    InventoryLog: { create: jest.fn() },
    Voucher: { findOne: jest.fn() },
    VoucherUsage: { update: jest.fn() },
    User: {
      findOne: jest.fn(),
      findByPk: jest.fn(),
      update: jest.fn(),
      increment: jest.fn(),
    },
    UserSession: {
      findOne: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    SystemSetting: { findAll: jest.fn(async () => []) },
  };
});

const db = require("../../src/models");
const redisMock = require("../../src/config/redis");
const { getPagination } = require("../../src/utils/paginationHelper");
const { sanitizePagination } = require("../../src/middleware/paginationMiddleware");
const { processSafeImage, MAX_IMAGE_BYTES } = require("../../src/utils/imageProcessor");
const { syncOrderCancellationSideEffects } = require("../../src/services/order/use-cases/OrderCancellationHelper");
const { cancelExpiredPendingOrders } = require("../../src/cron/orderCron");
const OrderService = require("../../src/services/order/OrderService");
const AuthService = require("../../src/services/user/AuthService");
const { generateRefreshToken } = require("../../src/utils/jwtHelper");
const { hashToken, getRefreshTokenKey } = require("../../src/services/user/AuthHelper");
const app = require("../../src/app");

describe("Phase 6: Deep Optimization, Resilience & Security", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    redisMock.__clearMockStore();
  });

  describe("1. Pagination Hard Cap (limit <= 100 & page >= 1)", () => {
    test("getPagination clamps limit=9999 to 100 and page=0 to 1", () => {
      expect(getPagination(0, 9999)).toEqual({ offset: 0, limit: 100 });
      expect(getPagination(-5, 250)).toEqual({ offset: 0, limit: 100 });
      expect(getPagination(2, 20)).toEqual({ offset: 20, limit: 20 });
    });

    test("sanitizePagination middleware clamps req.query.limit=9999 to 100", () => {
      const req = { query: { page: "0", limit: "9999" } };
      const next = jest.fn();
      sanitizePagination(req, {}, next);
      expect(req.query.limit).toBe("100");
      expect(req.query.page).toBe("1");
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe("2. Public Cache-Control Headers", () => {
    test("Category & Brand public GET endpoints return Cache-Control header", async () => {
      const { setPublicCache } = require("../../src/middleware/cacheControlMiddleware");
      const headers = {};
      const res = { setHeader: (k, v) => { headers[k] = v; } };
      const next = jest.fn();
      setPublicCache(300, 60)({ method: "GET" }, res, next);
      expect(headers["Cache-Control"]).toBe("public, max-age=300, stale-while-revalidate=60");
      expect(next).toHaveBeenCalled();
    });
  });

  describe("3. Order Cron & Stock + InventoryLog Restoration", () => {
    test("cancelExpiredPendingOrders cancels expired pending orders", async () => {
      const spyUpdate = jest
        .spyOn(OrderService, "updateOrderStatus")
        .mockResolvedValue({ errCode: 0 });
      db.Order.findAll.mockResolvedValue([{ id: 101 }, { id: 102 }]);

      const result = await cancelExpiredPendingOrders(30);
      expect(result).toEqual({ skipped: false, cancelledCount: 2 });
      expect(spyUpdate).toHaveBeenCalledTimes(2);
      expect(spyUpdate).toHaveBeenCalledWith(
        101,
        "cancelled",
        null,
        "SYSTEM_AUTO_CANCEL_PAYMENT_TIMEOUT",
      );
      spyUpdate.mockRestore();
    });

    test("syncOrderCancellationSideEffects restores stock and writes InventoryLog", async () => {
      const mockTx = { LOCK: { UPDATE: "UPDATE" }, commit: jest.fn(), rollback: jest.fn() };
      const mockProduct = { id: 10, totalStock: 5, sold: 3, save: jest.fn(async () => {}) };
      const mockVariant = { id: 20, stock: 2, save: jest.fn(async () => {}) };

      db.OrderItem.findAll.mockResolvedValue([{ productId: 10, variantId: 20, quantity: 2 }]);
      db.Product.findByPk.mockResolvedValue(mockProduct);
      db.ProductVariant.findByPk.mockResolvedValue(mockVariant);

      await syncOrderCancellationSideEffects(
        { id: 99, voucherCode: null, pointsUsed: 0, confirmationHistory: [], save: jest.fn(async () => {}) },
        "SYSTEM_AUTO_CANCEL_PAYMENT_TIMEOUT",
        null,
        mockTx,
      );

      expect(mockProduct.totalStock).toBe(7);
      expect(mockVariant.stock).toBe(4);
      expect(db.InventoryLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          productId: 10,
          variantId: 20,
          orderId: 99,
          changeAmount: 2,
          stockBefore: 2,
          stockAfter: 4,
          reason: "order_cancelled",
        }),
        { transaction: mockTx },
      );
    });
  });

  describe("4. Safe Image Upload Processor (Magic Bytes + UUID + WebP)", () => {
    test("rejects invalid magic bytes and oversized buffers", async () => {
      await expect(processSafeImage(Buffer.from("not-an-image-buffer"))).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
        statusCode: 400,
      });

      const oversized = Buffer.alloc(MAX_IMAGE_BYTES + 1, 0);
      await expect(processSafeImage(oversized)).rejects.toMatchObject({
        code: "VALIDATION_ERROR",
        statusCode: 400,
      });
    });

    test("processes valid PNG buffer into UUID .webp buffer", async () => {
      const pngBuffer = await sharp({
        create: {
          width: 32,
          height: 32,
          channels: 3,
          background: { r: 255, g: 0, b: 0 },
        },
      })
        .png()
        .toBuffer();

      const result = await processSafeImage(pngBuffer);
      expect(result.mimeType).toBe("image/webp");
      expect(result.filename).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i,
      );
      expect(Buffer.isBuffer(result.buffer)).toBe(true);
    });
  });

  describe("5. Account Lockout (5 fails -> 15 min) & Refresh Token Reuse Detection", () => {
    test("5 consecutive failed login attempts lock account with ACCOUNT_TEMPORARILY_LOCKED", async () => {
      db.User.findOne.mockResolvedValue(null);

      for (let i = 0; i < 5; i += 1) {
        const res = await AuthService.login("victim@tientech.vn", "WrongPass123!");
        expect(res.errCode).toBe(2);
      }

      const lockedRes = await AuthService.login("victim@tientech.vn", "WrongPass123!");
      expect(lockedRes.statusCode).toBe(429);
      expect(lockedRes.errorCode).toBe("ACCOUNT_TEMPORARILY_LOCKED");
      expect(lockedRes.details[0]).toMatchObject({
        field: "email",
        issue: "ACCOUNT_TEMPORARILY_LOCKED",
      });
    });

    test("reusing a rotated/old refresh token revokes all user sessions", async () => {
      const oldToken = generateRefreshToken({ id: 77, email: "u@tientech.vn", role: "customer", ver: 0 });
      const currentToken = generateRefreshToken({ id: 77, email: "u@tientech.vn", role: "customer", ver: 1 });

      await redisMock.setCache(getRefreshTokenKey(77), {
        hash: hashToken(currentToken),
        expiresAt: new Date(Date.now() + 60000).toISOString(),
        email: "u@tientech.vn",
        role: "customer",
        ver: 0,
      });

      const res = await AuthService.refreshToken(oldToken);
      expect(res.statusCode).toBe(401);
      expect(db.User.increment).toHaveBeenCalledWith("tokenVersion", { by: 1, where: { id: 77 } });
      expect(db.User.update).toHaveBeenCalledWith(
        { refreshTokenHash: null, refreshTokenExpiresAt: null },
        { where: { id: 77 } },
      );
    });
  });

  describe("6. Payload 100kb Limit & Graceful Shutdown", () => {
    test("rejects JSON body larger than 100kb", async () => {
      const hugePayload = { data: "x".repeat(120 * 1024) };
      const res = await request(app).post("/api/v1/user/login").send(hugePayload);
      expect(res.status).toBe(413);
    });

    test("shutdown('SIGTERM') closes sequelize cleanly", async () => {
      const { shutdown } = require("../../src/server");
      await shutdown("SIGTERM");
      expect(db.sequelize.close).toHaveBeenCalled();
    });
  });
});
