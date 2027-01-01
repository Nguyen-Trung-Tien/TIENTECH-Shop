const { canTransitionOrderStatus } = require("../../src/services/order/use-cases/OrderStateMachine");
const { LOYALTY_TIERS, calculateRankFromPoints } = require("../../src/utils/loyaltyHelper");
const TwoFactorService = require("../../src/services/user/TwoFactorService");

describe("Production Audit Regression Suite (P0/P1 Fixes)", () => {
  describe("OrderStateMachine — cancel_requested revert parity", () => {
    it("allows reverting cancel_requested back to shipping and shipped", () => {
      expect(canTransitionOrderStatus("cancel_requested", "shipping")).toBe(true);
      expect(canTransitionOrderStatus("cancel_requested", "shipped")).toBe(true);
      expect(canTransitionOrderStatus("cancel_requested", "confirmed")).toBe(true);
      expect(canTransitionOrderStatus("cancel_requested", "processing")).toBe(true);
      expect(canTransitionOrderStatus("cancel_requested", "cancelled")).toBe(true);
    });

    it("blocks invalid transition from cancelled to paid/confirmed", () => {
      expect(canTransitionOrderStatus("cancelled", "confirmed")).toBe(false);
      expect(canTransitionOrderStatus("completed", "cancelled")).toBe(false);
    });
  });

  describe("Loyalty SSOT — tier names and thresholds", () => {
    it("keeps Bronze/Silver/Gold/Platinum consistent with calculateRankFromPoints", () => {
      const names = LOYALTY_TIERS.map((t) => t.name);
      expect(names).toEqual(["Bronze", "Silver", "Gold", "Platinum"]);
      expect(calculateRankFromPoints(0)).toBe("Bronze");
      expect(calculateRankFromPoints(1000)).toBe("Silver");
      expect(calculateRankFromPoints(5000)).toBe("Gold");
      expect(calculateRankFromPoints(10000)).toBe("Platinum");
    });
  });

  describe("TwoFactorService — temp JWT & staging fail-fast", () => {
    const origNodeEnv = process.env.NODE_ENV;
    const origSecret = process.env.JWT_ACCESS_SECRET;
    const origLegacySecret = process.env.JWT_SECRET;

    afterEach(() => {
      process.env.NODE_ENV = origNodeEnv;
      if (origSecret !== undefined) process.env.JWT_ACCESS_SECRET = origSecret;
      else delete process.env.JWT_ACCESS_SECRET;
      if (origLegacySecret !== undefined) process.env.JWT_SECRET = origLegacySecret;
      else delete process.env.JWT_SECRET;
    });

    it("generates and verifies temp login token with issuer/audience/HS256", () => {
      process.env.JWT_ACCESS_SECRET = "test_secret_at_least_32_characters_long_12345";
      const token = TwoFactorService.generateTempLoginToken({
        id: 42,
        email: "user@example.com",
        role: "customer",
      });
      const decoded = TwoFactorService.verifyTempLoginToken(token);
      expect(decoded).not.toBeNull();
      expect(decoded.id).toBe(42);
      expect(decoded.scope).toBe("2fa_pending");
    });

    it("throws when secret is missing in staging environment", () => {
      process.env.NODE_ENV = "staging";
      delete process.env.JWT_ACCESS_SECRET;
      delete process.env.JWT_SECRET;
      expect(() =>
        TwoFactorService.generateTempLoginToken({
          id: 1,
          email: "a@b.com",
          role: "customer",
        }),
      ).toThrow(/production\/staging/i);
    });
  });
});
