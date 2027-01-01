const crypto = require("crypto");
const db = require("../../src/models");
const NotificationService = require("../../src/services/notification/NotificationService");
const LoyaltyService = require("../../src/services/marketing/LoyaltyService");
const InvoiceService = require("../../src/services/order/InvoiceService");
const ShippingProviderService = require("../../src/services/shipping/ShippingProviderService");
const WarrantyService = require("../../src/services/order/WarrantyService");
const TradeInService = require("../../src/services/ai/TradeInService");
const ReviewReplyService = require("../../src/services/marketing/ReviewReplyService");

describe("New Real-Time Notifications Across 6 Modules", () => {
  let notifySpy;
  const fakeIo = { to: jest.fn(() => ({ emit: jest.fn() })) };

  beforeEach(() => {
    jest.clearAllMocks();
    notifySpy = jest
      .spyOn(NotificationService, "createNotification")
      .mockResolvedValue({ errCode: 0, data: { id: 1 } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("LoyaltyService.redeemReward notifies user with unique voucher code", async () => {
    const tx = {
      LOCK: { UPDATE: "UPDATE" },
      commit: jest.fn().mockResolvedValue(undefined),
      rollback: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(db.sequelize, "transaction").mockResolvedValue(tx);
    jest.spyOn(db.User, "findByPk").mockResolvedValue({
      id: 7,
      points: 1000,
      update: jest.fn().mockResolvedValue(true),
    });
    jest.spyOn(db.LoyaltyReward, "findByPk").mockResolvedValue({
      id: 3,
      title: "Voucher 50k",
      pointsCost: 200,
      stock: 5,
      isActive: true,
      update: jest.fn().mockResolvedValue(true),
      voucher: {
        isActive: true,
        name: "Voucher 50k",
        type: "fixed",
        value: 50000,
        endDate: new Date(Date.now() + 86400000 * 10),
      },
    });
    jest.spyOn(db.Voucher, "create").mockResolvedValue({ id: 11 });
    jest.spyOn(db.LoyaltyTransaction, "create").mockResolvedValue({ id: 22 });

    const res = await LoyaltyService.redeemReward(7, 3, fakeIo);
    expect(res.errCode).toBe(0);
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        type: "promotion",
        link: "/loyalty",
        message: expect.stringContaining(res.data.voucherCode),
      }),
      null,
      fakeIo,
    );
  });

  test("InvoiceService.requestInvoice notifies admin and updateInvoiceStatus notifies owner", async () => {
    jest.spyOn(db.Order, "findByPk").mockResolvedValue({
      id: 10,
      userId: 7,
      orderCode: "ORD-10",
    });
    jest.spyOn(db.OrderInvoice, "findOne").mockResolvedValue(null);
    jest.spyOn(db.OrderInvoice, "create").mockResolvedValue({ id: 55, orderId: 10 });

    await InvoiceService.requestInvoice(
      7,
      {
        orderId: 10,
        companyName: "ACME",
        taxCode: "0123456789",
        companyAddress: "HCM",
        invoiceEmail: "inv@acme.vn",
      },
      fakeIo,
    );
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, type: "order", link: "/admin/invoices" }),
      null,
      fakeIo,
    );

    notifySpy.mockClear();
    jest.spyOn(db.OrderInvoice, "findByPk").mockResolvedValue({
      id: 55,
      orderId: 10,
      status: "requested",
      invoiceUrl: null,
      update: jest.fn().mockResolvedValue(true),
    });

    await InvoiceService.updateInvoiceStatus(
      55,
      { status: "issued", invoiceUrl: "https://cdn.example.com/inv.pdf" },
      fakeIo,
    );
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, type: "order", link: "/orders-detail/10" }),
      null,
      fakeIo,
    );
  });

  test("ShippingProviderService notifies customer on shipment creation and delivered webhook", async () => {
    const order = {
      id: 42,
      userId: 7,
      orderCode: "ORD-42",
      shippingMeta: {},
      update: jest.fn().mockResolvedValue(true),
    };
    jest.spyOn(db.Order, "findByPk").mockResolvedValue(order);

    await ShippingProviderService.createShipment(42, { provider: "ghn" }, fakeIo);
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, type: "order", link: "/orders-detail/42" }),
      null,
      fakeIo,
    );

    notifySpy.mockClear();
    process.env.GHN_WEBHOOK_SECRET = "notify-secret";
    const payload = { OrderCode: "GHN-ORD-42", Status: "delivered" };
    const sig = crypto
      .createHmac("sha256", "notify-secret")
      .update(JSON.stringify(payload))
      .digest("hex");
    jest.spyOn(db.Order, "findOne").mockResolvedValue(order);

    await ShippingProviderService.handleWebhook("ghn", payload, { "x-webhook-signature": sig }, fakeIo);
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        type: "order",
        title: "Giao hàng thành công",
        link: "/orders-detail/42",
      }),
      null,
      fakeIo,
    );
  });

  test("WarrantyService notifies customer on activation and admin on customer claim", async () => {
    jest.spyOn(db.OrderItem, "findByPk").mockResolvedValue({
      id: 1,
      orderId: 9,
      productId: 2,
      returnStatus: null,
      order: { userId: 7, status: "delivered" },
    });
    jest.spyOn(db.WarrantyRecord, "findOne").mockResolvedValue(null);
    jest.spyOn(db.WarrantyRecord, "count").mockResolvedValue(0);
    jest.spyOn(db.WarrantyRecord, "create").mockResolvedValue({
      id: 88,
      orderId: 9,
      userId: 7,
      serialOrImei: "IMEI123456",
    });

    await WarrantyService.registerWarranty({ orderItemId: 1, serialOrImei: "imei123456" }, fakeIo);
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 7, type: "order", link: "/warranty-lookup" }),
      null,
      fakeIo,
    );

    notifySpy.mockClear();
    jest.spyOn(db.WarrantyRecord, "findByPk").mockResolvedValue({
      id: 88,
      userId: 7,
      serialOrImei: "IMEI123456",
      status: "active",
      claimHistory: [],
      update: jest.fn().mockResolvedValue(true),
    });

    await WarrantyService.requestCustomerClaim(88, { note: "Pin chai" }, 7, fakeIo);
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, type: "order", link: "/admin/warranties" }),
      null,
      fakeIo,
    );
  });

  test("TradeInService.updateRequestQuote notifies owner when userId exists", async () => {
    jest.spyOn(db.TradeInRequest, "findByPk").mockResolvedValue({
      id: 5,
      userId: 7,
      requestCode: "TI-ABC",
      deviceModel: "iPhone 14 Pro",
      status: "pending",
      finalOfferPrice: null,
      update: jest.fn().mockResolvedValue(true),
    });

    await TradeInService.updateRequestQuote(
      5,
      { status: "approved", finalOfferPrice: 12000000 },
      fakeIo,
    );
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        type: "system",
        link: "/trade-in",
        message: expect.stringContaining("TI-ABC"),
      }),
      null,
      fakeIo,
    );
  });

  test("ReviewReplyService.createReply notifies review author when different user replies", async () => {
    jest.spyOn(db.ReviewReply, "create").mockResolvedValue({ id: 33 });
    jest.spyOn(db.ReviewReply, "findByPk").mockResolvedValue({
      id: 33,
      user: { username: "AdminTien" },
    });
    jest.spyOn(db.Review, "findByPk").mockResolvedValue({
      id: 12,
      userId: 7,
      productId: 4,
      product: { slug: "iphone-16-pro", name: "iPhone 16 Pro" },
    });

    await ReviewReplyService.createReply(
      { reviewId: 12, userId: 1, comment: "Cảm ơn bạn!" },
      fakeIo,
    );
    expect(notifySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        type: "system",
        link: "/product-detail/iphone-16-pro",
      }),
      null,
      fakeIo,
    );
  });
});
