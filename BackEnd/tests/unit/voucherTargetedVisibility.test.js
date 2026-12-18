jest.mock("../../src/models", () => ({
  Voucher: {
    findOne: jest.fn(),
    findAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
  },
  VoucherUsage: {
    count: jest.fn().mockResolvedValue(0),
  },
  User: {
    findAll: jest.fn().mockResolvedValue([]),
  },
}));

const db = require("../../src/models");
const VoucherService = require("../../src/services/marketing/VoucherService");

describe("VoucherService targeted & visibility rules", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("getActiveVouchers hides private vouchers and restricts targeted vouchers to designated users", async () => {
    const future = new Date(Date.now() + 86400000);
    const past = new Date(Date.now() - 86400000);

    db.Voucher.findAll.mockResolvedValue([
      { id: 1, code: "PUB10", isActive: true, isPublic: true, targetUserIds: null, startDate: past, endDate: future },
      { id: 2, code: "HIDDEN_NO_USER", isActive: true, isPublic: false, targetUserIds: null, startDate: past, endDate: future },
      { id: 3, code: "VIP_USER_5", isActive: true, isPublic: false, targetUserIds: [5], startDate: past, endDate: future },
    ]);

    const guestRes = await VoucherService.getActiveVouchers(null);
    expect(guestRes.data.map((v) => v.code)).toEqual(["PUB10"]);

    const otherUserRes = await VoucherService.getActiveVouchers(99);
    expect(otherUserRes.data.map((v) => v.code)).toEqual(["PUB10"]);

    const vipUserRes = await VoucherService.getActiveVouchers(5);
    expect(vipUserRes.data.map((v) => v.code)).toEqual(["PUB10", "VIP_USER_5"]);
  });

  test("validateVoucher rejects non-designated user with VOUCHER_NOT_FOR_USER and allows designated user", async () => {
    db.Voucher.findOne.mockResolvedValue({
      id: 3,
      code: "VIP_USER_5",
      type: "fixed",
      value: 50000,
      minOrderValue: 0,
      maxUsage: 10,
      usedCount: 0,
      perUserUsage: 1,
      isActive: true,
      isPublic: false,
      targetUserIds: [5],
    });

    const denied = await VoucherService.validateVoucher("VIP_USER_5", 200000, 99);
    expect(denied.code).toBe("VOUCHER_NOT_FOR_USER");
    expect(denied.statusCode).toBe(403);

    const allowed = await VoucherService.validateVoucher("VIP_USER_5", 200000, 5);
    expect(allowed.errCode).toBe(0);
    expect(allowed.data.discountAmount).toBe(50000);
  });
});
