# 06. Kế Hoạch Triển Khai Nâng Cấp Từng Bước (Upgrade Roadmap)

> **Nguyên tắc thực thi:** Chia thành 5 Phase độc lập, có thể merge và kiểm thử từng Phase mà không làm gián đoạn hệ thống đang chạy. Mỗi Phase đều có tiêu chí **Definition of Done (DoD)**, lệnh xác minh và **Rollback Plan**.

---

## Tổng Quan Lộ Trình 5 Phase

```mermaid
flowchart LR
    P1["Phase 1: Security, Env Zod, Fail-Closed Auth & Envelope"] --> P2["Phase 2: Sequelize CLI, Soft Delete, Indexes & Idempotency"]
    P2 --> P3["Phase 3: FE TanStack Query, URL Sync & Anti-Scroll"]
    P3 --> P4["Phase 4: Component Refactor, RHF+Zod & i18n"]
    P4 --> P5["Phase 5: Test Coverage, CI Gates & .agents/"]
```

---

## Phase 1: Security Hardening, Env Validation, Response Envelope & Logging

### Công việc cụ thể
1. **Zod `.env` Fail-Fast (`BackEnd/src/config/env.js`, `server.js`):** Validate toàn bộ biến môi trường lúc khởi động; gỡ bỏ hardcoded fallback nguy hiểm ở `jwtHelper.js`, `gemini.js`, `passport.js`, `config.js`.
2. **Sửa lỗi Fail-Open Auth (`BackEnd/src/utils/authTokenValidator.js`, `authMiddleware.js`):** Khi `dbError === true`, trả `503 SERVICE_UNAVAILABLE` thay vì cho lọt request; chuẩn hóa Refresh Token Rotation.
3. **Middleware `checkResourceOwnership` & Lấp lỗ hổng Validate/RateLimit:**
   - Tạo `BackEnd/src/middleware/ownershipMiddleware.js`.
   - Bổ sung `validate()` cho `AttributeRouter.js`, `AddressRouter.js` (`DELETE`), `OrderRouter.js` (`GET /get-order/:id`, `/user/:userId`, `/active/:userId`).
   - Gắn `adminMutationLimiter` cho `AdminRouter.js` và `cartMutationLimiter` cho `CartRouter.js`, `CartItemRouter.js`, `AddressRouter.js`.
4. **Response Envelope & i18n Error Codes (`BackEnd/src/utils/controllerHelper.js`, `ServiceResult`, 22+ raw `res.json` endpoints + `FrontEnd/src/utils/axiosClient.js` adapter):**
   - Chuẩn hóa `{ success: true, data, meta }` và `{ success: false, error: { code, details }, meta }`.
   - Thay thế suy luận status từ substring tiếng Việt sang bảng ánh xạ `error.code -> HTTP status`.
   - Thêm adapter tạm trong `axiosClient.js` để đọc mượt cả envelope mới trong quá trình chuyển tiếp.

### Definition of Done (DoD) & Verification
- Server crash ngay với log rõ ràng nếu thiếu `JWT_ACCESS_SECRET` ở `NODE_ENV=production`.
- Unit test chứng minh `authMiddleware` trả `503` khi `db.User.findByPk` throw error và Redis miss.
- `npm run test:backend && npm run lint:backend` thoát với mã `0`.

### Rollback Plan
- Revert commit Phase 1 hoặc bật feature flag `LEGACY_ENVELOPE=true` tạm thời trong `controllerHelper.js` nếu phát hiện client cũ chưa đọc được envelope mới.

---

## Phase 2: Database Migration, Soft Delete, Indexing & Order Idempotency

### Công việc cụ thể
1. **Gỡ `autoMigrate.js` khỏi boot path (`BackEnd/src/config/connectDB.js`, `BackEnd/package.json`):** Chỉ chạy migration qua `sequelize-cli` / `npm run db:migrate`.
2. **Tạo Append-Only Migration mới (`BackEnd/src/migrations/`):**
   - Thêm `deleted_at` + generated column `active_flag` + Unique Index cho `Users`, `Products`, `ProductVariants`, `Categories`, `Brands`, `Vouchers`.
   - Bổ sung `CHECK` constraints (`stock >= 0`, `price >= 0`, `quantity > 0`, `totalPrice >= 0`).
   - Bổ sung FK indexes còn thiếu (`UserAddresses`, `Wishlists`, `Reviews`, `ReviewLikes`, `WarrantyRecords`, `TradeInRequests`) và composite indexes.
3. **Bật `paranoid: true` trên 6 Sequelize models** tương ứng và cập nhật `CartService.js` / `OrderCreationUseCase.js` phát hiện item đã xóa mềm (`INVENTORY_ITEM_UNAVAILABLE`).
4. **Siết `idempotencyMiddleware.js`:** Bắt buộc `X-Idempotency-Key` (`required: true`) trên `POST /order/create-new-order` và các endpoint thanh toán; chuẩn hóa `priceHelper.js` dùng integer VND khi tính toán.
5. **Tối ưu `productCore.js`:** Thay vòng lặp tuần tự tạo variants bằng `bulkCreate(..., { transaction: t })` khi phù hợp.

### Definition of Done (DoD) & Verification
- `npm run db:migrate` chạy thành công trên DB sạch và DB đang có dữ liệu.
- Test concurrency đặt hàng cùng lúc (2 request mua chiếc cuối cùng): chỉ 1 thành công, 1 trả `409 INVENTORY_OUT_OF_STOCK`, `stock` không bao giờ `< 0`.
- Test xóa mềm sản phẩm đang nằm trong giỏ hàng: checkout bị chặn với `409 INVENTORY_ITEM_UNAVAILABLE`.

### Rollback Plan
- Chạy `npx sequelize-cli db:migrate:undo` cho migration mới tạo (đảm bảo hàm `down()` được viết đầy đủ và kiểm thử trước).

---

## Phase 3: Frontend Architecture — TanStack Query, URL State & Anti-Scroll

### Công việc cụ thể
1. **Chuyển 100% Server State sang `@tanstack/react-query`:**
   - Viết query/mutation hooks cho `useAdminCrud.js` (`BrandManage`, `Categories`, `VoucherManage`), `useAdminOrders.js`, `ReviewPage.jsx`, `SystemSettingsPage.jsx`, `WishlistPage.jsx`, `Notifications.jsx`, `ProductDetailPage.jsx`, `useProductList.js`.
   - Chuẩn hóa `queryKeys` factory để invalidate cache tự động sau mọi mutation.
2. **Đồng bộ Filter/Search/Page lên URL (`useSearchParams`):**
   - Áp dụng cho `ProductListPage` (`currentPage`), `OrderPage`, `ProductManage` (`usePaginatedFilters.ts`), `useAdminOrders`, `useAdminUsers`, `useAdminCrud`, `ReviewPage`.
3. **Chuẩn hóa Layout Anti-Scroll (`360px` → `1920px+`):**
   - Đổi `h-screen` → `h-dvh` trong `AdminLayout.jsx:26`.
   - Rà soát `min-w-0 flex-1 break-words [overflow-wrap:anywhere]` cho các dòng đơn hàng, địa chỉ, bảng mobile, và `max-h-[90dvh]` cho toàn bộ modal/drawer.

### Definition of Done (DoD) & Verification
- Không còn `useEffect` gọi API trực tiếp trong pages/hooks ngoài TanStack Query.
- Bấm F5 ở bất kỳ trang danh sách nào (User & Admin) đều giữ nguyên `page`, `tab`, `search`, `filters`.
- Kiểm tra responsive ở `360px` và `1440px`: 0px scroll ngang toàn trang, 0 double scroll dọc.

### Rollback Plan
- Di dời từng page/hook theo từng PR nhỏ; nếu một trang gặp lỗi cache, có thể rollback riêng PR của trang đó.

---

## Phase 4: Component Refactor, `react-hook-form` + Zod, i18n & UI Polish

### Công việc cụ thể
1. **Cài đặt & tích hợp `react-hook-form`, `@hookform/resolvers`, `zod`, `i18next`, `react-i18next`.**
2. **Hợp nhất Shared Components (`src/components/shared/`):**
   - Hợp nhất `Table.jsx`, `GenericAdminTable.jsx` và các bảng riêng thành `DataTable`.
   - Hợp nhất 15+ modal tự chế `fixed inset-0` về `Modal` / `FormModal` / `ConfirmDialog` chuẩn focus trap.
   - Tạo `<RoleGate>` và thay thế 7 ký tự Unicode thô (`✓`, `✕`, `★`, `☆`) bằng `lucide-react`.
3. **Triển khai i18n (`vi` ↔ `en`):**
   - Tạo `src/locales/vi/*.json` & `src/locales/en/*.json` (bao gồm `errors.json` map toàn bộ `error.code`).
   - Thêm Language Switcher trên Header (User & Admin), format tiền VND theo locale, và thêm script `npm run i18n:check`.

### Definition of Done (DoD) & Verification
- `npm run i18n:check` pass 100% (0 missing/extra keys).
- Chuyển đổi `vi ↔ en` và `Light ↔ Dark` mượt mà trên toàn bộ luồng User & Admin; toàn bộ lỗi từ Backend hiển thị đúng ngôn ngữ đang chọn.
- `npm run build:frontend && npm run lint:frontend` pass với mã `0`.

### Rollback Plan
- Tách PR theo 2 nhánh: PR-4A (Component + Form) và PR-4B (i18n). Ngôn ngữ mặc định luôn fallback về `vi`.

---

## Phase 5: Testing, Quality Gates & `.agents/` Governance

### Công việc cụ thể
1. **Bổ sung Test Coverage:**
   - **BackEnd (Jest + Supertest):** Integration test cho Fail-Closed Auth, IDOR (`checkResourceOwnership`), Race Condition đặt hàng, Soft Delete trong giỏ hàng, Idempotency Replay, và Response Envelope.
   - **FrontEnd (Vitest + Testing Library):** Test `<RoleGate>`, `axiosClient` error code mapping, URL state persistence, và form validation.
2. **Cập nhật CI/CD & Husky Pre-push Gate:**
   - Bổ sung `npm run i18n:check` và `npm run typecheck --prefix FrontEnd` vào `.github/workflows/` và `.husky/pre-push`.
   - Cập nhật `.agents/rules/coding-standards.md` đồng bộ với bộ 7 tài liệu `docs/`.

### Definition of Done (DoD) & Verification
- Chạy từ thư mục gốc monorepo:
  ```bash
  npm run lint && npm run test && npm run build
  ```
  Tất cả thoát với mã `0`, không có test bị skip hoặc cảnh báo ESLint/React Hooks.
