import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import viErrors from "../locales/vi/errors.json";
import enErrors from "../locales/en/errors.json";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(currentDir, "..");

describe("Audit Remediation Frontend Regressions", () => {
  it("keeps /track-order as a public route outside PrivateRoute", () => {
    const routesFile = fs.readFileSync(
      path.resolve(srcRoot, "routes/UserRoutes.jsx"),
      "utf8",
    );
    const privateRouteBlock = routesFile.match(
      /<Route element={<PrivateRoute \/>}>([\s\S]*?)<\/Route>\s*<Route\s+index/,
    );
    expect(privateRouteBlock).not.toBeNull();
    expect(privateRouteBlock[1]).not.toContain('path="track-order"');
    expect(routesFile).toContain('path="track-order"');
  });

  it("mounts both OmniSearchModal (voice/history) and StorefrontCommandPalette (Ctrl+K) in Header", () => {
    const headerFile = fs.readFileSync(
      path.resolve(srcRoot, "components/HeaderComponent/Header.jsx"),
      "utf8",
    );
    expect(headerFile).toContain("<OmniSearchModal");
    expect(headerFile).toContain("<StorefrontCommandPalette");
  });

  it("includes Vietnamese & English error translations for Flash Sale quota and variant codes", () => {
    const requiredKeys = [
      "FLASH_SALE_QUOTA_EXCEEDED",
      "FLASH_SALE_USER_LIMIT_EXCEEDED",
      "VARIANT_REQUIRED",
      "AI_SERVICE_UNAVAILABLE",
    ];
    for (const key of requiredKeys) {
      expect(viErrors[key]).toBeTruthy();
      expect(enErrors[key]).toBeTruthy();
    }
  });
});
