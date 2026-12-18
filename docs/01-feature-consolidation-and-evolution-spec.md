# 01. Feature Consolidation & Evolution Spec

> **Nguyên tắc:** `EVOLVE_AND_OPTIMIZE` — Không đập đi xây lại các luồng đang chạy ổn định; hợp nhất phần phân tán, nâng cấp phần thiếu chuẩn, và loại bỏ triệt để code trùng lặp.

---

## 1. Ma Trận Phân Loại Module (5 Nhóm)

| Nhóm Module | Thành phần hiện có (`BackEnd/` & `FrontEnd/`) | Phân loại | Định hướng xử lý chi tiết |
| :--- | :--- | :--- | :--- |
| **Auth / OAuth / OTP / 2FA** | `UserRouter`, `UserController`, `passport.js`, `authMiddleware.js`, `LoginPage`, `RegisterPage`, `OTPVerification`, `VerifyEmail`, `AdminLogin` | `KEEP` + `UPGRADE` | Giữ nguyên HttpOnly Cookie + CSRF double-submit + Fail-Closed `503` + Refresh Rotation. Nâng cấp `AdminLogin` bỏ `useEffect` thừa, đồng bộ i18n & error codes. |
| **Catalog (Product / Variant / Brand / Category / Attribute)** | `ProductRouter`, `ProductVariantRouter`, `BrandRouter`, `CategoryRouter`, `AttributeRouter`, `ProductListPage`, `ProductDetailPage`, `ProductManage` | `KEEP` + `UPGRADE` | Giữ kiến trúc `paranoid: true` + `active_flag`. Nâng cấp `AttributeRouter` (bổ sung `authenticateToken` + `authorizeRoles('admin','root')` cho mutation), tối ưu `ProductManage` hooks. |
| **Cart / Voucher / FlashSale** | `CartRouter`, `CartItemRouter`, `VoucherRouter`, `FlashSale`, `CartPage`, `cartSlice.js` | `KEEP` | Giữ cơ chế guest cart + server cart sync, kiểm tra `INVENTORY_ITEM_UNAVAILABLE` khi SP bị xóa mềm. |
| **Checkout (VNPay / PayPal / COD)** | `OrderRouter`, `PaymentRouter`, `VNpayRouter`, `OrderCreationUseCase`, `CheckoutPage`, `CheckoutSuccess`, `CheckoutFailed` | `KEEP` + `UPGRADE` | Giữ transaction + `LOCK.UPDATE` + `X-Idempotency-Key`. Nâng cấp `VNpay.js` tách rõ IPN webhook (`{ RspCode, Message }`) vs client endpoints (Envelope chuẩn). |
| **Reviews & Wishlist** | `ReviewRouter`, `ReviewReplyRouter`, `WishlistRouter`, `ReviewComponent`, `WishlistPage`, `ReviewPage` (Admin) | `UPGRADE` | Bổ sung `checkResourceOwnership` cho sửa/xóa review & wishlist; chuyển toàn bộ fetch sang TanStack Query (`useSearchParams` sync). |
| **AI Ecosystem (Omni-Chatbot, Phong Thủy, Visual Search, Price Predictor, AI Insights)** | `ChatRouter`, `chatController`, `fengShuiChatController`, `visualSearchController`, `pricePredictorController`, `ChatBot`, `FortuneProducts`, `PricePredictionModal`, `AIInsightsWidget` | **`MERGE`** | **Hợp nhất thành AI Suite thống nhất** (`services/ai/` + `features/ai/`): dùng chung `sendSuccess`/`sendError`, `aiApiLimiter`, Redis cost-guard/token-budget, và TanStack Query ở FE (xóa `useEffect` fetch trong `AIInsightsWidget`). |
| **After-Sales & Support (Trade-In, Warranty, Price/Stock Alert, Contact, LiveChat)** | `TradeInRouter`, `WarrantyRouter`, `AlertRouter`, `ContactRouter`, `LiveChatRouter`, `features/{trade-in,warranty,alerts,live-chat}`, `LiveChatConsole.tsx` | **`UPGRADE`** | Bổ sung `checkResourceOwnership` trên mọi route cá nhân; chuyển `LiveChatConsole.tsx` sang TanStack Query + Socket.IO event handler sạch; đồng bộ Glassmorphic tokens & i18n. |
| **Admin Dashboard, Revenue & Ctrl+K** | `AdminRouter`, `AdminLayout`, `Dashboard`, `Revenue`, `RevenueForecastWidget`, `CommandPaletteModal` (`cmdk`) | `UPGRADE` | Gỡ `useEffect` fetch trong `Revenue.jsx`, `RevenueForecastWidget.jsx`, `useAdminOrders.js`; thống nhất Glassmorphic Bento cards & `h-dvh`. |
| **Duplicate / Dead Code** | Raw `res.json()` trong 5 controllers, `useEffect` fetch thủ công rời rạc, modal/table tự chế ngoài `components/shared/` | **`DEPRECATE_REMOVE`** | Loại bỏ hoàn toàn sau khi chuyển sang `sendSuccess`/`sendError`, TanStack Query, và `DataTable`/`Modal` chuẩn. |

---

## 2. Xung Đột Đã Phát Hiện & Quy Tắc Tách State

### 2.1. Xung đột Code Cũ vs Mới
1. **Redux vs TanStack Query:** `FrontEnd/src/redux/store.js` lưu `user`, `cart`, `checkout`, `compare`. Một số màn hình Admin & User vẫn fetch dữ liệu server bằng `useEffect` + `useState` cục bộ (VD: `AIInsightsWidget.jsx`, `RevenueForecastWidget.jsx`, `LiveChatConsole.tsx`, `useAdminOrders.js`, `Revenue.jsx`) gây lệch cache khi mutation xảy ra.
   - **Quy tắc chốt:** **Server State = 100% `@tanstack/react-query`**. **Client UI/Session State = Redux Toolkit** (`user` profile/auth flag, `cart` guest/sync state, `checkout` step draft, `compare` list) + React Context (`Theme`, `Dialog`). Cấm lưu danh sách sản phẩm/đơn hàng/thống kê từ API vào Redux.
2. **Socket.IO Events (`BackEnd/src/server.js` & services):** Hiện có 2 quy ước đặt tên event (`new_order`, `order_status_updated`, `notification` vs `chat:new_handoff`, `chat:message`, `chat:closed`).
   - **Quy tắc chốt:** Giữ nguyên tên event hiện tại để không phá vỡ client đang chạy (backward-compatible), nhưng tập trung listener ở custom hook/provider và **invalidate `queryKeys` của TanStack Query** thay vì tự `setState` thủ công.
3. **Envelope & Error Handling:** 5 controllers (`chatController`, `pricePredictorController`, `visualSearchController`, `NotificationController`, `VNpay`) vẫn trả raw JSON `{ errCode, errMessage }`.
   - **Quy tắc chốt:** Hợp nhất về `sendSuccess` / `sendError` với `error.code` (`UPPER_SNAKE_CASE`), ngoại trừ `VNpay IPN` theo chuẩn cổng thanh toán.

---

## 3. Regression Acceptance Criteria (Tiêu Chí Nghiệm Thu Hồi Quy)

1. **Luồng Mua Hàng (Storefront):**
   - Guest thêm vào giỏ -> đăng nhập -> merge giỏ hàng không mất item, không sai giá.
   - Áp dụng Voucher hợp lệ/hết hạn/chưa tới giờ -> trả đúng `error.code` (`VOUCHER_*`), hiển thị đúng cả `vi` và `en`.
   - Checkout COD / VNPay / PayPal gửi kèm `X-Idempotency-Key` (UUID v4): click đúp không tạo 2 đơn; đặt đồng thời chiếc cuối cùng -> 1 thành công, 1 nhận `409 INVENTORY_OUT_OF_STOCK`.
   - Sản phẩm bị Admin xóa mềm khi đang nằm trong giỏ -> Checkout bị chặn với `409 INVENTORY_ITEM_UNAVAILABLE`.
2. **Luồng Quản Trị (Admin):**
   - `Ctrl+K` (`CommandPaletteModal`) tìm nhanh đơn hàng/sản phẩm/người dùng hoạt động mượt ở cả Light & Dark mode.
   - Cập nhật trạng thái đơn hàng -> tự động invalidate cache danh sách đơn & dashboard KPI, phát Socket.IO `order_status_updated` về user.
   - Bấm F5 ở mọi trang danh sách (`ProductManage`, `OrderManage`, `UserManage`, `ProductListPage`, `OrderPage`) giữ nguyên `page`, `tab`, `search`, `sort`.
