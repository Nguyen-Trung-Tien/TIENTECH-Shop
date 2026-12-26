const db = require("../../src/models");
const LiveChatService = require("../../src/services/chat/LiveChatService");
const CartItemService = require("../../src/services/order/CartItemService");
const OrderStatusUseCase = require("../../src/services/order/use-cases/OrderStatusUseCase");
const ShippingProviderService = require("../../src/services/shipping/ShippingProviderService");
const SystemSettingService = require("../../src/services/system/SystemSettingService");
const { buildOpenApiSpec } = require("../../src/config/openapi");

describe("Full-Stack Audit Remediation Regression Suite", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("Order model declares all 7 shipping/installment columns & OrderInvoice association", () => {
    const expectedCols = [
      "shippingProvider",
      "shippingFee",
      "trackingCode",
      "estimatedDeliveryAt",
      "shippingStatus",
      "shippingMeta",
      "installmentPlan",
    ];
    for (const col of expectedCols) {
      expect(db.Order.rawAttributes[col]).toBeDefined();
    }
    expect(db.Order.associations.invoice).toBeDefined();
  });

  test("Product model declares Flash Sale quota & per-user limit columns", () => {
    expect(db.Product.rawAttributes.flashSaleStock).toBeDefined();
    expect(db.Product.rawAttributes.flashSaleSold).toBeDefined();
    expect(db.Product.rawAttributes.flashSaleMaxPerUser).toBeDefined();
  });

  test("LiveChatService.uploadAttachment rejects anonymous caller without userId or valid session/guestToken", async () => {
    const res = await LiveChatService.uploadAttachment(
      { buffer: Buffer.from("fake"), mimetype: "image/png", originalname: "test.png" },
      {},
    );
    expect(res.statusCode).toBe(401);
    expect(res.errMessage).toBe("UNAUTHORIZED");
  });

  test("LiveChatService.uploadAttachment rejects invalid guestToken for session", async () => {
    jest.spyOn(db.ChatSession, "findByPk").mockResolvedValue({
      id: "sess-1",
      status: "waiting_agent",
      guestToken: "valid-secret-token",
    });

    const res = await LiveChatService.uploadAttachment(
      { buffer: Buffer.from("fake"), mimetype: "image/png", originalname: "test.png" },
      { sessionId: "sess-1", guestToken: "wrong-token" },
    );
    expect(res.statusCode).toBe(401);
    expect(res.errMessage).toBe("UNAUTHORIZED");
  });

  test("CartItemService throws structured AppError 409 on stock overflow & 404 on missing delete", async () => {
    jest.spyOn(db.CartItem, "findOne").mockResolvedValue(null);
    await expect(CartItemService.deleteCartItem(999, 1)).rejects.toMatchObject({
      code: "RESOURCE_NOT_FOUND",
      statusCode: 404,
    });

    jest.spyOn(db.Cart, "findOrCreate").mockResolvedValue([{ id: 1 }]);
    jest.spyOn(db.Product, "findByPk").mockResolvedValue({
      id: 10,
      name: "Laptop",
      isActive: true,
      hasVariants: false,
      totalStock: 2,
    });
    jest.spyOn(db.CartItem, "findOne").mockResolvedValue(null);

    await expect(
      CartItemService.createCartItem({ productId: 10, quantity: 5 }, 1),
    ).rejects.toMatchObject({
      code: "INVENTORY_OUT_OF_STOCK",
      statusCode: 409,
    });
  });

  test("Non-admin staff with ORDERS_UPDATE (warehouse/sales/manager) are not misclassified as customer in OrderStatusUseCase", async () => {
    const mockTx = {
      commit: jest.fn().mockResolvedValue(true),
      rollback: jest.fn().mockResolvedValue(true),
      LOCK: { UPDATE: "UPDATE" },
    };
    jest.spyOn(db.sequelize, "transaction").mockResolvedValue(mockTx);

    const mockOrder = {
      id: 42,
      userId: 999,
      status: "pending",
      orderItems: [],
      save: jest.fn().mockResolvedValue(true),
      update: jest.fn().mockResolvedValue(true),
    };
    jest.spyOn(db.Order, "findByPk").mockResolvedValue(mockOrder);

    const res = await OrderStatusUseCase.updateOrderStatus(
      42,
      "confirmed",
      { id: 7, role: "warehouse" },
    );

    expect(res.errCode).not.toBe(403);
    expect(res.status).not.toBe(403);
  });

  test("ShippingProviderService.calculateFeeAsync reads configurable FREESHIP_MIN_ORDER", async () => {
    jest.spyOn(SystemSettingService, "getSetting").mockResolvedValue(1000000);
    const paid = await ShippingProviderService.calculateFeeAsync({
      province: "Ho Chi Minh",
      orderTotal: 500000,
    });
    const free = await ShippingProviderService.calculateFeeAsync({
      province: "Ho Chi Minh",
      orderTotal: 1500000,
    });

    expect(paid.data.isFreeShip).toBe(false);
    expect(paid.data.fee).toBeGreaterThan(0);
    expect(free.data.isFreeShip).toBe(true);
    expect(free.data.fee).toBe(0);
  });

  test("OpenAPI 3.1 spec exposes Envelope schemas and core paths", () => {
    const spec = buildOpenApiSpec();
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.components.schemas.SuccessEnvelope).toBeDefined();
    expect(spec.components.schemas.ErrorEnvelope).toBeDefined();
    expect(spec.paths["/order/create-new-order"]).toBeDefined();
  });

  test("AuthService.login blocks account with pending verificationToken (unverified OTP) even if isActive is true", async () => {
    const AuthService = require("../../src/services/user/AuthService");
    jest.spyOn(db.User, "findOne").mockResolvedValue({
      id: 77,
      email: "pending@tientech.local",
      password: "$2a$12$fakehashedpassword",
      isActive: true,
      verificationToken: "hashed_otp_token",
    });

    const res = await AuthService.login("pending@tientech.local", "TienTech@123");
    expect(res.statusCode).toBe(403);
    expect(res.errorCode).toBe("ACCOUNT_NOT_ACTIVATED");
  });

  test("UserMutationService.createNewUser creates inactive account with requireOtp=true inside data when REQUIRE_OTP_VERIFICATION is enabled", async () => {
    const UserMutationService = require("../../src/services/user/UserMutationService");
    jest.spyOn(db.User, "findOne").mockResolvedValue(null);
    jest.spyOn(SystemSettingService, "getSetting").mockResolvedValue(true);
    const createSpy = jest.spyOn(db.User, "create").mockImplementation(async (payload) => ({
      ...payload,
      id: 101,
      toJSON: () => ({ id: 101, ...payload }),
    }));

    const res = await UserMutationService.createNewUser({
      username: "otp_tester",
      email: "otp_tester@tientech.local",
      password: "Password@123",
      creatorRole: "customer",
    });

    expect(res.errCode).toBe(0);
    expect(res.requireOtp).toBe(true);
    expect(res.data.requireOtp).toBe(true);
    expect(res.data.isActive).toBe(false);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        isActive: false,
        verificationToken: expect.any(String),
      }),
    );
  });
});
