const TradeInService = require("../src/services/ai/TradeInService");
const WarrantyService = require("../src/services/order/WarrantyService");
const LiveChatService = require("../src/services/chat/LiveChatService");
const db = require("../src/models");

describe("Unused model features integration", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("TradeInService.attachUpgradeDelta", () => {
    it("computes upgrade delta using finalOfferPrice when available", () => {
      const row = {
        estimatedMaxPrice: 10000000,
        finalOfferPrice: 12000000,
        targetProduct: { id: 1, name: "Phone Pro", slug: "phone-pro", basePrice: 30000000 },
      };
      const result = TradeInService.attachUpgradeDelta(row);
      expect(result.estimatedUpgradeDelta).toBe(18000000);
    });

    it("falls back to estimatedMaxPrice and clamps delta at 0", () => {
      const row = {
        estimatedMaxPrice: 25000000,
        finalOfferPrice: null,
        targetProduct: { id: 2, name: "Phone Lite", slug: "phone-lite", basePrice: 20000000 },
      };
      const result = TradeInService.attachUpgradeDelta(row);
      expect(result.estimatedUpgradeDelta).toBe(0);
    });

    it("returns null delta when no targetProduct is linked", () => {
      const result = TradeInService.attachUpgradeDelta({
        estimatedMaxPrice: 10000000,
        finalOfferPrice: null,
        targetProduct: null,
      });
      expect(result.estimatedUpgradeDelta).toBeNull();
    });
  });

  describe("WarrantyService.addWarrantyClaim void/replaced", () => {
    it("rejects void status without reason note", async () => {
      jest.spyOn(db.WarrantyRecord, "findOne").mockResolvedValue(null);
      jest.spyOn(db.WarrantyRecord, "findByPk").mockResolvedValue({
        id: 1,
        status: "active",
        claimHistory: [],
        update: jest.fn(),
      });
      const res = await WarrantyService.addWarrantyClaim(1, { status: "void", note: "   " }, 99);
      expect(res.errCode).toBe(1);
      expect(res.statusCode).toBe(400);
      expect(res.errMessage).toBe("WARRANTY_VOID_REASON_REQUIRED");
    });

    it("records replacementSerial when status transitions to replaced", async () => {
      const updateMock = jest.fn().mockResolvedValue(true);
      jest.spyOn(db.WarrantyRecord, "findOne").mockResolvedValue(null);
      jest.spyOn(db.WarrantyRecord, "findByPk").mockResolvedValue({
        id: 2,
        serialOrImei: "OLD-IMEI",
        status: "in_repair",
        userId: null,
        claimHistory: [],
        update: updateMock,
      });
      const res = await WarrantyService.addWarrantyClaim(
        2,
        { status: "replaced", note: "Đổi máy mới", replacementSerial: "new-imei-001" },
        99,
      );
      expect(res.errCode).toBe(0);
      expect(updateMock).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "replaced",
          claimHistory: [
            expect.objectContaining({
              action: "replaced",
              replacementSerial: "NEW-IMEI-001",
            }),
          ],
        }),
      );
    });

    it("queries expiresAt (not endDate) in expireOutdatedRecords", async () => {
      const findAllSpy = jest.spyOn(db.WarrantyRecord, "findAll").mockResolvedValue([]);
      const res = await WarrantyService.expireOutdatedRecords(null);
      expect(res.errCode).toBe(0);
      expect(findAllSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: "active",
            expiresAt: expect.any(Object),
          }),
        }),
      );
    });
  });

  describe("LiveChatService attachments", () => {
    it("rejects unauthorized request without userId or valid guest session", async () => {
      const res = await LiveChatService.uploadAttachment(null);
      expect(res.errCode).toBe(401);
      expect(res.errMessage).toBe("UNAUTHORIZED");
    });

    it("rejects missing file on uploadAttachment", async () => {
      const res = await LiveChatService.uploadAttachment(null, { userId: 1 });
      expect(res.errCode).toBe(1);
      expect(res.errMessage).toBe("ATTACHMENT_REQUIRED");
    });

    it("rejects disallowed MIME type on uploadAttachment", async () => {
      const res = await LiveChatService.uploadAttachment(
        {
          mimetype: "application/x-msdownload",
          buffer: Buffer.from("MZ"),
        },
        { userId: 1 },
      );
      expect(res.errCode).toBe(1);
      expect(res.errMessage).toBe("INVALID_FILE_TYPE");
    });

    it("rejects sendMessage when both content and attachments are empty", async () => {
      const res = await LiveChatService.sendMessage({
        sessionId: "00000000-0000-4000-8000-000000000001",
        senderRole: "user",
        content: "   ",
        attachments: [],
      });
      expect(res.errCode).toBe(1);
      expect(res.errMessage).toBe("MESSAGE_CONTENT_OR_ATTACHMENT_REQUIRED");
    });
  });
});
