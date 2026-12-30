const express = require("express");
const request = require("supertest");
const {
  emailService,
  escapeHtml,
  sanitizeEmailAddress,
  sanitizeSubject,
} = require("../../src/services/common/EmailService");
const { createEmailTargetLimiter } = require("../../src/middleware/rateLimiter");

describe("Email Security & Anti-Spam Hardening", () => {
  beforeEach(() => {
    emailService._resetGuardsForTest();
    jest.restoreAllMocks();
  });

  describe("Header Injection & Input Sanitization", () => {
    it("rejects CRLF injection and multi-recipient email addresses", () => {
      expect(sanitizeEmailAddress("victim@example.com\r\nBcc: spam@evil.com")).toBeNull();
      expect(sanitizeEmailAddress("victim@example.com\nCc: spam@evil.com")).toBeNull();
      expect(sanitizeEmailAddress("a@example.com, b@example.com")).toBeNull();
      expect(sanitizeEmailAddress("a@example.com;b@example.com")).toBeNull();
      expect(sanitizeEmailAddress("not-an-email")).toBeNull();
      expect(sanitizeEmailAddress("  valid.user+tag@example.com  ")).toBe(
        "valid.user+tag@example.com",
      );
    });

    it("strips CRLF characters and caps subject length", () => {
      const sanitized = sanitizeSubject("Hello\r\nBcc: evil@attacker.com\nWorld");
      expect(sanitized).toBe("Hello Bcc: evil@attacker.com World");
      expect(sanitized).not.toMatch(/[\r\n]/);

      const longSubject = "A".repeat(250);
      expect(sanitizeSubject(longSubject).length).toBe(200);
    });

    it("escapes HTML special characters safely", () => {
      const payload = `<script>alert("xss")</script> & 'quote'`;
      expect(escapeHtml(payload)).toBe(
        "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;quote&#39;",
      );
    });
  });

  describe("Email Template HTML Escaping", () => {
    it("escapes user-controlled fields in forgot password and verification emails", async () => {
      const spy = jest.spyOn(emailService, "sendEmail").mockResolvedValue(true);
      const xssName = `<img src=x onerror=alert(1)>`;

      await emailService.sendForgotPasswordEmail(
        { email: "user@example.com", username: xssName },
        "123456",
      );
      expect(spy).toHaveBeenCalledTimes(1);
      const forgotHtml = spy.mock.calls[0][2];
      expect(forgotHtml).not.toContain("<img src=x");
      expect(forgotHtml).toContain("&lt;img src=x onerror=alert(1)&gt;");
      expect(spy.mock.calls[0][3]).toEqual(
        expect.objectContaining({ cooldownKey: "forgot-password:user@example.com" }),
      );

      await emailService.sendVerificationEmail(
        { email: "user@example.com", username: xssName },
        "654321",
      );
      const verifyHtml = spy.mock.calls[1][2];
      expect(verifyHtml).not.toContain("<img src=x");
      expect(verifyHtml).toContain("&lt;img src=x onerror=alert(1)&gt;");
      expect(spy.mock.calls[1][3]).toEqual(
        expect.objectContaining({ cooldownKey: "verify-email:user@example.com" }),
      );
    });

    it("escapes order and cancellation fields in customer and admin emails", async () => {
      const spy = jest.spyOn(emailService, "sendEmail").mockResolvedValue(true);
      const order = {
        id: 99,
        orderCode: "ORD-99",
        receiverName: `<a href="https://evil.test">Click</a>`,
        receiverPhone: "0901234567",
        shippingAddress: `<script>steal()</script>`,
        paymentMethod: "COD",
        totalPrice: 1000000,
        orderItems: [
          {
            productName: `<b>Fake</b> Phone`,
            variantName: `<i>Red</i>`,
            quantity: 1,
            price: 1000000,
          },
        ],
      };

      await emailService.sendOrderCreatedEmail(
        { email: "buyer@example.com", username: "<b>Buyer</b>", receiveEmail: true },
        order,
      );
      const createdHtml = spy.mock.calls[0][2];
      expect(createdHtml).not.toContain("<script>steal()</script>");
      expect(createdHtml).not.toContain(`<a href="https://evil.test">`);
      expect(createdHtml).toContain("&lt;script&gt;steal()&lt;/script&gt;");

      await emailService.sendAdminOrderCancelledEmail(
        "admin@example.com",
        order,
        { username: "<b>Buyer</b>" },
        `<img src=x onerror=alert(2)>`,
      );
      const adminCancelHtml = spy.mock.calls[1][2];
      expect(adminCancelHtml).not.toContain("<img src=x");
      expect(adminCancelHtml).toContain("&lt;img src=x onerror=alert(2)&gt;");
    });
  });

  describe("Anti-Spam Cooldown & Daily Quota Guards", () => {
    it("blocks duplicate emails during cooldown window", async () => {
      const first = await emailService.sendEmail(
        "victim@example.com",
        "Reset Password",
        "<p>Hi</p>",
        {
          enforceGuards: true,
          cooldownKey: "forgot-password:victim@example.com",
          cooldownSeconds: 60,
        },
      );
      const second = await emailService.sendEmail(
        "victim@example.com",
        "Reset Password",
        "<p>Hi</p>",
        {
          enforceGuards: true,
          cooldownKey: "forgot-password:victim@example.com",
          cooldownSeconds: 60,
        },
      );

      expect(first).toBe(true);
      expect(second).toBe(false);
    });

    it("blocks outbound emails once EMAIL_DAILY_LIMIT is reached", async () => {
      const prevLimit = process.env.EMAIL_DAILY_LIMIT;
      process.env.EMAIL_DAILY_LIMIT = "2";
      try {
        const r1 = await emailService.sendEmail("u1@example.com", "S1", "<p>1</p>", {
          enforceGuards: true,
        });
        const r2 = await emailService.sendEmail("u2@example.com", "S2", "<p>2</p>", {
          enforceGuards: true,
        });
        const r3 = await emailService.sendEmail("u3@example.com", "S3", "<p>3</p>", {
          enforceGuards: true,
        });
        expect(r1).toBe(true);
        expect(r2).toBe(true);
        expect(r3).toBe(false);
      } finally {
        if (prevLimit === undefined) delete process.env.EMAIL_DAILY_LIMIT;
        else process.env.EMAIL_DAILY_LIMIT = prevLimit;
      }
    });

    it("blocks malformed recipients before sending", async () => {
      const res = await emailService.sendEmail(
        "victim@example.com\r\nBcc: evil@example.com",
        "Subject",
        "<p>Test</p>",
      );
      expect(res).toBe(false);
    });
  });

  describe("Per-Target-Email Rate Limiter Middleware", () => {
    it("rate-limits repeated requests targeting the same email across different IPs", async () => {
      const app = express();
      app.set("trust proxy", true);
      app.use(express.json());
      const limiter = createEmailTargetLimiter({
        prefix: `rl:test-email-target:${Date.now()}:`,
        windowMs: 60_000,
        max: 2,
      });
      app.post("/forgot", limiter, (req, res) => res.status(200).json({ success: true }));

      const r1 = await request(app)
        .post("/forgot")
        .set("X-Forwarded-For", "1.1.1.1")
        .send({ email: "Target@Example.com" });
      const r2 = await request(app)
        .post("/forgot")
        .set("X-Forwarded-For", "2.2.2.2")
        .send({ email: "target@example.com" });
      const r3 = await request(app)
        .post("/forgot")
        .set("X-Forwarded-For", "3.3.3.3")
        .send({ email: " TARGET@EXAMPLE.COM " });

      expect(r1.status).toBe(200);
      expect(r2.status).toBe(200);
      expect(r3.status).toBe(429);
      expect(r3.body.error.code).toBe("RATE_LIMIT_EXCEEDED");
    });
  });
});
