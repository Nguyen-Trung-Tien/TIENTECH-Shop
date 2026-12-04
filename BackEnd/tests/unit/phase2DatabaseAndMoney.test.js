const db = require("../../src/models");
const redisConfig = require("../../src/config/redis");
const OrderCreationUseCase = require("../../src/services/order/use-cases/OrderCreationUseCase");
const {
  toVndInt,
  addMoney,
  subMoney,
  mulMoney,
  calcDiscountPercent,
  toDecimalString,
} = require("../../src/utils/priceHelper");

describe("Phase 2 Database, DECIMAL(15,2) Money Helpers & Order Transaction", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(redisConfig, "acquireLock").mockResolvedValue("mock-lock-token");
    jest.spyOn(redisConfig, "releaseLock").mockResolvedValue(true);
  });

  describe("priceHelper DECIMAL(15,2) safe arithmetic", () => {
    test("avoids string concatenation when Sequelize returns DECIMAL as strings", () => {
      expect(toVndInt("15990000.00")).toBe(15990000);
      expect(addMoney("15990000.00", "500000.00")).toBe(16490000);
      expect(subMoney("15990000.00", "1000000.00")).toBe(14990000);
      expect(mulMoney("2500000.00", 3)).toBe(7500000);
      expect(calcDiscountPercent("10000000.00", 15)).toBe(8500000);
      expect(toDecimalString(8500000)).toBe("8500000.00");
    });
  });

  describe("OrderCreationUseCase atomic stock & idempotency", () => {
    test("rolls back cleanly and returns 409 INVENTORY_OUT_OF_STOCK when stock is insufficient", async () => {
      const mockTx = {
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true),
        LOCK: { UPDATE: "UPDATE" },
      };
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(mockTx);
      jest.spyOn(db.ProductImage, "findAll").mockResolvedValue([]);
      jest.spyOn(db.Product, "findByPk").mockResolvedValue({
        id: 11,
        name: "SSD 1TB",
        basePrice: "2000000.00",
        totalStock: 2,
        isActive: true,
        hasVariants: false,
      });
      const orderCreateSpy = jest.spyOn(db.Order, "create");

      const res = await OrderCreationUseCase.createOrder(
        {
          userId: 9,
          shippingAddress: "Da Nang",
          orderItems: [{ productId: 11, quantity: 5 }],
        },
        { id: 9, role: "customer" },
      );

      expect(res.errCode).toBe(409);
      expect(res.code).toBe("INVENTORY_OUT_OF_STOCK");
      expect(mockTx.rollback).toHaveBeenCalled();
      expect(mockTx.commit).not.toHaveBeenCalled();
      expect(orderCreateSpy).not.toHaveBeenCalled();
    });

    test("replays existing order when idempotencyKey matches in DB", async () => {
      const mockTx = {
        commit: jest.fn().mockResolvedValue(true),
        rollback: jest.fn().mockResolvedValue(true),
        LOCK: { UPDATE: "UPDATE" },
      };
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(mockTx);
      const existingOrder = {
        id: 501,
        orderCode: "ORD_REPLAY_501",
        userId: 9,
        idempotencyKey: "idem-key-501",
        totalPrice: "1500000.00",
      };
      jest.spyOn(db.Order, "findOne").mockResolvedValue(existingOrder);
      const orderCreateSpy = jest.spyOn(db.Order, "create");

      const res = await OrderCreationUseCase.createOrder(
        {
          userId: 9,
          shippingAddress: "Da Nang",
          idempotencyKey: "idem-key-501",
          orderItems: [{ productId: 11, quantity: 1 }],
        },
        { id: 9, role: "customer" },
      );

      expect(res.errCode).toBe(0);
      expect(res.replayed).toBe(true);
      expect(res.data).toEqual(existingOrder);
      expect(mockTx.commit).toHaveBeenCalled();
      expect(orderCreateSpy).not.toHaveBeenCalled();
    });
  });
});
