jest.mock("../../src/models", () => ({
  OrderItem: {
    findByPk: jest.fn(),
  },
}));

jest.mock("../../src/services/notification/NotificationService", () => ({
  createNotification: jest.fn().mockResolvedValue(true),
}));

const db = require("../../src/models");
const OrderItemService = require("../../src/services/order/OrderItemService");

describe("OrderItemService.requestReturn 7-day window", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("rejects return request when deliveredAt is older than 7 days", async () => {
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    db.OrderItem.findByPk.mockResolvedValue({
      id: 1,
      returnStatus: "none",
      order: {
        id: 10,
        userId: 5,
        status: "delivered",
        deliveredAt: eightDaysAgo,
      },
      save: jest.fn(),
    });

    const res = await OrderItemService.requestReturn(1, "Lỗi sản phẩm", { id: 5, role: "customer" });
    expect(res.statusCode).toBe(400);
    expect(res.errorCode).toBe("ORDER_RETURN_WINDOW_EXPIRED");
  });

  test("allows return request when deliveredAt is within 7 days", async () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const saveMock = jest.fn().mockResolvedValue(true);
    db.OrderItem.findByPk.mockResolvedValue({
      id: 2,
      productId: 9,
      productName: "Laptop Test",
      returnStatus: "none",
      order: {
        id: 11,
        orderCode: "DH11",
        userId: 5,
        status: "completed",
        deliveredAt: twoDaysAgo,
      },
      save: saveMock,
    });

    const res = await OrderItemService.requestReturn(2, "Không đúng mô tả", { id: 5, role: "customer" });
    expect(res.errCode).toBe(0);
    expect(saveMock).toHaveBeenCalled();
  });
});
