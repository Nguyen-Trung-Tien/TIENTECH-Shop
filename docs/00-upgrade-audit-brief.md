# 00. TIENTECH-Shop Upgrade Audit Brief (AS-IS vs TO-BE)

> **Chế độ nâng cấp:** `EVOLVE_AND_OPTIMIZE` · **Mô hình ứng dụng:** `HYBRID_PUBLIC_ADMIN` · **Giao diện:** `REFINE_AND_UNIFY`
> **Phạm vi kiểm toán:** Toàn bộ monorepo `TIENTECH-Shop` (`BackEnd/`, `FrontEnd/`, `BackEnd/src/migrations/`, `.agents/rules/`).

---

## 1. Bối Cảnh & Hiện Trạng (AS-IS Snapshot)

Hệ thống đã hoàn tất chu kỳ ổn định hóa trước đó (lưu trữ tại [`docs/archive/`](./archive/)), đạt được các nền tảng cốt lõi:
- **Kiến trúc:** Monorepo `npm` workspaces (`BackEnd` + `FrontEnd`) với Husky pre-push gate (`package.json`).
- **BackEnd:** Express `^5.1.0`, Sequelize `^6.37.7`, MySQL (`mysql2 ^3.27.0`), Redis `^5.11.0`, Zod `^4.4.3`, Pino `^10.4.0`, Socket.IO `^4.8.3`, `@google/genai ^3.6.1`. Có 34 route modules, 33 controllers, 40 Sequelize models và 55 file migration.
- **Bảo mật nền:** Đã có `env.js` (Zod Fail-Fast), `authMiddleware.js` (Fail-Closed `503 SERVICE_UNAVAILABLE` khi Redis miss + DB lỗi), `ownershipMiddleware.js`, `idempotencyMiddleware.js`, `rateLimiter.js`, `zodMiddleware.js`.
- **FrontEnd:** React `^19.3.1`, Vite `^7.2.7`, Tailwind CSS `^4.2.1`, `@tanstack/react-query ^5.104.5`, `@reduxjs/toolkit ^2.13.0`, `i18next ^27.2.10` (`vi` ↔ `en` với 7 namespace JSON), `lucide-react ^1.61.0`, `framer-motion ^12.23.24`.

### Khoảng Trống Còn Tồn Đọng (AS-IS Gaps Cần Xử Lý Trong Đợt Tiến Hóa Mới)
1. **API Envelope chưa phủ 100%:** Vẫn còn 5 controllers gọi `res.status(...).json(...)` thô thay vì `sendSuccess`/`sendError` (`chatController.js`, `pricePredictorController.js`, `visualSearchController.js`, `NotificationController.js`, `VNpay.js`).
2. **Độ phủ IDOR (`checkResourceOwnership`) & Idempotency:** Chỉ 3/26 router (`AddressRouter.js`, `CartRouter.js`, `OrderRouter.js`) gắn `checkResourceOwnership`; các router sở hữu tài nguyên cá nhân khác (`WishlistRouter`, `AlertRouter`, `NotificationRouter`, `ReviewRouter`, `TradeInRouter`, `WarrantyRouter`, `LiveChatRouter`) cần rà soát chuẩn hóa.
3. **AI Ecosystem phân tán:** 4 tính năng AI (`ChatController`, `FengShuiChatController`, `VisualSearchController`, `PricePredictorController`) nằm tách rời, chưa hợp nhất thành AI Suite chung cost-guard/quota/telemetry và chuẩn Envelope.
4. **FrontEnd State Split-Brain & `useEffect` Fetch:** Một số màn hình Admin (`AIInsightsWidget.jsx`, `RevenueForecastWidget.jsx`, `LiveChatConsole.tsx`, `useAdminOrders.js`, `Revenue.jsx`) vẫn dùng `useEffect` trực tiếp hoặc chưa đồng bộ hoàn toàn qua TanStack Query + URL `useSearchParams`.
5. **Design System:** `tailwind.css` đã có token Editorial/Neutral và `--shadow-glass`, nhưng cần thống nhất 100% sang **Glassmorphic High-Tech + Bento Layout** (translucent glass surface tokens đồng bộ Storefront & Admin) và hoàn thiện 5 trạng thái UI + Edge cases trên mọi màn hình.

---

## 2. Mục Tiêu Tiến Hóa (TO-BE & KPIs)

| Chỉ số / Tiêu chí | AS-IS (Hiện tại) | TO-BE (Mục tiêu sau Phase 5) | Cách đo lường |
| :--- | :--- | :--- | :--- |
| **LCP (Largest Contentful Paint)** | Chưa khóa ngưỡng CI | `< 2.5s` (Storefront Home / ProductList) | Lighthouse / Web Vitals |
| **CLS (Cumulative Layout Shift)** | Có Skeleton ở phần lớn trang | `< 0.1` (0 layout jump khi load ảnh/list) | Lighthouse / DevTools |
| **API p95 Latency** | Chưa chuẩn hóa index đồng bộ | `< 250ms` (Core Catalog & Order reads) | Pino HTTP logs / Load test |
| **FE Bundle Size** | Code-splitting qua `lazy()` | Initial JS chunk `< 250 KB` gzip | `vite build` output |
| **Security & CVE** | Còn 5 controller raw JSON, thiếu IDOR tập trung ở vài router | **CVE = 0** (Critical/High), **100%** route bảo vệ đủ 6 tầng middleware | `npm audit` + Integration tests |
| **Lint / Type / i18n / Test** | Đã có script trong `package.json` | **0 errors** (`npm run verify` exit `0`) | `npm run verify` |

---

## 3. Upgrade Risk & Trade-offs (Phản Biện Bắt Buộc)

| Rủi ro hồi quy (Regression Risk) | Nguyên nhân gốc | Biện pháp kiểm soát & Trade-off |
| :--- | :--- | :--- |
| **Checkout VNPay / PayPal** | Thay đổi Envelope ở `VNpay.js` hoặc `PaymentController.js` có thể làm gãy IPN callback của VNPay hoặc PayPal capture flow. | **Bắt buộc giữ nguyên** format `{ RspCode, Message }` riêng cho webhook VNPay IPN (`GET /v1/vnpay/vnpay_ipn`); chỉ chuẩn hóa Envelope cho các endpoint client-facing kèm `X-Idempotency-Key` bắt buộc. |
| **Tồn kho Flash Sale (Concurrency)** | Nhiều user đặt chiếc cuối cùng cùng lúc gây âm kho hoặc deadlock MySQL. | Duy trì sắp xếp item `(productId, variantId)` + `LOCK.UPDATE` trong `db.sequelize.transaction()` + `CHECK (stock >= 0)`. Trade-off: giảm nhẹ throughput ghi đồng thời trên cùng 1 SKU để đổi lấy **Zero Oversell**. |
| **AI Rate-Limit & Cost Explosion** | User hoặc bot spam `/api/v1/chat/*` (Gemini/OpenAI + embedding) gây đội chi phí API. | Hợp nhất 4 AI endpoints vào **AI Suite**, áp dụng `aiApiLimiter` + Redis daily token/request quota theo `userId`/IP + circuit-breaker fallback. |
| **Sequelize N+1 & Slow Query** | Truy vấn lồng ghép ở Product/Order/Review/Admin Dashboard khi dữ liệu tăng. | Bổ sung composite index (append-only migration), dùng `include` có chọn lọc `attributes` hoặc `Op.in` batch-fetch, tránh lazy-load trong vòng lặp. |
| **IDOR / RBAC Bypass** | Thiếu `checkResourceOwnership` ở các module mới (`Alert`, `TradeIn`, `Warranty`, `LiveChat`, `Notification`). | Chuẩn hóa pipeline `rateLimiter -> authenticateToken (503 Fail-Closed) -> authorizeRoles -> validate -> checkResourceOwnership -> idempotencyGuard`. |
