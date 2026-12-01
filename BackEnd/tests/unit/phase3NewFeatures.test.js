jest.mock("../../src/config/gemini", () => ({
  generateContentWithFallback: jest.fn(async () => {
    throw new Error("Simulated AI offline");
  }),
}));

jest.mock("../../src/services/notification/NotificationService", () => ({
  createNotification: jest.fn(async () => ({ errCode: 0 })),
}));

jest.mock("../../src/services/common/EmailService", () => ({
  sendEmailAsync: jest.fn(async () => true),
}));

jest.mock("../../src/models", () => ({
  Product: { findByPk: jest.fn() },
  ProductAlert: {
    findOne: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn(),
    destroy: jest.fn(),
  },
  WarrantyRecord: {
    findOne: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
  OrderItem: { findByPk: jest.fn() },
  TradeInRequest: { create: jest.fn(), findAll: jest.fn(), findByPk: jest.fn() },
  ChatSession: { create: jest.fn(), findByPk: jest.fn(), findAll: jest.fn(), destroy: jest.fn() },
  ChatMessage: { bulkCreate: jest.fn(), create: jest.fn(), findAll: jest.fn(), destroy: jest.fn() },
  sequelize: {
    transaction: jest.fn(async () => ({
      LOCK: { UPDATE: "UPDATE" },
      commit: jest.fn(),
      rollback: jest.fn(),
    })),
  },
}));

const db = require("../../src/models");
const ProductAlertService = require("../../src/services/marketing/ProductAlertService");
const WarrantyService = require("../../src/services/order/WarrantyService");
const TradeInService = require("../../src/services/ai/TradeInService");
const LiveChatService = require("../../src/services/chat/LiveChatService");

describe("Phase 3 New Features (Alerts, Warranty, Trade-In, LiveChat)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("ProductAlertService subscribes to price_drop alert", async () => {
    db.Product.findByPk.mockResolvedValue({ id: 10, name: "iPhone 16 Pro", basePrice: 28000000 });
    db.ProductAlert.findOne.mockResolvedValue(null);
    db.ProductAlert.create.mockResolvedValue({ id: 1, productId: 10, alertType: "price_drop" });

    const res = await ProductAlertService.subscribe(5, {
      productId: 10,
      alertType: "price_drop",
      targetPrice: 26000000,
    });
    expect(res.errCode).toBe(0);
    expect(db.ProductAlert.create).toHaveBeenCalledTimes(1);
  });

  test("WarrantyService masks phone PII on public serial lookup", async () => {
    const future = new Date(Date.now() + 100 * 24 * 3600 * 1000);
    db.WarrantyRecord.findOne.mockResolvedValue({
      id: 1,
      serialOrImei: "IMEI123456789",
      warrantyMonths: 12,
      activatedAt: new Date(),
      expiresAt: future,
      status: "active",
      claimHistory: [],
      product: { id: 10, name: "MacBook Pro" },
      order: { orderCode: "ORD-001", receiverPhone: "0912345678" },
    });

    const res = await WarrantyService.lookupBySerial("imei123456789");
    expect(res.errCode).toBe(0);
    expect(res.data.maskedPhone).toBe("******5678");
    expect(res.data.daysRemaining).toBeGreaterThanOrEqual(99);
  });

  test("TradeInService falls back cleanly to heuristic pricing when AI is offline", async () => {
    const estimate = await TradeInService.estimateWithAI({
      deviceCategory: "smartphone",
      deviceModel: "iPhone 15 Pro",
      conditionGrade: "like_new",
    });
    expect(estimate.source).toBe("heuristic");
    expect(estimate.estimatedMaxPrice).toBeGreaterThan(estimate.estimatedMinPrice);
  });

  test("LiveChatService creates handoff session inside DB transaction and emits admin notification", async () => {
    const mockEmit = jest.fn();
    const mockIo = { to: jest.fn(() => ({ emit: mockEmit })) };
    db.ChatSession.create.mockResolvedValue({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      customerName: "Minh",
      aiContextSummary: "Hỏi mua laptop",
      createdAt: new Date(),
    });
    db.ChatMessage.bulkCreate.mockResolvedValue([]);

    const res = await LiveChatService.createHandoffSession(
      { userId: 1, customerName: "Minh", aiContextSummary: "Hỏi mua laptop", initialHistory: [] },
      mockIo
    );
    expect(res.errCode).toBe(0);
    expect(mockIo.to).toHaveBeenCalledWith("admin_room");
    expect(mockEmit).toHaveBeenCalledWith("chat:new_handoff", expect.any(Object));
  });

  test("LiveChatService deletes single session and bulk deletes sessions in transaction", async () => {
    const mockEmit = jest.fn();
    const mockIo = { to: jest.fn(() => ({ emit: mockEmit })) };
    const mockDestroyInstance = jest.fn(async () => {});
    db.ChatSession.findByPk.mockResolvedValue({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      destroy: mockDestroyInstance,
    });
    db.ChatMessage.destroy.mockResolvedValue(3);

    const delRes = await LiveChatService.deleteSession(
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      mockIo
    );
    expect(delRes.errCode).toBe(0);
    expect(db.ChatMessage.destroy).toHaveBeenCalled();
    expect(mockDestroyInstance).toHaveBeenCalled();
    expect(mockEmit).toHaveBeenCalledWith("chat:session_deleted", {
      sessionId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    });

    db.ChatSession.destroy.mockResolvedValue(2);
    const bulkRes = await LiveChatService.bulkDeleteSessions(
      ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"],
      mockIo
    );
    expect(bulkRes.errCode).toBe(0);
    expect(bulkRes.data.deletedCount).toBe(2);
  });
});
