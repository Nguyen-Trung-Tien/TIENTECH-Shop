const request = require("supertest");
const app = require("../../src/app");
const db = require("../../src/models");

describe("API Integration Tests - Health & Infrastructure", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("GET /health should return HTTP 200 with unified envelope when DB is connected", async () => {
    jest.spyOn(db.sequelize, "authenticate").mockResolvedValue();
    const response = await request(app).get("/health");
    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      status: "ok",
      database: "connected",
    });
    expect(response.body.meta).toHaveProperty("requestId");
    expect(response.headers["x-request-id"]).toBeTruthy();
  });

  test("GET /health should return HTTP 503 SERVICE_UNAVAILABLE when DB is down", async () => {
    jest
      .spyOn(db.sequelize, "authenticate")
      .mockRejectedValue(new Error("Connection refused"));
    const response = await request(app).get("/health");
    expect(response.statusCode).toBe(503);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("SERVICE_UNAVAILABLE");
    expect(response.body.meta).toHaveProperty("requestId");
  });

  test("GET /healthz should return HTTP 200 and status ok", async () => {
    const response = await request(app).get("/healthz");
    expect(response.statusCode).toBe(200);
    expect(response.body).toHaveProperty("status", "ok");
    expect(response.body).toHaveProperty("uptime");
    expect(response.body).toHaveProperty("timestamp");
  });

  test("Security Headers should be set correctly", async () => {
    const response = await request(app).get("/healthz");
    expect(response.headers["x-frame-options"]).toBe("DENY");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-xss-protection"]).toBe("0");
  });
});
