import { describe, it, expect } from "vitest";
import viFeatures from "../locales/vi/features.json";
import enFeatures from "../locales/en/features.json";
import viCatalog from "../locales/vi/catalog.json";
import enCatalog from "../locales/en/catalog.json";
import viCommon from "../locales/vi/common.json";
import enCommon from "../locales/en/common.json";
import { buildAdminSmartSuggestions } from "../Admin/utils/smartSuggestions";

function flattenKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj || {})) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("i18n parity (vi / en)", () => {
  it("keeps features.json keys 100% in sync", () => {
    expect(flattenKeys(viFeatures)).toEqual(flattenKeys(enFeatures));
  });

  it("keeps catalog.json keys 100% in sync", () => {
    expect(flattenKeys(viCatalog)).toEqual(flattenKeys(enCatalog));
  });

  it("keeps common.json keys 100% in sync", () => {
    expect(flattenKeys(viCommon)).toEqual(flattenKeys(enCommon));
  });
});

describe("buildAdminSmartSuggestions", () => {
  it("returns proactive growth actions when queue is empty", () => {
    const items = buildAdminSmartSuggestions({});
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(items.map((i) => i.id)).toContain("createVoucher");
    expect(items.map((i) => i.id)).toContain("createArticle");
  });

  it("prioritizes critical items before warning and opportunity", () => {
    const items = buildAdminSmartSuggestions({
      dashboardData: {
        cancelRequestedCount: 2,
        returnRequestedCount: 1,
        lowStockCount: 5,
      },
      counters: {
        abandonedCartsCount: 3,
        pendingTradeInsCount: 2,
      },
      vectorStatus: {
        totalProducts: 100,
        indexedCount: 80,
      },
      maxItems: 6,
    });

    expect(items).toHaveLength(6);
    expect(items[0].priority).toBe("critical");
    expect(items[1].priority).toBe("critical");
    expect(items[2].priority).toBe("warning");
    expect(items.some((i) => i.id === "missingEmbeddings" && i.count === 20)).toBe(true);
  });
});
