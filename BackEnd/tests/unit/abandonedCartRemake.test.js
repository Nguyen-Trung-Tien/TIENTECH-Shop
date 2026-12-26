jest.mock("../../src/models", () => ({
  Cart: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
  CartItem: {},
  Product: {},
  ProductVariant: {},
  User: {},
  Order: {
    sum: jest.fn(),
  },
  Voucher: {
    create: jest.fn(),
  },
  AbandonedCartLog: {
    findAll: jest.fn(),
    findAndCountAll: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
  },
}));

jest.mock("../../src/services/notification/NotificationService", () => ({
  createNotification: jest.fn().mockResolvedValue({}),
}));

jest.mock("../../src/services/common/EmailService", () => ({
  sendEmailAsync: jest.fn().mockResolvedValue({}),
}));

const db = require("../../src/models");
const AbandonedCartQueryService = require("../../src/services/common/AbandonedCartQueryService");
const AbandonedCartRecoveryService = require("../../src/services/order/AbandonedCartRecoveryService");

describe("Abandoned Carts Remake — Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("getLiveAbandonedCarts computes cartValue, itemCount, and atRiskRevenue accurately", async () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    db.Cart.findAll.mockResolvedValue([
      {
        id: 10,
        userId: 7,
        updatedAt: threeHoursAgo,
        user: { id: 7, username: "alice", email: "alice@example.com" },
        cartItems: [
          {
            id: 101,
            productId: 1,
            quantity: 2,
            updatedAt: threeHoursAgo,
            product: { id: 1, name: "RTX 5070", basePrice: 20000000 },
            variant: { id: 11, sku: "RTX-5070", price: 21000000, salePrice: 19500000 },
          },
        ],
      },
    ]);
    db.AbandonedCartLog.findAll.mockResolvedValue([
      { cartId: 10, sentAt: threeHoursAgo, recoveredOrderId: null },
    ]);

    const res = await AbandonedCartQueryService.getLiveAbandonedCarts({ minHours: 1 });
    expect(res.errCode).toBe(0);
    expect(res.data.summary).toEqual({
      liveCartsCount: 1,
      atRiskRevenue: 39000000,
    });
    expect(res.data.items[0].itemCount).toBe(2);
    expect(res.data.items[0].reminderCount).toBe(1);
  });

  test("sendReminderForCart with voucherConfig creates personal REC-* voucher and logs reminder", async () => {
    db.Cart.findByPk.mockResolvedValue({
      id: 15,
      user: { id: 88, username: "bob", email: "bob@example.com", receiveEmail: true },
      cartItems: [{ product: { id: 2, name: "Mechanical Keyboard" } }],
    });
    db.Voucher.create.mockResolvedValue({ id: 500 });
    db.AbandonedCartLog.findOne.mockResolvedValue({ reminderStage: 1 });
    db.AbandonedCartLog.create.mockResolvedValue({ id: 901 });

    const res = await AbandonedCartRecoveryService.sendReminderForCart(15, null, {
      customMessage: "Ưu đãi đặc biệt dành riêng cho bạn!",
      voucherConfig: { type: "percentage", value: 10, minOrderValue: 500000, validDays: 3 },
    });

    expect(res.errCode).toBe(0);
    expect(res.data.reminderStage).toBe(2);
    expect(res.data.voucherCode).toMatch(/^REC-15-/);
    expect(db.Voucher.create).toHaveBeenCalledWith(
      expect.objectContaining({
        isPublic: false,
        maxUsage: 1,
        perUserUsage: 1,
        type: "percentage",
        value: 10,
        targetUserIds: [88],
      }),
    );
  });
});
