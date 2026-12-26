const request = require("supertest");
const app = require("../../src/app");
const db = require("../../src/models");
const redis = require("../../src/config/redis");
const { generateAccessToken } = require("../../src/utils/jwtHelper");
const AdminService = require("../../src/services/common/AdminService");
const OrderService = require("../../src/services/order/OrderService");
const SystemSettingService = require("../../src/services/system/SystemSettingService");

describe("Phase 5 Integration Tests: Auth/RBAC, Anti-IDOR, Order Concurrency & Idempotency", () => {
  beforeEach(() => {
    jest.spyOn(redis, "getCache").mockResolvedValue(null);
    jest.spyOn(redis, "setCache").mockResolvedValue(undefined);
    jest.spyOn(redis, "deleteCache").mockResolvedValue(undefined);
    jest.spyOn(redis, "deleteCacheByPattern").mockResolvedValue(undefined);
    jest.spyOn(redis, "acquireLock").mockResolvedValue("mock_lock_token");
    jest.spyOn(redis, "releaseLock").mockResolvedValue(true);
    jest.spyOn(redis, "isRedisConnected").mockReturnValue(false);
    jest.spyOn(SystemSettingService, "getSetting").mockImplementation(async (key, fallback) => {
      if (key === "MAINTENANCE_MODE") return false;
      if (key === "PAYMENT_COD_ENABLED") return true;
      if (key === "DEFAULT_SHIPPING_FEE") return 30000;
      if (key === "FREESHIP_MIN_ORDER") return 500000;
      if (key === "EMAIL_NOTIFY_USER_ORDER_CREATED") return false;
      if (key === "EMAIL_NOTIFY_ADMIN_NEW_ORDER") return false;
      return fallback;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const mockActiveUser = (user) => {
    jest.spyOn(db.User, "findByPk").mockImplementation(async (id) => {
      if (Number(id) === Number(user.id)) return user;
      return null;
    });
  };

  // =========================================================================
  // 1. Auth & RBAC (Guest / Customer / Staff / Admin -> 401 / 403 / 200 / 503)
  // =========================================================================
  describe("1. Auth & RBAC Enforcement", () => {
    test("Guest (unauthenticated) accessing protected routes returns 401", async () => {
      const [resAdmin, resAllOrders, resCreateOrder] = await Promise.all([
        request(app).get("/api/v1/admin/dashboard"),
        request(app).get("/api/v1/order/get-all-orders"),
        request(app).post("/api/v1/order/create-new-order").send({}),
      ]);

      expect(resAdmin.status).toBe(401);
      expect(resAdmin.body.success).toBe(false);
      expect(resAdmin.body.error.code).toBe("AUTH_TOKEN_REVOKED");

      expect(resAllOrders.status).toBe(401);
      expect(resAllOrders.body.success).toBe(false);

      expect(resCreateOrder.status).toBe(401);
      expect(resCreateOrder.body.success).toBe(false);
    });

    test("Customer accessing admin-only routes returns 403 FORBIDDEN_ROLE", async () => {
      const customer = { id: 10, role: "customer", isActive: true, tokenVersion: 1 };
      mockActiveUser(customer);
      const token = generateAccessToken({ id: customer.id, role: "customer", ver: 1 });

      const [resDashboard, resAllOrders] = await Promise.all([
        request(app).get("/api/v1/admin/dashboard").set("Authorization", `Bearer ${token}`),
        request(app).get("/api/v1/order/get-all-orders").set("Authorization", `Bearer ${token}`),
      ]);

      expect(resDashboard.status).toBe(403);
      expect(resDashboard.body.success).toBe(false);
      expect(resDashboard.body.error.code).toBe("FORBIDDEN_ROLE");

      expect(resAllOrders.status).toBe(403);
      expect(resAllOrders.body.success).toBe(false);
      expect(resAllOrders.body.error.code).toBe("FORBIDDEN_ROLE");
    });

    test("Staff accessing admin-only routes returns 403 FORBIDDEN_ROLE", async () => {
      const staff = { id: 15, role: "staff", isActive: true, tokenVersion: 1 };
      mockActiveUser(staff);
      const token = generateAccessToken({ id: staff.id, role: "staff", ver: 1 });

      const [resDashboard, resDeleteOrder] = await Promise.all([
        request(app).get("/api/v1/admin/dashboard").set("Authorization", `Bearer ${token}`),
        request(app).delete("/api/v1/order/delete-order/1").set("Authorization", `Bearer ${token}`),
      ]);

      expect(resDashboard.status).toBe(403);
      expect(resDashboard.body.error.code).toBe("FORBIDDEN_ROLE");

      expect(resDeleteOrder.status).toBe(403);
      expect(resDeleteOrder.body.error.code).toBe("FORBIDDEN_ROLE");
    });

    test("Admin accessing admin dashboard succeeds with 200", async () => {
      const admin = { id: 1, role: "admin", isActive: true, tokenVersion: 1 };
      mockActiveUser(admin);
      jest.spyOn(AdminService, "getDashboardData").mockResolvedValue({
        totalOrders: 12,
        totalRevenue: 15000000,
      });

      const token = generateAccessToken({ id: admin.id, role: "admin", ver: 1 });
      const res = await request(app)
        .get("/api/v1/admin/dashboard")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual({ totalOrders: 12, totalRevenue: 15000000 });
    });

    test("Fail-Closed Auth: returns 503 SERVICE_UNAVAILABLE when DB errors on cache miss", async () => {
      jest.spyOn(db.User, "findByPk").mockRejectedValue(new Error("ECONNREFUSED"));
      const token = generateAccessToken({ id: 99, role: "customer", ver: 1 });

      const res = await request(app)
        .get("/api/v1/order/user/99")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("SERVICE_UNAVAILABLE");
    });
  });

  // =========================================================================
  // 2. Anti-IDOR Protection
  // =========================================================================
  describe("2. Anti-IDOR Protection (Customer A vs Customer B)", () => {
    const customerA = { id: 101, role: "customer", isActive: true, tokenVersion: 1 };
    const orderOwnedByB = { id: 999, userId: 202, status: "pending" };

    beforeEach(() => {
      mockActiveUser(customerA);
      jest.spyOn(db.Order, "findByPk").mockImplementation(async (id) => {
        if (Number(id) === orderOwnedByB.id) return orderOwnedByB;
        return null;
      });
    });

    test("Customer A reading Customer B's order returns 403 FORBIDDEN_RESOURCE_ACCESS", async () => {
      const tokenA = generateAccessToken({ id: customerA.id, role: "customer", ver: 1 });

      const res = await request(app)
        .get(`/api/v1/order/get-order/${orderOwnedByB.id}`)
        .set("Authorization", `Bearer ${tokenA}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN_RESOURCE_ACCESS");
    });

    test("Customer A cancelling Customer B's order returns 403 FORBIDDEN_RESOURCE_ACCESS", async () => {
      const tokenA = generateAccessToken({ id: customerA.id, role: "customer", ver: 1 });

      const res = await request(app)
        .put(`/api/v1/order/update-status-order/${orderOwnedByB.id}/status`)
        .set("Authorization", `Bearer ${tokenA}`)
        .send({ status: "cancelled" });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN_RESOURCE_ACCESS");
    });

    test("Customer A listing Customer B's orders via /user/:userId returns 403 FORBIDDEN_RESOURCE_ACCESS", async () => {
      const tokenA = generateAccessToken({ id: customerA.id, role: "customer", ver: 1 });

      const res = await request(app)
        .get(`/api/v1/order/user/${orderOwnedByB.userId}`)
        .set("Authorization", `Bearer ${tokenA}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN_RESOURCE_ACCESS");
    });
  });

  // =========================================================================
  // 3. Order Transaction & Concurrency Race Condition (Last 1 in stock)
  // =========================================================================
  describe("3. Order Transaction & Concurrent Stock Race Condition", () => {
    test("5 concurrent orders for 1 remaining item: exactly 1 succeeds, 4 fail with 409, stock = 0", async () => {
      // Simulated atomic InnoDB row state + mutex queue for LOCK.UPDATE
      let productStock = 1;
      let orderIdSeq = 500;
      let mutexChain = Promise.resolve();

      const withRowLock = (fn) => {
        const next = mutexChain.then(fn, fn);
        mutexChain = next.catch(() => {});
        return next;
      };

      const users = [1, 2, 3, 4, 5].map((id) => ({
        id,
        role: "customer",
        isActive: true,
        tokenVersion: 1,
      }));

      jest.spyOn(db.User, "findByPk").mockImplementation(async (id) => {
        return users.find((u) => u.id === Number(id)) || null;
      });

      jest.spyOn(db.sequelize, "transaction").mockImplementation(async () => {
        let releaseLockFn = null;
        let lockAcquired = false;
        const tx = {
          LOCK: { UPDATE: "UPDATE" },
          commit: jest.fn(async () => {
            if (releaseLockFn) {
              releaseLockFn();
              releaseLockFn = null;
            }
          }),
          rollback: jest.fn(async () => {
            if (releaseLockFn) {
              releaseLockFn();
              releaseLockFn = null;
            }
          }),
          acquireMutex: async () => {
            if (lockAcquired) return;
            lockAcquired = true;
            await new Promise((resolve) => {
              withRowLock(
                () =>
                  new Promise((unlock) => {
                    releaseLockFn = unlock;
                    resolve();
                  }),
              );
            });
          },
        };
        return tx;
      });

      jest.spyOn(db.ProductImage, "findAll").mockResolvedValue([]);
      jest.spyOn(db.Product, "findByPk").mockImplementation(async (id, opts) => {
        if (opts?.transaction?.acquireMutex) {
          await opts.transaction.acquireMutex();
        }
        return {
          id: Number(id),
          name: "Limited Laptop",
          isActive: true,
          hasVariants: false,
          totalStock: productStock,
          basePrice: 10000000,
          discount: 0,
        };
      });

      jest.spyOn(db.Product, "update").mockImplementation(async () => {
        if (productStock < 1) {
          return [0];
        }
        productStock -= 1;
        return [1];
      });

      jest.spyOn(db.Order, "findOne").mockResolvedValue(null);
      jest.spyOn(db.Order, "create").mockImplementation(async (payload) => {
        orderIdSeq += 1;
        return { id: orderIdSeq, ...payload };
      });
      if (db.InventoryLog) {
        jest.spyOn(db.InventoryLog, "bulkCreate").mockResolvedValue([]);
      }
      jest.spyOn(db.Cart, "findOne").mockResolvedValue(null);

      const responses = await Promise.all(
        users.map((u) => {
          const token = generateAccessToken({ id: u.id, role: "customer", ver: 1 });
          return request(app)
            .post("/api/v1/order/create-new-order")
            .set("Authorization", `Bearer ${token}`)
            .set("X-Idempotency-Key", `concurrent-order-${u.id}-${Date.now()}`)
            .send({
              shippingAddress: "123 Nguyen Hue, Q1",
              receiverName: `Buyer ${u.id}`,
              receiverPhone: "0901234567",
              paymentMethod: "cod",
              checkoutMode: "buy_now",
              orderItems: [{ productId: 77, quantity: 1 }],
            });
        }),
      );

      const succeeded = responses.filter((r) => r.status === 201);
      const outOfStock = responses.filter((r) => r.status === 409);

      expect(succeeded).toHaveLength(1);
      expect(outOfStock).toHaveLength(4);
      outOfStock.forEach((r) => {
        expect(r.body.success).toBe(false);
        expect(r.body.error.code).toBe("INVENTORY_OUT_OF_STOCK");
      });
      expect(productStock).toBe(0);
    });
  });

  // =========================================================================
  // 4. Idempotency (Duplicate POST /create-new-order with same X-Idempotency-Key)
  // =========================================================================
  describe("4. Idempotency Guard on Order Creation", () => {
    test("Sending 2 POST /create-new-order requests with same X-Idempotency-Key creates only 1 order", async () => {
      const customer = { id: 303, role: "customer", isActive: true, tokenVersion: 1 };
      mockActiveUser(customer);

      const spyCreateOrder = jest.spyOn(OrderService, "createOrder").mockResolvedValue({
        errCode: 0,
        errMessage: "Create order successfully",
        data: { id: 888, orderCode: "ORD_IDEMP_888", totalPrice: 10000000 },
      });

      const token = generateAccessToken({ id: customer.id, role: "customer", ver: 1 });
      const idempotencyKey = `idem-order-${Date.now()}`;
      const orderPayload = {
        shippingAddress: "789 Le Loi, Q1",
        receiverName: "Nguyen Van A",
        receiverPhone: "0912345678",
        paymentMethod: "cod",
        checkoutMode: "buy_now",
        orderItems: [{ productId: 10, quantity: 1 }],
      };

      const res1 = await request(app)
        .post("/api/v1/order/create-new-order")
        .set("Authorization", `Bearer ${token}`)
        .set("X-Idempotency-Key", idempotencyKey)
        .send(orderPayload);

      const res2 = await request(app)
        .post("/api/v1/order/create-new-order")
        .set("Authorization", `Bearer ${token}`)
        .set("X-Idempotency-Key", idempotencyKey)
        .send(orderPayload);

      expect(res1.status).toBe(201);
      expect(res1.body.success).toBe(true);
      expect(res1.body.data.id).toBe(888);

      expect(res2.status).toBe(201);
      expect(res2.headers["x-idempotency-replayed"]).toBe("true");
      expect(res2.body).toEqual(res1.body);

      // OrderService.createOrder must only be invoked ONCE
      expect(spyCreateOrder).toHaveBeenCalledTimes(1);
    });

    test("Preserves shippingProvider/shippingProvince in orderSchema and returns 500 (not 400) on unexpected DB errors", async () => {
      const customer = { id: 304, role: "customer", isActive: true, tokenVersion: 1 };
      mockActiveUser(customer);

      const spyCreateOrder = jest.spyOn(OrderService, "createOrder").mockResolvedValue({
        errCode: 0,
        errMessage: "Create order successfully",
        data: { id: 889, orderCode: "ORD_SHIP_889", totalPrice: 500000 },
      });

      const token = generateAccessToken({ id: customer.id, role: "customer", ver: 1 });
      const resOk = await request(app)
        .post("/api/v1/order/create-new-order")
        .set("Authorization", `Bearer ${token}`)
        .set("X-Idempotency-Key", `idem-ship-${Date.now()}`)
        .send({
          shippingAddress: "123 Le Loi, Q1",
          shippingProvince: "Ho Chi Minh",
          shippingProvider: "ghtk",
          receiverName: "Nguyen Van B",
          receiverPhone: "0912345679",
          paymentMethod: "cod",
          checkoutMode: "buy_now",
          orderItems: [{ productId: 10, quantity: 1 }],
        });

      expect(resOk.status).toBe(201);
      expect(spyCreateOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          shippingProvider: "ghtk",
          shippingProvince: "Ho Chi Minh",
        }),
        expect.anything(),
      );

      spyCreateOrder.mockRestore();

      const txMock = {
        LOCK: { UPDATE: "UPDATE" },
        commit: jest.fn(),
        rollback: jest.fn(),
      };
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(txMock);
      jest.spyOn(db.Order, "findOne").mockRejectedValue(new Error("Simulated DB failure"));

      const resErr = await request(app)
        .post("/api/v1/order/create-new-order")
        .set("Authorization", `Bearer ${token}`)
        .set("X-Idempotency-Key", `idem-db-err-${Date.now()}`)
        .send({
          shippingAddress: "123 Le Loi, Q1",
          receiverName: "Nguyen Van B",
          receiverPhone: "0912345679",
          paymentMethod: "cod",
          checkoutMode: "buy_now",
          orderItems: [{ productId: 10, quantity: 1 }],
        });

      expect(resErr.status).toBe(500);
      expect(resErr.body.success).toBe(false);
      expect(resErr.body.error.code).toBe("INTERNAL_SERVER_ERROR");
      expect(txMock.rollback).toHaveBeenCalled();
    });

    test("Passes non-null balanceAfter to LoyaltyTransaction.create when redeeming loyalty points", async () => {
      const customer = {
        id: 305,
        role: "customer",
        isActive: true,
        tokenVersion: 1,
        points: 500,
        decrement: jest.fn().mockResolvedValue(undefined),
      };
      mockActiveUser(customer);

      const txMock = {
        LOCK: { UPDATE: "UPDATE" },
        commit: jest.fn().mockResolvedValue(undefined),
        rollback: jest.fn().mockResolvedValue(undefined),
      };
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(txMock);
      jest.spyOn(db.Order, "findOne").mockResolvedValue(null);
      jest.spyOn(db.ProductImage, "findAll").mockResolvedValue([]);
      jest.spyOn(db.Product, "findByPk").mockResolvedValue({
        id: 10,
        name: "Test Phone",
        isActive: true,
        hasVariants: false,
        totalStock: 10,
        basePrice: 1000000,
        discount: 0,
      });
      jest.spyOn(db.Product, "update").mockResolvedValue([1]);
      jest.spyOn(db.Order, "create").mockResolvedValue({
        id: 901,
        orderCode: "ORD_LOYALTY_901",
        totalPrice: 900000,
      });
      const spyLoyaltyCreate = jest
        .spyOn(db.LoyaltyTransaction, "create")
        .mockResolvedValue({ id: 1 });
      if (db.InventoryLog) {
        jest.spyOn(db.InventoryLog, "bulkCreate").mockResolvedValue([]);
      }
      jest.spyOn(db.Cart, "findOne").mockResolvedValue(null);

      const token = generateAccessToken({ id: customer.id, role: "customer", ver: 1 });
      const res = await request(app)
        .post("/api/v1/order/create-new-order")
        .set("Authorization", `Bearer ${token}`)
        .set("X-Idempotency-Key", `idem-loyalty-${Date.now()}`)
        .send({
          shippingAddress: "123 Le Loi, Q1",
          receiverName: "Nguyen Van C",
          receiverPhone: "0912345670",
          paymentMethod: "cod",
          checkoutMode: "buy_now",
          pointsUsed: 100,
          orderItems: [{ productId: 10, quantity: 1 }],
        });

      expect(res.status).toBe(201);
      expect(spyLoyaltyCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 305,
          orderId: 901,
          type: "redeem",
          points: -100,
          balanceAfter: 400,
        }),
        expect.objectContaining({ transaction: txMock }),
      );
    });
  });
});
