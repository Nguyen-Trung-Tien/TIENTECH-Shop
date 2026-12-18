# Changelog

All notable changes to **TIENTECH-Shop** during the `EVOLVE_AND_OPTIMIZE` upgrade cycle (Phases 0–5) are documented in this file.

## [1.0.0] — 2026-12-18 (Phase 0 – Phase 5 Upgrade Cycle)

### Phase 5 — Regression QA, Performance Benchmark, Security/IDOR Audit & Production Gate
- **Dev Server Reliability:** Replaced `nodemon` with native `node --watch src/server.js` in `BackEnd/package.json` to prevent `TypeError: minimatch is not a function` caused by root `minimatch ^11.0.17` security override.
- **Security & Clean Code Audit:**
  - Verified `0` hardcoded secrets across `BackEnd/src/` and `FrontEnd/src/`.
  - Verified `0` `console.log` statements in `BackEnd/src/` and `0` emojis in `FrontEnd/src/`.
  - Verified `checkResourceOwnership` / `authorizeRole` coverage across personal resource routers (`Address`, `Cart`, `Order`, `Alert`, `Notification`, `Review`, `TradeIn`, `Warranty`, `LiveChat`, `Wishlist`).
  - Confirmed raw `res.status(200).json(...)` is strictly isolated to VNPay IPN webhook (`BackEnd/src/controllers/VNpay.js`) as required by gateway contract.
- **Documentation:**
  - Updated `README.md` (removed all emojis, updated Mermaid architecture diagram to reflect TanStack Query v5 + Redux Toolkit + Express 5 6-layer pipeline + MySQL 8 + Redis + Unified AI Suite).
  - Created `CHANGELOG.md`.
- **Verification Gate:** Verified `npm run verify` (`migration:gate`, `lint`, `i18n:check`, `test`, `build`), `FrontEnd` `typecheck`, and `npm audit --audit-level=moderate` (`0` vulnerabilities).

### Phase 4 — Vertical Slice Upgrade & Evolution (`5aecbf6`)
- Upgraded end-to-end Storefront & Admin vertical slices (Product/Catalog, Cart/Voucher/Checkout, Auth/Orders/Profile, Admin Dashboard/Orders/Products/LiveChat/Support).
- Enforced 5 UI states (`Loading`, `Empty`, `Error`, `Partial`, `Success`), `i18next` error code mapping, and responsive layouts.

### Phase 3 — Frontend Design System Unification, State Split, Anti-Scroll & Shared UI (`6be343d`)
- Unified Glassmorphic High-Tech Light/Dark design tokens and Bento layouts across Storefront and Admin.
- Split server state (`@tanstack/react-query` v5) from client UI state (`@reduxjs/toolkit`), eliminating `useEffect` data-fetching waterfalls.
- Applied Anti-Scroll rules (Storefront natural scroll, Admin `h-dvh`, `overflow-x-clip`, `min-w-0`, Modal `max-h-[90dvh]`) and 100% `lucide-react` icons.

### Phase 2 — Backend Feature Consolidation, Security Hardening & Core Evolution (`c28f8d2`)
- Consolidated fragmented AI endpoints (`Chat`, `FengShui`, `VisualSearch`, `PricePredictor`) into a unified AI Suite with rate-limiting, quota guard, and circuit-breaker fallback.
- Standardized API Response Envelope (`sendSuccess` / `sendError` with `UPPER_SNAKE_CASE` error codes).
- Hardened 6-layer middleware pipeline (`rateLimiter -> authenticateToken Fail-Closed 503 -> authorizeRoles -> validate Zod -> checkResourceOwnership -> idempotencyGuard`) and Flash Sale `LOCK.UPDATE` transaction safety.

### Phase 1 — Staged Dependency Upgrade, Monorepo Hygiene & Safe MySQL Migration (`aa25f79`)
- Upgraded monorepo dependencies (`root`, `BackEnd`, `FrontEnd`) to React 19, Vite 7, Tailwind CSS 4, Express 5, Sequelize 6, Zod 4 with `0` CVEs.
- Enforced Append-Only Migration policy via `scripts/migration-gate.js` and Husky pre-push gates.

### Phase 0 — Full-Stack Upgrade Audit & Evolution Governance (`2eeccd3`)
- Established `AGENTS.md`, `.agents/rules/` (`00`–`04`), `.agents/skills/`, and `docs/00`–`07` architecture/security/UI specifications.
