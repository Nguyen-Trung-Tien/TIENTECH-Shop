jest.mock("../../src/models", () => {
  const tx = {
    LOCK: { UPDATE: "UPDATE" },
    commit: jest.fn().mockResolvedValue(undefined),
    rollback: jest.fn().mockResolvedValue(undefined),
  };
  return {
    sequelize: {
      transaction: jest.fn().mockResolvedValue(tx),
    },
    Product: {
      count: jest.fn(),
      findAll: jest.fn(),
      findAndCountAll: jest.fn(),
      findByPk: jest.fn(),
    },
    ProductVariant: {
      count: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    },
    InventoryLog: {
      create: jest.fn(),
      findAndCountAll: jest.fn(),
    },
    Order: {},
    __tx: tx,
  };
});

const db = require("../../src/models");
const InventoryLogService = require("../../src/services/common/InventoryLogService");

describe("Inventory Remake — Service Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("getInventoryOverview aggregates KPI counts and estimated VND inventory value", async () => {
    db.Product.count
      .mockResolvedValueOnce(20)
      .mockResolvedValueOnce(18)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(4);
    db.ProductVariant.count
      .mockResolvedValueOnce(45)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(8);
    db.Product.findAll.mockResolvedValue([
      {
        id: 1,
        basePrice: 10000000,
        totalStock: 5,
        variants: [
          { id: 11, price: 12000000, salePrice: 10000000, stock: 3 },
          { id: 12, price: 15000000, salePrice: null, stock: 2 },
        ],
      },
      {
        id: 2,
        basePrice: 2000000,
        totalStock: 4,
        variants: [],
      },
    ]);

    const res = await InventoryLogService.getInventoryOverview();
    expect(res.errCode).toBe(0);
    expect(res.data).toEqual({
      totalProducts: 20,
      activeProducts: 18,
      outOfStockProducts: 2,
      lowStockProducts: 4,
      totalSkus: 45,
      outOfStockSkus: 5,
      lowStockSkus: 8,
      totalUnitsInStock: 9,
      estimatedInventoryValue: 68000000,
    });
  });

  test("getStockSnapshot filters alert products and computes per-product estimatedValue", async () => {
    db.Product.findAndCountAll.mockResolvedValue({
      rows: [
        {
          id: 3,
          name: "RTX 5070 Ti",
          basePrice: 25000000,
          totalStock: 2,
          variants: [{ id: 31, sku: "RTX-5070-BLK", price: 25000000, salePrice: 24000000, stock: 2 }],
        },
      ],
      count: 1,
    });

    const res = await InventoryLogService.getStockSnapshot({ status: "alert", page: 1, limit: 10 });
    expect(res.errCode).toBe(0);
    expect(res.data.items).toHaveLength(1);
    expect(res.data.items[0].estimatedValue).toBe(48000000);
  });

  test("batchAdjustStock updates multiple SKUs atomically and rolls back on insufficient stock", async () => {
    const prod1 = { id: 1, totalStock: 5, update: jest.fn().mockResolvedValue(undefined) };
    const var1 = { id: 10, stock: 2, update: jest.fn().mockResolvedValue(undefined) };
    const prod2 = { id: 2, totalStock: 3, update: jest.fn().mockResolvedValue(undefined) };

    db.Product.findByPk.mockResolvedValueOnce(prod1).mockResolvedValueOnce(prod2);
    db.ProductVariant.findOne.mockResolvedValueOnce(var1);
    db.InventoryLog.create
      .mockResolvedValueOnce({ id: 1001 })
      .mockResolvedValueOnce({ id: 1002 });

    const okRes = await InventoryLogService.batchAdjustStock(
      {
        items: [
          { productId: 1, variantId: 10, changeAmount: 10 },
          { productId: 2, changeAmount: 5 },
        ],
        note: "Nhập lô tháng 12",
      },
      99,
    );

    expect(okRes.errCode).toBe(0);
    expect(okRes.data.count).toBe(2);
    expect(okRes.data.totalDelta).toBe(15);
    expect(var1.update).toHaveBeenCalledWith({ stock: 12 }, { transaction: db.__tx });
    expect(prod1.update).toHaveBeenCalledWith({ totalStock: 15 }, { transaction: db.__tx });
    expect(prod2.update).toHaveBeenCalledWith({ totalStock: 8 }, { transaction: db.__tx });
    expect(db.__tx.commit).toHaveBeenCalledTimes(1);

    // Negative resulting stock rolls back the whole batch
    db.Product.findByPk.mockResolvedValueOnce({ id: 9, totalStock: 1, update: jest.fn() });
    const failRes = await InventoryLogService.batchAdjustStock(
      {
        items: [{ productId: 9, changeAmount: -5 }],
        note: "Xuất quá tồn",
      },
      99,
    );
    expect(failRes.errCode).toBe(4);
    expect(failRes.errMessage).toBe("INSUFFICIENT_STOCK");
    expect(db.__tx.rollback).toHaveBeenCalledTimes(1);
  });
});
