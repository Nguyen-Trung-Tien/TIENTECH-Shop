const crypto = require("crypto");

jest.mock("../../src/config/redis", () => {
  const store = new Map();
  return {
    getCache: jest.fn(async (key) => store.get(key) ?? null),
    setCache: jest.fn(async (key, val) => {
      store.set(key, val);
    }),
    deleteCache: jest.fn(async (key) => {
      store.delete(key);
    }),
    isRedisConnected: jest.fn(() => true),
  };
});

jest.mock("../../src/models", () => ({
  User: {
    findByPk: jest.fn(),
    increment: jest.fn(),
    update: jest.fn(),
  },
  UserSession: {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  },
}));

const db = require("../../src/models");
const TwoFactorService = require("../../src/services/user/TwoFactorService");
const SessionService = require("../../src/services/user/SessionService");

describe("TwoFactorService & SessionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("generates and verifies RFC 6238 TOTP tokens accurately", () => {
    const secret = TwoFactorService.base32Encode(crypto.randomBytes(20));
    const now = Date.now();
    const step = Math.floor(now / 1000 / 30);
    const validToken = TwoFactorService.generateTotpAt(secret, step);

    expect(validToken).toMatch(/^\d{6}$/);
    expect(TwoFactorService.verifyTotpToken(secret, validToken, now)).toBe(true);
    expect(TwoFactorService.verifyTotpToken(secret, "000000", now + 180_000)).toBe(false);
  });

  test("issues and verifies short-lived 2FA temp login token", () => {
    const token = TwoFactorService.generateTempLoginToken({
      id: 42,
      email: "admin@tientech.com",
      role: "admin",
    });
    const decoded = TwoFactorService.verifyTempLoginToken(token);
    expect(decoded).toBeTruthy();
    expect(decoded.id).toBe(42);
    expect(decoded.scope).toBe("2fa_pending");
    expect(TwoFactorService.verifyTempLoginToken("invalid.token.here")).toBeNull();
  });

  test("lists active sessions and marks current session", async () => {
    const currentToken = "refresh_token_current";
    const cryptoHash = crypto.createHash("sha256").update(currentToken).digest("hex");

    db.UserSession.findAll.mockResolvedValue([
      {
        id: "11111111-1111-4111-8111-111111111111",
        deviceName: "Chrome trên Windows",
        ipAddress: "127.0.0.1",
        lastActiveAt: new Date(),
        expiresAt: new Date(Date.now() + 86400_000),
        createdAt: new Date(),
        refreshTokenHash: cryptoHash,
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        deviceName: "Safari trên iOS",
        ipAddress: "10.0.0.2",
        lastActiveAt: new Date(),
        expiresAt: new Date(Date.now() + 86400_000),
        createdAt: new Date(),
        refreshTokenHash: "other_hash",
      },
    ]);

    const res = await SessionService.listUserSessions(1, currentToken);
    expect(res.errCode).toBe(0);
    expect(res.data).toHaveLength(2);
    expect(res.data[0].isCurrent).toBe(true);
    expect(res.data[1].isCurrent).toBe(false);
    expect(res.data[0].refreshTokenHash).toBeUndefined();
  });

  test("revokes other sessions excluding current refresh token", async () => {
    db.UserSession.update.mockResolvedValue([2]);
    const res = await SessionService.revokeOtherSessions(1, "my_refresh_token");
    expect(res.errCode).toBe(0);
    expect(res.data.revokedCount).toBe(2);
    expect(db.UserSession.update).toHaveBeenCalledTimes(1);
  });

  test("fails fast in production if TWO_FACTOR_ENCRYPTION_KEY and JWT secrets are missing", () => {
    const prevEnv = process.env.NODE_ENV;
    const prev2fa = process.env.TWO_FACTOR_ENCRYPTION_KEY;
    const prevAccess = process.env.JWT_ACCESS_SECRET;
    const prevJwt = process.env.JWT_SECRET;
    try {
      process.env.NODE_ENV = "production";
      delete process.env.TWO_FACTOR_ENCRYPTION_KEY;
      delete process.env.JWT_ACCESS_SECRET;
      delete process.env.JWT_SECRET;
      expect(() => TwoFactorService.generateTempLoginToken({ id: 1, role: "admin" })).toThrow(
        /FATAL CONFIG ERROR/i
      );
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prev2fa !== undefined) process.env.TWO_FACTOR_ENCRYPTION_KEY = prev2fa;
      if (prevAccess !== undefined) process.env.JWT_ACCESS_SECRET = prevAccess;
      if (prevJwt !== undefined) process.env.JWT_SECRET = prevJwt;
    }
  });
});
