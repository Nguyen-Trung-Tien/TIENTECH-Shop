jest.mock("../../src/models", () => ({
  Product: {},
  Order: { findOne: jest.fn() },
  OrderItem: {},
}));

jest.mock("../../src/services/ai/HybridSearchService", () => ({
  search: jest.fn(async () => ({ errCode: 0, data: [] })),
}));

jest.mock("../../src/services/system/SystemSettingService", () => ({
  getSetting: jest.fn(async (_k, defVal) => defVal),
}));

jest.mock("../../src/config/gemini", () => ({
  generateContentWithFallback: jest.fn(async () => ({
    response: {
      text: () => JSON.stringify({ reply: "Xin chào từ ChatService", recommendedProductIds: [] }),
    },
  })),
}));

jest.mock("../../src/services/order/OrderService", () => ({
  getOrderByCode: jest.fn(),
  updatePaymentStatus: jest.fn(),
}));

const ChatService = require("../../src/services/ai/ChatService");
const VnpayService = require("../../src/services/order/VnpayService");
const { canTransitionOrderStatus } = require("../../src/services/order/use-cases/OrderStateMachine");

describe("Phase 2 Service Extraction Tests", () => {
  test("ChatService processes message cleanly without controller DB dependency", async () => {
    const res = await ChatService.processUserMessage({
      message: "Tư vấn laptop",
      effectiveUserId: null,
      history: [],
    });
    expect(res.errCode).toBe(0);
    expect(res.data.reply).toContain("ChatService");
  });

  test("VnpayService extracts orderCode from txnRef with underscores", () => {
    expect(VnpayService.extractOrderCodeFromTxnRef("ORD_2026_09_1732000000000")).toBe("ORD_2026_09");
    expect(VnpayService.extractOrderCodeFromTxnRef("")).toBe("");
  });

  test("OrderStateMachine validates allowed and disallowed transitions", () => {
    expect(canTransitionOrderStatus("pending", "confirmed")).toBe(true);
    expect(canTransitionOrderStatus("shipping", "delivered")).toBe(true);
    expect(canTransitionOrderStatus("cancelled", "completed")).toBe(false);
  });
});
