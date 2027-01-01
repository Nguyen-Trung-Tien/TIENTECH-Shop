const { canTransitionOrderStatus } = require("../../src/services/order/use-cases/OrderStateMachine");
const { executeRefund } = require("../../src/services/order/payment/PaymentRefundService");
const OrderItemService = require("../../src/services/order/OrderItemService");
const PaymentService = require("../../src/services/order/PaymentService");
const UserMutationService = require("../../src/services/user/UserMutationService");
const UserStatusService = require("../../src/services/user/UserStatusService");
const NotificationService = require("../../src/services/notification/NotificationService");
const AdminService = require("../../src/services/common/AdminService");
const { checkMaintenanceMode } = require("../../src/middleware/authMiddleware");
const {
  createProductSchema,
  updateVoucherSchema,
  voucherSchema,
} = require("../../src/validators/schemas/catalog.schema");
const {
  returnRequestSchema,
  returnActionSchema,
} = require("../../src/validators/schemas/order.schema");
const db = require("../../src/models");

describe("Admin Production Audit Regression Invariants", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("Order State Machine & Financial Immutability", () => {
    it("blocks skipping order states (pending -> shipping, shipped -> completed)", () => {
      expect(canTransitionOrderStatus("pending", "shipping")).toBe(false);
      expect(canTransitionOrderStatus("pending", "shipped")).toBe(false);
      expect(canTransitionOrderStatus("shipped", "completed")).toBe(false);
      expect(canTransitionOrderStatus("pending", "confirmed")).toBe(true);
      expect(canTransitionOrderStatus("shipping", "delivered")).toBe(true);
      expect(canTransitionOrderStatus("delivered", "completed")).toBe(true);
    });

    it("blocks mutating or deleting order items directly", async () => {
      const c = await OrderItemService.createOrderItem({});
      const u = await OrderItemService.updateOrderItem(1, {});
      const d = await OrderItemService.deleteOrderItem(1);
      expect(c.code).toBe("FINANCIAL_RECORD_IMMUTABLE");
      expect(u.code).toBe("FINANCIAL_RECORD_IMMUTABLE");
      expect(d.code).toBe("FINANCIAL_RECORD_IMMUTABLE");
    });

    it("blocks hard-deleting completed/refunded payments", async () => {
      jest.spyOn(db.Payment, "findByPk").mockResolvedValue({
        id: 10,
        status: "completed",
        destroy: jest.fn(),
      });
      const res = await PaymentService.deletePayment(10);
      expect(res.statusCode).toBe(403);
      expect(res.code).toBe("FINANCIAL_RECORD_IMMUTABLE");
    });

    it("marks non-VNPay online refunds as pendingManual instead of fake success", async () => {
      const res = await executeRefund({ id: 1, totalPrice: 100000 }, { id: 2 }, "paypal");
      expect(res.success).toBe(false);
      expect(res.pendingManual).toBe(true);
    });
  });

  describe("Zod Schemas: Flash Sale, Voucher & Return Endpoints", () => {
    it("preserves flashSaleStock and flashSaleMaxPerUser in createProductSchema", () => {
      const parsed = createProductSchema.parse({
        body: {
          name: "RTX 5090",
          basePrice: 50000000,
          discount: 10,
          isFlashSale: true,
          flashSalePrice: 45000000,
          flashSaleStock: 20,
          flashSaleMaxPerUser: 2,
        },
      });
      expect(parsed.body.flashSaleStock).toBe(20);
      expect(parsed.body.flashSaleMaxPerUser).toBe(2);
    });

    it("rejects negative price and discount > 100 in createProductSchema", () => {
      expect(() =>
        createProductSchema.parse({ body: { name: "Bad", basePrice: -100 } }),
      ).toThrow();
      expect(() =>
        createProductSchema.parse({ body: { name: "Bad", discount: 150 } }),
      ).toThrow();
    });

    it("strips usedCount in updateVoucherSchema and rejects percentage > 100", () => {
      const parsed = updateVoucherSchema.parse({
        params: { id: 1 },
        body: { name: "Sale", usedCount: 0 },
      });
      expect(parsed.body.usedCount).toBeUndefined();
      expect(() =>
        voucherSchema.parse({
          body: {
            code: "SALE200",
            name: "Invalid",
            type: "percentage",
            value: 150,
            startDate: "2027-01-01",
            endDate: "2027-01-10",
          },
        }),
      ).toThrow();
    });

    it("preserves orderItemId in returnRequestSchema and returnActionSchema", () => {
      const reqParsed = returnRequestSchema.parse({
        body: { orderItemId: 42, reason: "Defective screen" },
      });
      expect(reqParsed.body.orderItemId).toBe(42);
      const actParsed = returnActionSchema.parse({
        body: { orderItemId: 42, action: "approve" },
      });
      expect(actParsed.body.orderItemId).toBe(42);
    });
  });

  describe("RBAC Privilege Escalation & Notification Isolation", () => {
    it("blocks non-root admin from deleting or locking another admin", async () => {
      jest.spyOn(db.User, "findByPk").mockResolvedValue({
        id: 2,
        role: "admin",
        isActive: true,
        email: "peer@admin.com",
      });

      const delRes = await UserMutationService.deleteUser(2, 1, "admin");
      expect(delRes.statusCode).toBe(403);
      expect(delRes.code).toBe("FORBIDDEN_ROLE");

      const statusRes = await UserStatusService.updateUserStatus({
        adminId: 1,
        adminRole: "admin",
        targetUserId: 2,
        status: "suspended",
      });
      expect(statusRes.statusCode).toBe(403);
      expect(statusRes.code).toBe("FORBIDDEN_ROLE");
    });

    it("clearAllNotifications only deletes personal userId notifications", async () => {
      const destroySpy = jest.spyOn(db.Notification, "destroy").mockResolvedValue(1);
      await NotificationService.clearAllNotifications(99, "warehouse");
      expect(destroySpy).toHaveBeenCalledWith({ where: { userId: 99 } });
    });

    it("globalSearch enforces RBAC permissions for restricted staff roles", async () => {
      const userSpy = jest.spyOn(db.User, "findAll").mockResolvedValue([]);
      const orderSpy = jest.spyOn(db.Order, "findAll").mockResolvedValue([]);
      const articleSpy = jest.spyOn(db.Article, "findAll").mockResolvedValue([]);
      jest.spyOn(db.Product, "findAll").mockResolvedValue([]);

      await AdminService.globalSearch("test", "content");
      expect(userSpy).not.toHaveBeenCalled();
      expect(orderSpy).not.toHaveBeenCalled();
      expect(articleSpy).toHaveBeenCalled();
    });

    it("checkMaintenanceMode exempts 2FA verify-login and Google OAuth routes", async () => {
      const next = jest.fn();
      await checkMaintenanceMode(
        { originalUrl: "/api/v1/user/2fa/verify-login", headers: {}, cookies: {} },
        {},
        next,
      );
      expect(next).toHaveBeenCalledTimes(1);

      const next2 = jest.fn();
      await checkMaintenanceMode(
        { originalUrl: "/api/v1/user/auth/google/callback?code=abc", headers: {}, cookies: {} },
        {},
        next2,
      );
      expect(next2).toHaveBeenCalledTimes(1);
    });
  });
});
