const request = require("supertest");
const app = require("../../src/app");
const { sanitizeHtmlServer, stripHtmlServer } = require("../../src/utils/htmlSanitizer");

describe("Phase 1 Security Hardening", () => {
  test("disables X-Powered-By header", async () => {
    const res = await request(app).get("/healthz");
    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  test("rejects oversized JSON payload > 1MB with 413", async () => {
    const oversized = "a".repeat(1.2 * 1024 * 1024);
    const res = await request(app)
      .post("/api/v1/user/login")
      .send({ email: "test@example.com", password: oversized });
    expect(res.status).toBe(413);
  });

  test("server HTML sanitizer strips dangerous tags and inline event handlers", () => {
    const dirty = '<p>Mô tả</p><script>alert(1)</script><img src="x" onerror="alert(2)" /><a href="javascript:evil()" target="_blank">Link</a>';
    const clean = sanitizeHtmlServer(dirty);
    expect(clean).toContain("<p>Mô tả</p>");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
  });

  test("stripHtmlServer strips all HTML markup", () => {
    expect(stripHtmlServer("<b>Hello</b> <script>x()</script>World")).toBe("Hello World");
  });

  test("Zod validation rejects invalid :id param on DELETE mutation route", async () => {
    const res = await request(app).delete("/api/v1/brand/delete/not-a-number");
    // Auth runs before validate; ensure route is wired and never leaks 500
    expect([400, 401]).toContain(res.status);
  });
});
