jest.mock("../../src/models", () => {
  const tx = {
    LOCK: { UPDATE: "UPDATE" },
    commit: jest.fn().mockResolvedValue(undefined),
    rollback: jest.fn().mockResolvedValue(undefined),
  };
  return {
    sequelize: {
      transaction: jest.fn().mockResolvedValue(tx),
      fn: jest.fn(),
      col: jest.fn(),
    },
    Voucher: {
      findAll: jest.fn(),
      create: jest.fn(),
    },
    LoyaltyReward: {
      create: jest.fn(),
      findByPk: jest.fn(),
      findAll: jest.fn(),
      count: jest.fn(),
    },
    LoyaltyTransaction: {
      findAndCountAll: jest.fn(),
      count: jest.fn(),
      sum: jest.fn(),
    },
    User: {},
    __tx: tx,
  };
});

jest.mock("../../src/services/notification/NotificationService", () => ({
  createNotification: jest.fn().mockResolvedValue({}),
}));

const db = require("../../src/models");
const LoyaltyService = require("../../src/services/marketing/LoyaltyService");

describe("Loyalty Remake — Service Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("createReward with voucherConfig creates hidden template voucher and reward in a single transaction", async () => {
    db.Voucher.create.mockResolvedValue({ id: 77, code: "TPL-LOY-ABCD1234", type: "fixed", value: 100000 });
    db.LoyaltyReward.create.mockResolvedValue({ id: 12, title: "Voucher 100k", voucherId: 77 });
    db.LoyaltyReward.findByPk.mockResolvedValue({
      id: 12,
      title: "Voucher 100k",
      voucherId: 77,
      voucher: { id: 77, code: "TPL-LOY-ABCD1234", type: "fixed", value: 100000 },
    });

    const res = await LoyaltyService.createReward({
      title: "Voucher 100k",
      description: "Giảm 100k cho đơn từ 500k",
      pointsCost: 500,
      stock: 20,
      voucherConfig: {
        type: "fixed",
        value: 100000,
        minOrderValue: 500000,
        validDays: 60,
      },
    });

    expect(res.errCode).toBe(0);
    expect(res.statusCode).toBe(201);
    expect(db.sequelize.transaction).toHaveBeenCalledTimes(1);
    expect(db.Voucher.create).toHaveBeenCalledWith(
      expect.objectContaining({
        isPublic: false,
        type: "fixed",
        value: 100000,
        minOrderValue: 500000,
      }),
      expect.objectContaining({ transaction: db.__tx }),
    );
    expect(db.LoyaltyReward.create).toHaveBeenCalledWith(
      expect.objectContaining({ voucherId: 77, pointsCost: 500, stock: 20 }),
      expect.objectContaining({ transaction: db.__tx }),
    );
    expect(db.__tx.commit).toHaveBeenCalledTimes(1);
    expect(res.data.voucher.id).toBe(77);
  });

  test("getMyRedeemedVouchers filters by userId and classifies available / used / expired accurately", async () => {
    const future = new Date(Date.now() + 10 * 86400000).toISOString();
    const past = new Date(Date.now() - 10 * 86400000).toISOString();

    db.Voucher.findAll.mockResolvedValue([
      {
        id: 1,
        code: "LOY-1-42-AAA111",
        name: "Available 50k",
        type: "fixed",
        value: 50000,
        minOrderValue: 200000,
        usedCount: 0,
        maxUsage: 1,
        isActive: true,
        endDate: future,
        targetUserIds: [42],
      },
      {
        id: 2,
        code: "LOY-2-42-BBB222",
        name: "Used 10%",
        type: "percentage",
        value: 10,
        minOrderValue: 0,
        usedCount: 1,
        maxUsage: 1,
        isActive: true,
        endDate: future,
        targetUserIds: [42],
      },
      {
        id: 3,
        code: "LOY-3-42-CCC333",
        name: "Expired 20k",
        type: "fixed",
        value: 20000,
        minOrderValue: 0,
        usedCount: 0,
        maxUsage: 1,
        isActive: true,
        endDate: past,
        targetUserIds: [42],
      },
      {
        id: 4,
        code: "LOY-4-99-DDD444",
        name: "Other user voucher",
        type: "fixed",
        value: 90000,
        usedCount: 0,
        maxUsage: 1,
        isActive: true,
        endDate: future,
        targetUserIds: [99],
      },
    ]);

    const res = await LoyaltyService.getMyRedeemedVouchers(42);
    expect(res.errCode).toBe(0);
    expect(res.data).toHaveLength(3);
    expect(res.data.map((v) => ({ id: v.id, status: v.status }))).toEqual([
      { id: 1, status: "available" },
      { id: 2, status: "used" },
      { id: 3, status: "expired" },
    ]);
  });

  test("getAdminOverview aggregates KPIs and getAdminTransactions supports type filtering", async () => {
    db.LoyaltyReward.count
      .mockResolvedValueOnce(6)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(2);
    db.LoyaltyTransaction.count.mockResolvedValueOnce(15);
    db.LoyaltyTransaction.sum
      .mockResolvedValueOnce(12500)
      .mockResolvedValueOnce(-3400);

    const overview = await LoyaltyService.getAdminOverview();
    expect(overview.errCode).toBe(0);
    expect(overview.data).toEqual({
      activeRewardsCount: 6,
      outOfStockRewardsCount: 1,
      lowStockRewardsCount: 2,
      totalRedemptions: 15,
      totalPointsEarned: 12500,
      totalPointsRedeemed: 3400,
    });

    db.LoyaltyTransaction.findAndCountAll.mockResolvedValue({
      rows: [{ id: 101, type: "redeem", points: -200, balanceAfter: 800 }],
      count: 1,
    });

    const ledger = await LoyaltyService.getAdminTransactions({
      page: 1,
      limit: 10,
      type: "redeem",
    });
    expect(ledger.errCode).toBe(0);
    expect(db.LoyaltyTransaction.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { type: "redeem" },
      }),
    );
    expect(ledger.data.items).toHaveLength(1);
    expect(ledger.data.pagination.total).toBe(1);
  });
});
