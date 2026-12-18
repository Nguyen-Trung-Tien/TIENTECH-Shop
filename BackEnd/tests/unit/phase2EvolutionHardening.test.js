const request = require("supertest");
const express = require("express");
const { aiQuotaGuard, memoryQuotaStore } = require("../../src/middleware/aiQuotaMiddleware");
const { chatVisualSearchSchema } = require("../../src/validators/schemas/engagement.schema");
const AIController = require("../../src/controllers/AIController");
const NotificationController = require("../../src/controllers/NotificationController");
const VNpayController = require("../../src/controllers/VNpay");
const { idempotencyGuard } = require("../../src/middleware/idempotencyMiddleware");

jest.mock("../../src/services/ai/ChatService", () => ({
  processUserMessage: jest.fn(async () => ({
    errCode: 0,
    data: { reply: "OK", recommendedProducts: [] },
  })),
}));

jest.mock("../../src/services/ai/PricePredictorService", () => ({
  getPricePrediction: jest.fn(async () => ({
    errCode: 2,
    code: "PRODUCT_NOT_FOUND",
    statusCode: 404,
    data: null,
  })),
}));

jest.mock("../../src/services/order/VnpayService", () => ({
  createPaymentUrl: jest.fn(async () => ({
    errCode: 1,
    code: "VALIDATION_ERROR",
    statusCode: 400,
    data: null,
  })),
  processReturn: jest.fn(async () => ({
    errCode: 2,
    code: "PAYMENT_SIGNATURE_INVALID",
    statusCode: 400,
  })),
  processIPN: jest.fn(async () => ({
    RspCode: "00",
    Message: "Confirm Success",
  })),
  extractOrderCodeFromTxnRef: jest.fn((v) => v),
}));

describe("Phase 2 Backend Consolidation & Security Hardening", () => {
  beforeEach(() => {
    memoryQuotaStore.clear();
  });

  test("aiQuotaGuard returns 429 AI_QUOTA_EXCEEDED when daily budget is exceeded", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/ai-test",
      (req, _res, next) => {
        req.user = { id: 99, role: "customer" };
        next();
      },
      aiQuotaGuard({ userLimit: 2, guestLimit: 1 }),
      (_req, res) => res.status(200).json({ success: true }),
    );

    const r1 = await request(app).post("/ai-test").send({});
    const r2 = await request(app).post("/ai-test").send({});
    const r3 = await request(app).post("/ai-test").send({});

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.success).toBe(false);
    expect(r3.body.error.code).toBe("AI_QUOTA_EXCEEDED");
  });

  test("chatVisualSearchSchema rejects images larger than 5MB and invalid MIME types", () => {
    const oversizedBase64 = "A".repeat(7_000_000);
    const tooLarge = chatVisualSearchSchema.safeParse({
      body: { image: `data:image/jpeg;base64,${oversizedBase64}` },
    });
    expect(tooLarge.success).toBe(false);

    const badMime = chatVisualSearchSchema.safeParse({
      body: { image: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" },
    });
    expect(badMime.success).toBe(false);

    const validSmall = chatVisualSearchSchema.safeParse({
      body: { image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB" },
    });
    expect(validSmall.success).toBe(true);
  });

  test("AIController returns standard Envelope on validation and service errors", async () => {
    const app = express();
    app.use(express.json());
    app.post("/ask", AIController.handleChat);
    app.post("/predict", AIController.handlePricePredict);

    const missingMsg = await request(app).post("/ask").send({ message: "   " });
    expect(missingMsg.status).toBe(400);
    expect(missingMsg.body.success).toBe(false);
    expect(missingMsg.body.error.code).toBe("VALIDATION_ERROR");

    const notFound = await request(app).post("/predict").send({ productId: 99999 });
    expect(notFound.status).toBe(404);
    expect(notFound.body.success).toBe(false);
    expect(notFound.body.error.code).toBe("PRODUCT_NOT_FOUND");
  });

  test("NotificationController returns standard Envelope on 403 and 400", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/broadcast",
      (req, _res, next) => {
        req.user = { id: 2, role: req.headers["x-role"] || "customer" };
        next();
      },
      NotificationController.handleSendBroadcastNotification,
    );

    const forbidden = await request(app)
      .post("/broadcast")
      .set("x-role", "customer")
      .send({ title: "Hi", message: "Test" });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.success).toBe(false);
    expect(forbidden.body.error.code).toBe("FORBIDDEN_ROLE");

    const badReq = await request(app)
      .post("/broadcast")
      .set("x-role", "admin")
      .send({ title: "" });
    expect(badReq.status).toBe(400);
    expect(badReq.body.success).toBe(false);
    expect(badReq.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("VNpay controller uses standard Envelope for client endpoints and keeps IPN format", async () => {
    const app = express();
    app.use(express.json());
    app.post("/vnpay", VNpayController.handleCreateVnpayPayment);
    app.get("/ipn", VNpayController.handleVnpayIPN);

    const clientErr = await request(app).post("/vnpay").send({});
    expect(clientErr.status).toBe(400);
    expect(clientErr.body.success).toBe(false);
    expect(clientErr.body.error.code).toBe("VALIDATION_ERROR");

    const ipnRes = await request(app).get("/ipn");
    expect(ipnRes.status).toBe(200);
    expect(ipnRes.body).toEqual({ RspCode: "00", Message: "Confirm Success" });
  });

  test("idempotencyGuard({ required: true }) rejects requests without X-Idempotency-Key", async () => {
    const app = express();
    app.use(express.json());
    app.post(
      "/checkout",
      idempotencyGuard({ required: true }),
      (_req, res) => res.status(201).json({ success: true }),
    );

    const res = await request(app).post("/checkout").send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("IDEMPOTENCY_KEY_REQUIRED");
  });
});
