import { describe, it, expect } from "vitest";
import {
  escapeCsvCell,
  buildStockCsv,
  buildInventoryLogsCsv,
} from "../utils/inventoryCsv";

describe("inventoryCsv utilities", () => {
  it("neutralizes CSV formula injection prefixes", () => {
    expect(escapeCsvCell("=SUM(A1:A10)")).toBe("'=SUM(A1:A10)");
    expect(escapeCsvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(escapeCsvCell("Laptop, Gaming")).toBe('"Laptop, Gaming"');
  });

  it("builds UTF-8 BOM stock CSV with variant rows", () => {
    const csv = buildStockCsv([
      {
        id: 1,
        name: "MacBook Pro M4",
        basePrice: 45000000,
        totalStock: 3,
        variants: [
          {
            sku: "MBP-M4-16",
            price: 45000000,
            salePrice: 43000000,
            stock: 3,
            attributeValues: { Color: "Black", RAM: "16GB" },
          },
        ],
      },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("MBP-M4-16");
    expect(csv).toContain("Color: Black | RAM: 16GB");
    expect(csv).toContain("LOW_STOCK");
  });

  it("builds UTF-8 BOM inventory logs CSV", () => {
    const csv = buildInventoryLogsCsv([
      {
        id: 55,
        createdAt: "2026-12-26T10:00:00.000Z",
        product: { name: "RTX 5070" },
        variant: { sku: "RTX-5070-OC" },
        changeAmount: 10,
        stockBefore: 2,
        stockAfter: 12,
        reason: "manual_adjustment",
        note: "Nhập lô cuối năm",
      },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("RTX-5070-OC");
    expect(csv).toContain("Nhập lô cuối năm");
  });
});
