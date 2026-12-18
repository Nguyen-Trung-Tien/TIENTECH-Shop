# 07. Phased Upgrade Roadmap (Phase 1 – Phase 5)

> **Nguyên tắc thực thi:** Mỗi Phase độc lập, có thể kiểm thử và merge an toàn theo `EVOLVE_AND_OPTIMIZE`. Mọi Phase đều kết thúc bằng `npm run verify` (`migration:gate && lint && i18n:check && test && build`).

---

```mermaid
flowchart LR
    P1["Phase 1: Security, IDOR, AI Suite & Envelope 100%"] --> P2["Phase 2: DB Index Audit, N+1 & Migration Safety"]
    P2 --> P3["Phase 3: FE Admin TanStack Query & Socket Sync"]
    P3 --> P4["Phase 4: Glassmorphic Design System & Edge Cases"]
    P4 --> P5["Phase 5: Dependency Patch Audit, Performance & CI Gate"]
```

---

## Phase 1: Backend Security Hardening, AI Suite Merge & 100% Envelope
- **Mục tiêu:** Lấp toàn bộ lỗ hổng Envelope & IDOR còn sót.
- **Công việc chính:**
  1. Chuẩn hóa 5 controllers còn gọi raw `.json()` (`chatController.js`, `pricePredictorController.js`, `visualSearchController.js`, `NotificationController.js`, `VNpay.js` client endpoints) sang `sendSuccess` / `sendError` với `error.code` (`UPPER_SNAKE_CASE`). Giữ nguyên `{ RspCode, Message }` cho webhook VNPay IPN.
  2. Gắn `checkResourceOwnership` cho các router tài nguyên cá nhân (`WishlistRouter`, `AlertRouter`, `NotificationRouter`, `ReviewRouter`, `ReviewReplyRouter`, `TradeInRouter`, `WarrantyRouter`, `LiveChatRouter`) và khóa quyền admin cho mutation trong `AttributeRouter`.
  3. Hợp nhất 4 AI endpoints (`ChatRouter`) vào **AI Suite** với Redis daily quota/cost-guard (`AI_QUOTA_EXCEEDED`, `AI_PROVIDER_UNAVAILABLE`).
- **DoD & Verify:** `npm run lint:backend && npm run test:backend` pass 100%; integration tests xác minh `403 FORBIDDEN_RESOURCE_ACCESS` cho IDOR và `503 SERVICE_UNAVAILABLE` cho Fail-Closed Auth.

---

## Phase 2: Database Index Audit, Sequelize N+1 & Transaction Safety
- **Mục tiêu:** Tối ưu p95 latency < 250ms và đảm bảo Zero Data Loss.
- **Công việc chính:**
  1. Tạo migration **append-only** mới trong `BackEnd/src/migrations/` bổ sung composite index còn thiếu cho `ProductAlerts`, `ChatSessions`/`ChatMessages`, `TradeInRequests`, `WarrantyRecords`.
  2. Rà soát và xử lý triệt để N+1 query trong các service Catalog, Order, Review, Dashboard, và LiveChat.
  3. Đảm bảo mọi thao tác ghi đa bảng mới (bao gồm duyệt Trade-In / Alert trigger) bọc trong `db.sequelize.transaction()`.
- **DoD & Verify:** `npm run migration:gate && npm run db:migrate` thành công trên DB sạch và DB có dữ liệu; `npm run test:backend` pass.

---

## Phase 3: Frontend Server State Unification (Admin TanStack Query & Socket Sync)
- **Mục tiêu:** Xóa bỏ hoàn toàn `useEffect` fetch thủ công còn sót ở Admin, tách bạch Redux vs TanStack Query.
- **Công việc chính:**
  1. Chuyển `AIInsightsWidget.jsx`, `RevenueForecastWidget.jsx`, `Revenue.jsx`, `useAdminOrders.js`, `LiveChatConsole.tsx` sang `@tanstack/react-query` (`features/admin/` hoặc `features/live-chat/`).
  2. Chuẩn hóa Socket.IO listeners để tự động `queryClient.invalidateQueries(...)` khi có `new_order`, `order_status_updated`, `chat:message`, `notification`.
  3. Rà soát `useSearchParams` trên toàn bộ bảng Admin còn lại.
- **DoD & Verify:** Không còn `useEffect` fetch API; F5 giữ nguyên filter/tab/page; `npm run typecheck && npm run test:frontend` pass.

---

## Phase 4: Glassmorphic Design System (`REFINE_AND_UNIFY`), 5 UI States & Edge Cases
- **Mục tiêu:** Thống nhất giao diện Glassmorphic High-Tech + Bento Layout (Light/Dark) và hoàn thiện UX edge cases.
- **Công việc chính:**
  1. Cập nhật `FrontEnd/src/tailwind.css` với glass surface/border tokens chuẩn hóa cho cả Light & Dark mode.
  2. Áp dụng đồng bộ 5 trạng thái UI (Skeleton Loading, EmptyState, ErrorState, Partial/Degraded, Success) và `useUnsavedChangesGuard` cho form phức tạp (`ProductManage`, `Profile`, `TradeIn`, `Checkout`).
  3. Kiểm tra responsive `360px`–`1920px+`: 0px scroll ngang, 0 double scroll dọc, modal `max-h-[90dvh]`.
- **DoD & Verify:** `npm run i18n:check && npm run lint:frontend && npm run build:frontend` pass.

---

## Phase 5: Dependency Patch Audit, Performance Budget & Final Verification
- **Mục tiêu:** Đạt `CVE = 0`, khóa KPI hiệu năng và hoàn tất nghiệm thu hồi quy.
- **Công việc chính:**
  1. Chạy `npm audit fix` (chỉ patch/minor an toàn theo `docs/02-dependency-security-upgrade-plan.md`), kiểm tra tương thích `typescript ^6.0.3` / `eslint` / `vitest`.
  2. Đo Lighthouse & bundle size (`vite build`), tối ưu lazy-loading / chunking nếu initial JS > 250 KB gzip.
  3. Chạy Regression Acceptance Criteria (Checkout VNPay/PayPal/COD, Flash Sale concurrency, Admin `Ctrl+K`).
- **DoD & Verify:** `npm run verify` thoát với mã `0`.
