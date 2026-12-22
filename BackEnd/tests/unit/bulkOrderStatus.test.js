jest.mock("../../src/models", () => ({
  sequelize: {
    transaction: jest.fn(),
  },
  Order: {
    findByPk: jest.fn(),
  },
  OrderItem: {},
  Payment: {
    findOne: jest.fn(),
    create: jest.fn(),
  },
  User: {
    findByPk: jest.fn(),
  },
}));

jest.mock("../../src/services/order/use-cases/OrderCancellationHelper", () => ({
  dispatchOrderStatusSideEffects: jest.fn().mockResolvedValue(undefined),
  syncOrderCancellationSideEffects: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("../../src/config/redis", () => ({
  deleteCacheByPattern: jest.fn().mockResolvedValue(undefined),
}));

const db = require("../../src/models");
const {
  bulkUpdateOrderStatus,
} = require("../../src/services/order/use-cases/OrderStatusUseCase");
const {
  bulkUpdateOrderStatusSchema,
} = require("../../src/validators/schemas/order.schema");

const makeFakeTx = () => ({
  LOCK: { UPDATE: "UPDATE" },
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
});

describe("bulkUpdateOrderStatusSchema", () => {
  test("rejects empty orderIds", () => {
    const parsed = bulkUpdateOrderStatusSchema.safeParse({
      body: { orderIds: [], status: "confirmed" },
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects more than 50 orderIds", () => {
    const orderIds = Array.from({ length: 51 }, (_, i) => i + 1);
    const parsed = bulkUpdateOrderStatusSchema.safeParse({
      body: { orderIds, status: "confirmed" },
    });
    expect(parsed.success).toBe(false);
  });

  test("requires reason when status is cancelled", () => {
    const missing = bulkUpdateOrderStatusSchema.safeParse({
      body: { orderIds: [1, 2], status: "cancelled", reason: "   " },
    });
    expect(missing.success).toBe(false);

    const valid = bulkUpdateOrderStatusSchema.safeParse({
      body: { orderIds: [1, 2], status: "cancelled", reason: "Hết hàng" },
    });
    expect(valid.success).toBe(true);
  });
});

describe("bulkUpdateOrderStatus", () => {
  const adminUser = { id: 1, role: "admin", username: "admin" };

  beforeEach(() => {
    jest.clearAllMocks();
    db.sequelize.transaction.mockImplementation(async () => makeFakeTx());
  });

  test("rejects empty array and > 50 items", async () => {
    const emptyRes = await bulkUpdateOrderStatus([], "confirmed", adminUser);
    expect(emptyRes.errCode).toBe(1);

    const tooMany = Array.from({ length: 51 }, (_, i) => i + 1);
    const maxRes = await bulkUpdateOrderStatus(tooMany, "confirmed", adminUser);
    expect(maxRes.errCode).toBe(1);
  });

  test("requires reason when cancelling", async () => {
    const res = await bulkUpdateOrderStatus([1], "cancelled", adminUser, "  ");
    expect(res.errCode).toBe(1);
  });

  test("supports partial success and deduplicates orderIds", async () => {
    const orderPending = {
      id: 1,
      orderCode: "ORD001",
      userId: 10,
      status: "pending",
      confirmationHistory: [],
      save: jest.fn().mockResolvedValue(undefined),
    };
    const orderCompleted = {
      id: 2,
      orderCode: "ORD002",
      userId: 11,
      status: "completed",
      confirmationHistory: [],
      save: jest.fn().mockResolvedValue(undefined),
    };

    db.Order.findByPk.mockImplementation(async (id) => {
      if (String(id) === "1") return orderPending;
      if (String(id) === "2") return orderCompleted;
      return null;
    });

    const res = await bulkUpdateOrderStatus(
      [1, "1", 2, 999],
      "confirmed",
      adminUser,
      "Xác nhận lô sáng",
    );

    expect(res.errCode).toBe(0);
    expect(res.data.total).toBe(3);
    expect(res.data.successCount).toBe(1);
    expect(res.data.failureCount).toBe(2);
    expect(orderPending.status).toBe("confirmed");
    expect(orderPending.save).toHaveBeenCalledTimes(1);
    expect(orderCompleted.save).not.toHaveBeenCalled();

    const byId = Object.fromEntries(
      res.data.results.map((r) => [String(r.id), r]),
    );
    expect(byId["1"].success).toBe(true);
    expect(byId["1"].orderCode).toBe("ORD001");
    expect(byId["2"].success).toBe(false);
    expect(byId["999"].success).toBe(false);
  });

  test("isolates unexpected errors per order and processes IDs in sorted order", async () => {
    const callOrder = [];
    const order10 = {
      id: 10,
      orderCode: "ORD010",
      userId: 10,
      status: "pending",
      confirmationHistory: [],
      save: jest.fn().mockResolvedValue(undefined),
    };

    db.Order.findByPk.mockImplementation(async (id) => {
      callOrder.push(Number(id));
      if (Number(id) === 2) {
        throw new Error("Transient lock timeout");
      }
      if (Number(id) === 10) return order10;
      return null;
    });

    const res = await bulkUpdateOrderStatus(
      [10, 2],
      "confirmed",
      adminUser,
      "Xác nhận lô chiều",
    );

    expect(callOrder).toEqual([2, 10]);
    expect(res.errCode).toBe(0);
    expect(res.data.successCount).toBe(1);
    expect(res.data.failureCount).toBe(1);
    const byId = Object.fromEntries(
      res.data.results.map((r) => [String(r.id), r]),
    );
    expect(byId["2"].success).toBe(false);
    expect(byId["10"].success).toBe(true);
  });
});
