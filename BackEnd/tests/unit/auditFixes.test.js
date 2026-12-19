const crypto = require("crypto");
const express = require("express");
const request = require("supertest");

jest.mock("../../src/config/redis", () => {
  const actual = jest.requireActual("../../src/config/redis");
  return {
    ...actual,
    getCache: jest.fn().mockResolvedValue(null),
    setCache: jest.fn().mockResolvedValue(undefined),
    deleteCacheByPattern: jest.fn().mockResolvedValue(undefined),
    incrHashCounter: jest.fn().mockResolvedValue(true),
    flushHashCounters: jest.fn().mockResolvedValue({}),
  };
});

const db = require("../../src/models");
const redis = require("../../src/config/redis");
const SeoRouter = require("../../src/routes/SeoRouter");
const ShippingProviderService = require("../../src/services/shipping/ShippingProviderService");
const LoyaltyService = require("../../src/services/marketing/LoyaltyService");
const InvoiceService = require("../../src/services/order/InvoiceService");

describe("Audit Fixes & Performance Hardening", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("SeoRouter", () => {
    test("GET /sitemap.xml returns 200 XML with Cache-Control and does not crash", async () => {
      jest.spyOn(db.Product, "findAll").mockResolvedValue([
        { slug: "iphone-16-pro", updatedAt: new Date("2026-01-01T00:00:00Z") },
      ]);
      jest.spyOn(db.Category, "findAll").mockResolvedValue([
        { slug: "dien-thoai", updatedAt: new Date("2026-01-01T00:00:00Z") },
      ]);
      jest.spyOn(db.Brand, "findAll").mockResolvedValue([
        { slug: "apple", updatedAt: new Date("2026-01-01T00:00:00Z") },
      ]);
      if (db.Article) {
        jest.spyOn(db.Article, "findAll").mockResolvedValue([
          { slug: "danh-gia-macbook", updatedAt: new Date("2026-01-02T00:00:00Z") },
        ]);
      }

      const app = express();
      app.use("/", SeoRouter);

      const res = await request(app).get("/sitemap.xml");
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toContain("application/xml");
      expect(res.headers["cache-control"]).toContain("public");
      expect(res.text).toContain("/product-detail/iphone-16-pro");
      expect(res.text).toContain("/category/dien-thoai");
      expect(redis.setCache).toHaveBeenCalledWith(
        "seo:sitemap.xml",
        expect.stringContaining("<urlset"),
        3600,
      );
    });

    test("GET /sitemap.xml serves cached XML when available", async () => {
      redis.getCache.mockResolvedValueOnce("<urlset><url><loc>cached</loc></url></urlset>");
      const app = express();
      app.use("/", SeoRouter);

      const res = await request(app).get("/sitemap.xml");
      expect(res.status).toBe(200);
      expect(res.text).toContain("cached");
    });
  });

  describe("ShippingProviderService webhook security", () => {
    const originalEnv = process.env;

    beforeEach(() => {
      process.env = { ...originalEnv, GHN_WEBHOOK_SECRET: "test-ghn-secret" };
    });

    afterEach(() => {
      process.env = originalEnv;
    });

    test("rejects webhook with missing or invalid signature", async () => {
      const res = await ShippingProviderService.handleWebhook(
        "ghn",
        { OrderCode: "GHN-123", Status: "delivered" },
        {},
      );
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(401);
    });

    test("accepts webhook with valid HMAC-SHA256 signature and maps status", async () => {
      const payload = { OrderCode: "GHN-123", Status: "transporting" };
      const sig = crypto
        .createHmac("sha256", "test-ghn-secret")
        .update(JSON.stringify(payload))
        .digest("hex");

      const mockOrder = {
        id: 10,
        trackingCode: "GHN-123",
        shippingMeta: {},
        update: jest.fn().mockResolvedValue(true),
      };
      jest.spyOn(db.Order, "findOne").mockResolvedValue(mockOrder);

      const res = await ShippingProviderService.handleWebhook("ghn", payload, {
        "x-webhook-signature": sig,
      });
      expect(res.errCode).toBe(0);
      expect(res.data.shippingStatus).toBe("in_transit");
      expect(mockOrder.update).toHaveBeenCalledWith(
        expect.objectContaining({ shippingStatus: "in_transit" }),
      );
    });

    test("rejects unmapped/invalid shipping status even with valid signature", async () => {
      const payload = { OrderCode: "GHN-123", Status: "hacked_status" };
      const sig = crypto
        .createHmac("sha256", "test-ghn-secret")
        .update(JSON.stringify(payload))
        .digest("hex");

      jest.spyOn(db.Order, "findOne").mockResolvedValue({
        id: 10,
        trackingCode: "GHN-123",
        update: jest.fn(),
      });

      const res = await ShippingProviderService.handleWebhook("ghn", payload, {
        "x-webhook-signature": sig,
      });
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(400);
      expect(res.errMessage).toBe("INVALID_SHIPPING_STATUS");
    });

    test("fails closed with 503 in production when secret is missing", () => {
      process.env.NODE_ENV = "production";
      delete process.env.GHN_WEBHOOK_SECRET;
      delete process.env.SHIPPING_WEBHOOK_SECRET;
      const check = ShippingProviderService.verifyWebhookSignature("ghn", {}, {});
      expect(check.ok).toBe(false);
      expect(check.statusCode).toBe(503);
    });
  });

  describe("LoyaltyService hardening", () => {
    const makeTx = () => ({
      LOCK: { UPDATE: "UPDATE" },
      commit: jest.fn().mockResolvedValue(undefined),
      rollback: jest.fn().mockResolvedValue(undefined),
    });

    test("adjustUserPoints records accurate previousState when clamped to 0 and recalculates rank", async () => {
      const tx = makeTx();
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(tx);
      const mockUser = {
        id: 7,
        points: 100,
        rank: "Silver",
        update: jest.fn().mockImplementation(function (vals) {
          Object.assign(this, vals);
          return Promise.resolve(this);
        }),
      };
      jest.spyOn(db.User, "findByPk").mockResolvedValue(mockUser);
      jest.spyOn(db.LoyaltyTransaction, "create").mockResolvedValue({ id: 1 });
      const auditSpy = jest.spyOn(db.AuditLog, "create").mockResolvedValue({ id: 99 });

      const res = await LoyaltyService.adjustUserPoints(
        { userId: 7, points: -500, reason: "correction" },
        1,
      );
      expect(res.errCode).toBe(0);
      expect(res.data.balanceAfter).toBe(0);
      expect(mockUser.update).toHaveBeenCalledWith(
        expect.objectContaining({ points: 0, rank: expect.any(String) }),
        { transaction: tx },
      );
      expect(auditSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          previousState: { points: 100, rank: "Silver" },
          newState: expect.objectContaining({ points: 0 }),
        }),
        { transaction: tx },
      );
      expect(tx.commit).toHaveBeenCalled();
    });

    test("redeemReward rejects expired voucher", async () => {
      const tx = makeTx();
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(tx);
      jest.spyOn(db.User, "findByPk").mockResolvedValue({ id: 7, points: 5000 });
      jest.spyOn(db.LoyaltyReward, "findByPk").mockResolvedValue({
        id: 2,
        title: "Giảm 50k",
        pointsCost: 200,
        stock: 10,
        isActive: true,
        voucher: {
          isActive: true,
          endDate: new Date(Date.now() - 86400000),
        },
      });

      const res = await LoyaltyService.redeemReward(7, 2);
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(409);
      expect(res.errMessage).toBe("REWARD_VOUCHER_EXPIRED");
      expect(tx.rollback).toHaveBeenCalled();
    });

    test("redeemReward mints unique personal single-use voucher for user", async () => {
      const tx = makeTx();
      jest.spyOn(db.sequelize, "transaction").mockResolvedValue(tx);
      const mockUser = { id: 7, points: 1000, update: jest.fn().mockResolvedValue(true) };
      const mockReward = {
        id: 5,
        title: "Voucher 100k",
        pointsCost: 300,
        stock: 5,
        isActive: true,
        update: jest.fn().mockResolvedValue(true),
        voucher: {
          isActive: true,
          name: "Voucher 100k",
          type: "fixed",
          value: 100000,
          minOrderValue: 500000,
          maxDiscount: 100000,
          endDate: new Date(Date.now() + 86400000 * 30),
        },
      };
      jest.spyOn(db.User, "findByPk").mockResolvedValue(mockUser);
      jest.spyOn(db.LoyaltyReward, "findByPk").mockResolvedValue(mockReward);
      const voucherCreateSpy = jest.spyOn(db.Voucher, "create").mockResolvedValue({ id: 99 });
      jest.spyOn(db.LoyaltyTransaction, "create").mockResolvedValue({ id: 12 });

      const res = await LoyaltyService.redeemReward(7, 5);
      expect(res.errCode).toBe(0);
      expect(res.data.voucherCode).toMatch(/^LOY-5-7-[A-F0-9]{6}$/);
      expect(voucherCreateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          code: res.data.voucherCode,
          maxUsage: 1,
          perUserUsage: 1,
          isPublic: false,
          targetUserIds: [7],
        }),
        { transaction: tx },
      );
      expect(tx.commit).toHaveBeenCalled();
    });
  });

  describe("InvoiceService state transitions", () => {
    test("rejects issuing an invoice without invoiceUrl", async () => {
      jest.spyOn(db.OrderInvoice, "findByPk").mockResolvedValue({
        id: 1,
        status: "requested",
        invoiceUrl: null,
        update: jest.fn(),
      });

      const res = await InvoiceService.updateInvoiceStatus(1, { status: "issued" });
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(400);
      expect(res.errMessage).toBe("INVOICE_URL_REQUIRED");
    });

    test("rejects modifying an already issued invoice", async () => {
      jest.spyOn(db.OrderInvoice, "findByPk").mockResolvedValue({
        id: 1,
        status: "issued",
        invoiceUrl: "https://cdn.example.com/inv-1.pdf",
        update: jest.fn(),
      });

      const res = await InvoiceService.updateInvoiceStatus(1, { status: "rejected" });
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(409);
      expect(res.errMessage).toBe("INVALID_INVOICE_STATUS_TRANSITION");
    });

    test("requestInvoice rejects overwriting already issued invoice", async () => {
      jest.spyOn(db.Order, "findByPk").mockResolvedValue({ id: 10, userId: 7 });
      jest.spyOn(db.OrderInvoice, "findOne").mockResolvedValue({
        id: 1,
        status: "issued",
        update: jest.fn(),
      });

      const res = await InvoiceService.requestInvoice(7, {
        orderId: 10,
        companyName: "ACME",
        taxCode: "0123456789",
        companyAddress: "HCM",
        invoiceEmail: "inv@acme.vn",
      });
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(409);
      expect(res.errMessage).toBe("INVOICE_ALREADY_ISSUED");
    });
  });

  describe("Redis getOrSetCache singleflight", () => {
    test("deduplicates concurrent cache-miss fetches for the same key", async () => {
      const actualRedis = jest.requireActual("../../src/config/redis");
      let calls = 0;
      const fetcher = async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 25));
        return { ok: true, count: calls };
      };

      const [a, b, c] = await Promise.all([
        actualRedis.getOrSetCache("sf:test:key", 60, fetcher),
        actualRedis.getOrSetCache("sf:test:key", 60, fetcher),
        actualRedis.getOrSetCache("sf:test:key", 60, fetcher),
      ]);

      expect(calls).toBe(1);
      expect(a).toEqual({ ok: true, count: 1 });
      expect(b).toEqual({ ok: true, count: 1 });
      expect(c).toEqual({ ok: true, count: 1 });
    });
  });
});
