# 02. Dependency & Security Upgrade Plan

> **Chính sách nâng cấp:** Giữ nguyên các major đã khóa trong Stack (`Express 5`, `React 19`, `Vite 7`, `Tailwind 4`, `Sequelize 6`, `Zod 4`). Chỉ thực hiện patch/minor an toàn để đạt `CVE = 0` và kiểm chứng tương thích `TypeScript 6.0.3` / `ESLint 9` / `Vitest 4`.

---

## 1. Dependency Upgrade Matrix (`root`, `BackEnd/`, `FrontEnd/`)

### 1.1. Monorepo Root (`package.json`)
| Package | Current | Target Latest Stable | Conflict Risk | Breaking Changes | Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `husky` | `^9.1.7` | `9.x` (latest patch) | Low | None | `KEEP` (patch if CVE) |
| `lint-staged` | `^17.6.3` | `17.x` (latest patch) | Low | None | `KEEP` |

### 1.2. BackEnd (`BackEnd/package.json`)
| Package | Current | Target Latest Stable | Conflict Risk | Breaking Changes | Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `express` | `^5.1.0` | `5.x` (latest) | Locked Stack | Async error handling native in v5 | `KEEP` |
| `sequelize` / `sequelize-cli` | `^6.37.7` / `^6.6.3` | `6.x` (latest) | Locked Stack (v7 is breaking) | None in 6.x | `KEEP` |
| `mysql2` | `^3.15.2` | `3.x` (latest) | Low | None | `PATCH_AUDIT` |
| `redis` | `^5.11.0` | `5.x` (latest) | Low | None | `KEEP` |
| `zod` | `^4.4.3` | `4.x` (align with FE `4.6.x`) | Low | None (already v4) | `KEEP` (1 chuẩn validation duy nhất; `express-validator` = 0) |
| `@google/genai` | `^3.6.1` | `3.x` (latest) | Low | None | `KEEP` |
| `helmet` / `cors` / `express-rate-limit` | `^8.3.0` / `^2.8.5` / `^8.3.1` | Latest compatible | Low | None | `PATCH_AUDIT` |
| `jsonwebtoken` / `bcryptjs` | `^9.0.2` / `^3.0.2` | `9.x` / `3.x` | Low | None | `KEEP` |
| `multer` / `sharp` / `cloudinary` | `^2.0.2` / `^0.35.6` / `^2.8.0` | Latest minor | Low (`sharp` native binary on Windows) | None in minor | `PATCH_AUDIT` |
| `socket.io` / `@socket.io/redis-adapter` | `^4.8.3` / `^8.3.0` | `4.8.x` / `8.3.x` | Low | Must match FE `socket.io-client ^4.8.x` | `KEEP` |
| `jest` / `supertest` | `^29.7.0` / `^7.3.1` | `29.7.x` / `7.x` | Medium if bumped to Jest 30 | Jest 30 changes globals/matchers | `KEEP` (`29.7.0`) |

### 1.3. FrontEnd (`FrontEnd/package.json`)
| Package | Current | Target Latest Stable | Conflict Risk | Breaking Changes | Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `react` / `react-dom` | `^19.3.1` | `19.3.x` | Locked Stack | Ref-as-prop, stricter types | `KEEP` |
| `vite` / `@vitejs/plugin-react` | `^7.2.7` / `^5.0.4` | `7.x` / `5.x` | Locked Stack | None in minor | `KEEP` |
| `tailwindcss` / `@tailwindcss/vite` | `^4.2.1` | `4.2.x` | Locked Stack | CSS-first `@theme` | `KEEP` |
| `@tanstack/react-query` | `^5.104.5` | `5.x` (latest) | Low | None | `KEEP` |
| `@reduxjs/toolkit` / `react-redux` / `redux-persist` | `^2.13.0` / `^9.2.0` / `^6.0.0` | `2.x` / `9.x` / `6.x` | Low | Keep Redux strictly for Client UI state | `KEEP` |
| `react-router-dom` | `^7.18.4` | `7.x` (latest) | Low | None | `KEEP` |
| `react-hook-form` / `@hookform/resolvers` / `zod` | `^7.92.0` / `^7.0.10` / `^4.6.7` | `7.x` / `7.x` / `4.x` | Low | Already Zod v4 compatible | `KEEP` |
| `i18next` / `react-i18next` | `^27.2.10` / `^18.0.3` | Latest patch | Low | None | `KEEP` |
| `lucide-react` | `^1.61.0` | `1.x` (latest) | Low | 100% icon standard (no other icon packs) | `KEEP` |
| `framer-motion` / `recharts` / `cmdk` | `^12.23.24` / `^3.10.1` / `^1.1.1` | Latest patch | Low | None | `KEEP` |
| `typescript` / `typescript-eslint` | `^6.0.3` / `^8.73.0` | Verify `tsc --noEmit` & `eslint` | **Medium** (`typescript` 6.0.3 vs `@types/react 19.3` & `typescript-eslint 8.x`) | Strict TS 6 checks | `VERIFY_COMPAT` |
| `vitest` / `@testing-library/react` / `jsdom` | `^4.1.12` / `^16.3.3` / `^30.1.3` | `4.x` / `16.x` / `30.x` | Low | None | `KEEP` |

---

## 2. Thứ Tự Nâng Cấp An Toàn
1. **Root:** Chạy `npm audit` & kiểm tra `husky` / `lint-staged` hoạt động trên Windows PowerShell & CI.
2. **BackEnd:** `npm audit fix` (chỉ patch/minor không đổi major), chạy `npm run lint:backend && npm run test:backend`.
3. **FrontEnd:** `npm audit fix`, kiểm tra `npm run typecheck` (`tsc --noEmit`) với `typescript ^6.0.3`, sau đó chạy `npm run lint:frontend && npm run i18n:check && npm run test:frontend && npm run build:frontend`.

---

## 3. Kiểm Toán Pipeline Bảo Mật 6 Tầng

Chuẩn bắt buộc trên Express Router:
`rateLimiter → authenticateToken (Fail-Closed 503) → authorizeRoles → validate → checkResourceOwnership → idempotencyGuard`

| Router / Nhóm Endpoint | Trạng thái AS-IS | Lỗ hổng / Cần bổ sung ở Phase 1 |
| :--- | :--- | :--- |
| `AddressRouter`, `CartRouter`, `OrderRouter` | Đã có `auth + validate + checkResourceOwnership` (`OrderRouter` có `idempotencyGuard`). | Rà soát đầy đủ mọi sub-route `GET/PUT/DELETE` trong `OrderRouter` và `CartItemRouter`. |
| `PaymentRouter`, `VNpayRouter` | Đã có `auth + validate + idempotencyGuard`. | Đảm bảo `checkResourceOwnership` kiểm tra `order.userId === req.user.id` trước khi tạo link thanh toán. |
| `WishlistRouter`, `AlertRouter`, `NotificationRouter`, `ReviewRouter`, `ReviewReplyRouter`, `TradeInRouter`, `WarrantyRouter`, `LiveChatRouter` | Có `auth + validate`, nhưng `checkResourceOwnership` chưa gắn ở tầng router (`own=False` khi quét router). | **Bắt buộc** gắn `checkResourceOwnership(Model, paramKey, 'userId', { allowAdminBypass: ... })` hoặc xác minh ownership rõ ràng cho mọi thao tác đọc/sửa/xóa tài nguyên cá nhân. |
| `AttributeRouter` | `auth=False` khi quét router (chỉ public GET hoặc thiếu auth ở mutation?). | Kiểm tra từng method: `GET` công khai, `POST/PUT/DELETE` bắt buộc `authenticateToken + authorizeRoles('admin', 'root') + adminMutationLimiter`. |
| `ChatRouter` (`/ask`, `/visual-search`, `/predict`, `/fengshui`) | Đã có `aiApiLimiter` + `validate`, dùng `optionalAuthenticateToken` ở `/ask`. | Bổ sung Redis token/cost budget guard theo `userId`/IP cho toàn bộ AI Suite. |
