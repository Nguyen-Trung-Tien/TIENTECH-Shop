# 00. Kiểm Toán Hiện Trạng Codebase (As-Is Audit & Risk Register)

> **Phạm vi kiểm toán:** Toàn bộ monorepo `TIENTECH-Shop` (`BackEnd/` & `FrontEnd/`) tại thời điểm trước refactor. Mọi nhận định đều đối chiếu trực tiếp từ mã nguồn thực tế.

---

## 1. Kiến Trúc & Công Nghệ Hiện Tại (As-Is Architecture)

### 1.1. Cấu Trúc Thư Mục Monorepo
```text
TIENTECH-Shop/
├── package.json              # Root workspaces: ["BackEnd", "FrontEnd"], Husky pre-push gate
├── AGENTS.md                 # Quy chuẩn kỹ thuật dự án
├── BackEnd/
│   └── src/
│       ├── app.js            # Express 5 app, Helmet, CORS, CSRF, Pino, RateLimiter
│       ├── server.js         # HTTP + Socket.IO server, Redis adapter, Cron jobs
│       ├── config/           # config.js, connectDB.js, autoMigrate.js, redis.js, passport.js, gemini.js
│       ├── models/           # 35 Sequelize models + index.js
│       ├── migrations/       # Sequelize migrations (quản lý qua autoMigrate.js)
│       ├── middleware/       # authMiddleware.js, zodMiddleware.js, rateLimiter.js, idempotencyMiddleware.js
│       ├── routes/           # 26 route modules mount dưới /api/v1/*
│       ├── controllers/      # 32 controllers
│       └── services/         # Business logic + use-cases (order/, product/, user/, payment/, ...)
└── FrontEnd/
    └── src/
        ├── main.jsx          # Redux + PersistGate + QueryClientProvider + ThemeProvider + PayPal
        ├── App.jsx           # MotionConfig, ErrorBoundary, AccountLockedModal, /admin/* vs /*
        ├── routes/           # UserRoutes.jsx, AdminRoutes.jsx, PrivateRoute.jsx, PublicRoute.jsx
        ├── redux/            # store.js, userSlice.js, cartSlice.js, checkoutSlice.js
        ├── features/         # shared/queries/*.ts (TanStack Query), compare/compareSlice.ts
        ├── pages/            # User pages (Home, ProductList, ProductDetail, Cart, Checkout, Orders, ...)
        ├── Admin/            # AdminLayout.jsx, Dashboard, OrderManage, ProductManage, UserManage, ...
        ├── components/       # UI primitives (Modal, Table, EmptyState), Layout, Header, Footer
        └── utils/            # axiosClient.js, format.js, priceHelper.js, guestCart.js, socket.js
```

### 1.2. Thư Viện Cốt Lõi Đang Sử Dụng
| Tầng | Thư viện hiện có (`package.json`) | Trạng thái áp dụng thực tế |
| :--- | :--- | :--- |
| **BackEnd Core** | `express@^5.1.0`, `sequelize@^6.37.7`, `mysql2@^3.15.2`, `redis@^5.11.0`, `socket.io@^4.8.3` | Đang vận hành chính. |
| **BackEnd Security & Log** | `helmet@^8.3.0`, `cors@^2.8.5`, `express-rate-limit@^8.3.1`, `zod@^4.4.3`, `pino@^10.4.0`, `xss@^1.0.17` | Đã tích hợp phần lớn, nhưng còn lỗ hổng cấu hình & độ phủ chưa 100%. |
| **FrontEnd Core** | `react@^19.3.1`, `vite@^7.2.7`, `react-router-dom@^7.18.4`, `tailwindcss@^4.2.1` | Đang vận hành chính. |
| **FrontEnd State & Data** | `@tanstack/react-query@^5.104.5`, `@reduxjs/toolkit@^2.13.0`, `redux-persist@^6.0.0`, `axios@^1.20.0` | **Trạng thái lai (Split-brain):** Một số trang dùng React Query, nhiều trang vẫn `useEffect` thủ công. |
| **FrontEnd UI & Form** | `lucide-react@^1.61.0`, `framer-motion@^12.23.24`, `recharts@^3.10.1`, `dompurify@^3.5.0` | Chưa có `react-hook-form`, `zod`, `i18next`. |

---

## 2. Kiểm Toán Technical Debt & Rủi Ro Theo 4 Nhóm

### 2.1. Nhóm 1: Database & Sequelize
| ID | Vấn đề thực tế & Vị trí file | Phân tích tác động | Mức độ |
| :--- | :--- | :--- | :--- |
| **DB-01** | **Không có Soft Delete (`paranoid: true`)** trên toàn bộ 35 models (`BackEnd/src/models/*.js`). | Xóa sản phẩm/biến thể/danh mục/voucher/user có thể gây gãy tham chiếu lịch sử đơn hàng hoặc lỗi khóa ngoại `RESTRICT`. | `HIGH` |
| **DB-02** | **Chạy migration qua custom runner (`BackEnd/src/config/autoMigrate.js:49-122`)** tự động khi khởi động server (`connectDB.js:15`) thay vì `sequelize-cli` tách biệt khỏi boot path. | Rủi ro lock bảng khi nhiều instance cùng boot đồng thời, khó kiểm soát rollback/dry-run trên production. | `MEDIUM` |
| **DB-03** | **Thiếu khai báo `indexes` trong một số model** (`useraddress.js`, `wishlist.js`, `review.js`, `reviewLike.js`, `warrantyRecord.js`, `tradeInRequest.js`) và thiếu **Partial Index (`deleted_at IS NULL`)** khi áp dụng Soft Delete. | Truy vấn lọc theo `userId`, `productId`, `email` khi dữ liệu lớn có nguy cơ full table scan nếu migration bổ sung chưa phủ hết. | `MEDIUM` |
| **DB-04** | **Kiểu tiền tệ & tính toán:** Tích cực là toàn bộ 35 models **không dùng `FLOAT`/`DOUBLE`**, đều dùng `DECIMAL(15, 2)` (và `DECIMAL(5, 2)` cho `%`). `priceHelper.js:17-51` và `OrderCreationUseCase.js:149-150` đã ép kiểu `Number(...)`. Tuy nhiên chưa dùng thư viện tiền tệ chuẩn hoặc integer `VND` nên vẫn có rủi ro sai số dấu phẩy động JS khi tính toán phức tạp. | Rủi ro làm tròn lệch 1đ giữa Subtotal, Discount, Loyalty Points và VNPay/PayPal amount. | `LOW` |
| **DB-05** | **N+1 & Transaction đặt hàng:** `OrderCreationUseCase.js:51-241` đã dùng `db.sequelize.transaction()`, sắp xếp item theo `(productId, variantId)` chống deadlock và khóa `LOCK.UPDATE`. `CartService.js:90-108` batch-fetch bằng `Op.in`. Tuy nhiên `ProductService` (`productCore.js:80-86`) vẫn insert từng `variants` tuần tự trong vòng lặp `for` và `CartItemService.js:231-332` chưa bọc transaction. | Chậm khi tạo sản phẩm có nhiều biến thể; thiếu nhất quán nếu mở rộng logic giỏ hàng. | `LOW` |

### 2.2. Nhóm 2: Backend (Express.js 5)
| ID | Vấn đề thực tế & Vị trí file | Phân tích tác động | Mức độ |
| :--- | :--- | :--- | :--- |
| **BE-01** | **Lỗ hổng Fail-Open khi DB lỗi trong Auth (`BackEnd/src/utils/authTokenValidator.js:26-29` & `BackEnd/src/middleware/authMiddleware.js:64-101`).** | Nếu Redis cache miss và `db.User.findByPk(userId)` ném lỗi tạm thời, `resolveUserStatus` trả về `{ notFound: false, userStatus: null, dbError: true }`. `authMiddleware` bỏ qua kiểm tra `isActive` và `tokenVersion`, vẫn gán `req.user` từ JWT! User bị khóa hoặc đã đổi mật khẩu có thể lọt qua khi DB chập chờn. | `CRITICAL` |
| **BE-02** | **Response Envelope & Error Handling không đồng nhất (`BackEnd/src/utils/controllerHelper.js:130-212`).** | Trả về `{ errCode, errMessage, data }` thay vì Envelope chuẩn; `handleResponse` suy luận HTTP status (`401/403/404/409...`) bằng cách tìm substring tiếng Việt/Anh trong `errMessage`. Ngoài ra có **22+ endpoints** gọi raw `res.status().json()` trực tiếp (`VNpay.js`, `pricePredictorController.js`, `visualSearchController.js`, `ReviewController.js`, `CartItemController.js`, `OrderController.js`, `NotificationController.js`, `WishlistController.js`, ...). | `HIGH` |
| **BE-03** | **Backend trả text lỗi tiếng Việt/Anh cứng** thay vì mã lỗi `error.code` chuẩn hóa để Frontend dịch i18n. | Không thể hỗ trợ đa ngôn ngữ `vi ↔ en` đồng bộ cho thông báo lỗi từ server. | `HIGH` |
| **BE-04** | **`idempotencyGuard` tự động bỏ qua nếu client không gửi `X-Idempotency-Key` (`BackEnd/src/middleware/idempotencyMiddleware.js:87-151`).** | Trên `POST /order/create-new-order`, `POST /payment/*`, `POST /vnpay/create-vnpay-payment`, nếu client/attacker cố tình bỏ header `X-Idempotency-Key`, cơ chế chống double-submit ở tầng HTTP bị vô hiệu hóa (dù BE vẫn có Redis lock `8s` theo `userId`). | `MEDIUM` |
| **BE-05** | **Thiếu `checkResourceOwnership` middleware tập trung & lỗ hổng độ phủ `validate()` / `rateLimiter`.** | Kiểm tra IDOR hiện nằm rải rác trong từng controller/service (dù đã chặn được ở các route kiểm tra). `AttributeRouter.js`, `AddressRouter.js:12` (`DELETE /delete-address/:addressId`), `OrderRouter.js` (`GET /get-order/:id`, `GET /user/:userId`, `GET /active/:userId`) thiếu `validate()`. `AdminRouter`, `CartRouter`, `CartItemRouter`, `AddressRouter` chỉ dùng `generalLimiter`. | `MEDIUM` |

### 2.3. Nhóm 3: Frontend (Vite + React 19)
| ID | Vấn đề thực tế & Vị trí file | Phân tích tác động | Mức độ |
| :--- | :--- | :--- | :--- |
| **FE-01** | **Quản lý Server State không đồng nhất:** Song song tồn tại `@tanstack/react-query` (`src/features/shared/queries/*.ts`) và fetch thủ công bằng `useEffect` + `useState` (`src/hooks/useAdminCrud.js`, `useAdminOrders.js`, `ReviewPage.jsx`, `SystemSettingsPage.jsx`, `WishlistPage.jsx`, `Notifications.jsx`, `ProductDetailPage.jsx`, `useProductList.js`). | Mất cache, trùng lặp logic loading/error, khó invalidate đồng bộ sau mutation (VD: cập nhật trạng thái đơn/kho). | `HIGH` |
| **FE-02** | **Mất trạng thái lọc/tìm kiếm/phân trang khi F5:** `OrderPage.jsx:38-39`, `ProductManage.jsx:45-55` (`usePaginatedFilters.ts`), `useAdminOrders.js:41-57`, `useAdminUsers.js:16,27-31`, `useAdminCrud.js:24-25`, `ReviewPage.jsx:24-25` và `currentPage` trong `useProductList.js:18` đều lưu bằng `useState` thay vì đồng bộ lên URL (`useSearchParams`). | Người dùng/Admin bấm F5 hoặc chia sẻ link sẽ bị reset về trang 1 và mất bộ lọc đang chọn. | `HIGH` |
| **FE-03** | **Thiếu `react-hook-form` + `zod` & Trùng lặp UI Components:** Forms dùng `useState` thủ công; tồn tại song song `Table.jsx`, `GenericAdminTable.jsx` và nhiều bảng riêng (`OrderDesktopTable`, `ProductTable`, `PaymentTable`); tồn tại **15+ modal tự chế** `fixed inset-0` ngoài `Modal.jsx` và `DialogContext.jsx`. Thiếu `<RoleGate>`. | Code lặp nhiều, khó kiểm soát focus trap/accessibility đồng bộ và bảo trì form phức tạp. | `MEDIUM` |
| **FE-04** | **Thiếu hoàn toàn hệ thống i18n (`vi ↔ en`):** Toàn bộ chuỗi UI đang hardcode tiếng Việt trong JSX. | Chưa đáp ứng yêu cầu chuyển đổi ngôn ngữ `vi ↔ en`. | `MEDIUM` |
| **FE-05** | **Rủi ro Viewport & Icon:** `AdminLayout.jsx:26` dùng `h-screen` thay vì `h-dvh` (có thể bị cắt trên mobile browser có thanh địa chỉ động). Dù `lucide-react` đã phủ 168 files và **0 color emoji**, vẫn còn **7 ký tự Unicode thô** (`✓`, `✕`, `★`, `☆`) trong `ProductFormModal.jsx:141`, `TabBasicInfo.jsx:56`, `SystemSettingsPage.jsx:379`, `QuickVariantModal.jsx:129,185`, `OrderPage.jsx:296`, `ProductDetailPage.jsx:103`. | Trải nghiệm chưa đồng nhất tuyệt đối trên mobile `360px` và chuẩn icon vector. | `LOW` |

### 2.4. Nhóm 4: Vận Hành & Bảo Mật Hệ Thống
| ID | Vấn đề thực tế & Vị trí file | Phân tích tác động | Mức độ |
| :--- | :--- | :--- | :--- |
| **OPS-01** | **Không có Zod schema validate `.env` khi khởi động server (`server.js`).** | Nếu thiếu biến môi trường (VD: `REDIS_URL`, `VNPAY_*`, `CLOUDINARY_*`, `FRONTEND_URL`), server chỉ báo lỗi muộn lúc runtime hoặc chạy sai cấu hình. | `HIGH` |
| **OPS-02** | **Hardcoded fallback secrets & credentials ở non-production:** `config.js:39-42` (`root` / `123456`), `jwtHelper.js:13-33` (`dev_local_access_secret_do_not_use_in_prod`), `gemini.js:5` (`"dummy_key"`), `passport.js:28-37` (`"dummy_google_client_id"`). | Dễ che giấu lỗi thiếu `.env` ở môi trường staging/dev và tiềm ẩn rủi ro nếu `NODE_ENV` bị cấu hình nhầm. | `MEDIUM` |

---

## 3. Trạng Thái Khắc Phục Rủi Ro CRITICAL & HIGH (Phase 5 Final Audit)

| ID | Mức độ | Trạng thái | Bằng chứng khắc phục đã xác minh trong codebase |
| :--- | :--- | :--- | :--- |
| **BE-01** | `CRITICAL` | **Đã xử lý** | `BackEnd/src/utils/authTokenValidator.js` trả `{ dbError: true }`; `BackEnd/src/middleware/authMiddleware.js` trả cứng `503 SERVICE_UNAVAILABLE` (Fail-Closed). Đã phủ integration test trong `phase5.security.order.test.js`. |
| **DB-01** | `HIGH` | **Đã xử lý** | Đã bổ sung migration `20261204000002-phase2-soft-delete-and-inventory-logs.js` và bật `paranoid: true` trên 6 models cốt lõi (`user.js`, `product.js`, `productvariant.js`, `category.js`, `brand.js`, `voucher.js`). |
| **BE-02** | `HIGH` | **Đã xử lý** | Chuẩn hóa Response Envelope `{ success, data, meta }` / `{ success: false, error: { code, details } }` qua `sendSuccess`, `sendError`, `handleResponse`, `handleError` trong `BackEnd/src/utils/controllerHelper.js`. |
| **BE-03** | `HIGH` | **Đã xử lý** | Backend trả mã lỗi `error.code` (`UPPER_SNAKE_CASE`) qua `AppError` / `ServiceResult`; Frontend dịch đồng bộ qua `i18next` (`FrontEnd/src/locales/{vi,en}/errors.json`) và kiểm tra bằng `npm run i18n:check`. |
| **FE-01** | `HIGH` | **Đã xử lý** | Chuẩn hóa Server State qua `@tanstack/react-query` (`FrontEnd/src/features/`), loại bỏ fetch thủ công rời rạc. |
| **FE-02** | `HIGH` | **Đã xử lý** | Đồng bộ filter/search/pagination lên URL bằng `useSearchParams` (`useProductList.js`, `useAdminCrud.js`, `useProductVariants.js`, ...). |
| **OPS-01** | `HIGH` | **Đã xử lý** | Bổ sung Zod `.env` Fail-Fast schema trong `BackEnd/src/config/env.js`, nạp ngay đầu `BackEnd/src/app.js` và từ chối weak secrets ở production/staging. |
