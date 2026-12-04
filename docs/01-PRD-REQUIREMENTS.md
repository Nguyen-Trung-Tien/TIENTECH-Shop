# 01. Đặc Tả Yêu Cầu Sản Phẩm (PRD — Functional & Non-Functional Requirements)

> **Mục tiêu:** Chuẩn hóa toàn bộ yêu cầu nghiệp vụ cho các module hiện có của **TIENTECH-Shop** và định nghĩa tiêu chí nghiệm thu đo lường được trước khi refactor.

---

## 1. Phạm Vi Các Module Chức Năng (Functional Requirements)

| Module | Routes Backend liên quan | Pages Frontend liên quan |
| :--- | :--- | :--- |
| **1. Auth & Profile** | `/api/v1/user/*`, `/api/v1/address/*` | `LoginPage`, `RegisterPage`, `VerifyEmail`, `OTPVerification`, `Profile`, `AddressManager` |
| **2. Catalog & Compare** | `/api/v1/product/*`, `/api/v1/variant/*`, `/api/v1/category/*`, `/api/v1/brand/*`, `/api/v1/attribute/*` | `HomePage`, `ProductListPage`, `ProductDetailPage`, `Compare` |
| **3. Cart, Voucher & Loyalty** | `/api/v1/cart/*`, `/api/v1/cartItem/*`, `/api/v1/voucher/*` | `CartPage`, `CheckoutPage` |
| **4. Checkout, Order & Payment** | `/api/v1/order/*`, `/api/v1/order-item/*`, `/api/v1/payment/*`, `/api/v1/vnpay/*` | `CheckoutPage`, `CheckoutSuccess`, `CheckoutFailed`, `OrderPage`, `OrderDetail`, `OrderTrackingPage` |
| **5. Inventory & Alerts** | `/api/v1/alerts/*`, `inventoryCron.js` | `ProductDetailPage` (Price/Stock Alert) |
| **6. Engagement & After-Sales** | `/api/v1/review/*`, `/api/v1/wishlist/*`, `/api/v1/warranty/*`, `/api/v1/trade-in/*`, `/api/v1/contact/*`, `/api/v1/live-chat/*` | `WishlistPage`, `WarrantyLookup`, `TradeIn`, `SupportTicketsPage`, `LiveChat` |
| **7. Admin Operations** | `/api/v1/admin/*`, `/api/v1/system-settings/*` | `Admin/Dashboard`, `ProductManage`, `OrderManage`, `UserManage`, `VoucherManage`, `Revenue`, `SystemSettingsPage` |

---

## 2. Chi Tiết Nghiệp Vụ Từng Module Cốt Lõi

### 2.1. Module Auth, Session & Profile
- **User Story:** *As a Customer, I want to register, verify email/OTP, log in via Email/Google OAuth, and manage my shipping addresses securely so that my personal data and orders are protected.*
- **Business Rules:**
  - Mật khẩu băm bằng `bcryptjs`, JWT lưu trong `HttpOnly` cookie (`accessToken` 15 phút, `refreshToken` 7 ngày) kèm `XSRF-TOKEN` double-submit cookie.
  - Mọi thay đổi mật khẩu hoặc khóa tài khoản phải tăng `user.tokenVersion` để vô hiệu hóa tức thì toàn bộ phiên cũ.
  - Tài khoản bị khóa (`isActive === false`) không thể gọi API và nhận mã `AUTH_ACCOUNT_LOCKED` (FE hiển thị `AccountLockedModal`).
- **Edge Cases:**
  - DB mất kết nối tạm thời khi kiểm tra `tokenVersion`: Hệ thống **bắt buộc Fail-Closed** (trả `503 SERVICE_UNAVAILABLE` hoặc `401`), tuyệt đối không cho lọt request.
  - User mở nhiều tab cùng lúc và `accessToken` hết hạn: Chỉ 1 request gọi `/user/refresh-token`, các request còn lại chờ qua `BroadcastChannel` + hàng đợi.
- **Acceptance Criteria (Given/When/Then):**
  - **Given** user đã đổi mật khẩu, **When** dùng `accessToken` cũ ở thiết bị khác, **Then** API trả về HTTP `401` với `error.code = "AUTH_TOKEN_REVOKED"`.

### 2.2. Module Catalog, Product Variants & Soft Delete
- **User Story:** *As a Shopper, I want to filter products by category, brand, price range, and specs (RAM/ROM/OS/Screen/Battery), and compare variants so that I can find the right device.*
- **Business Rules:**
  - Giá hiển thị ưu tiên: `flashSalePrice` (nếu `isFlashSale === true` và còn hiệu lực) → `salePrice` (của Variant hoặc Product) → `price` / `basePrice`.
  - Áp dụng **Soft Delete (`deleted_at`)** cho `Products`, `ProductVariants`, `Categories`, `Brands`. Sản phẩm đã xóa mềm không xuất hiện trên Catalog công khai nhưng vẫn hiển thị được tên/ảnh lịch sử trong `OrderDetail` đã mua.
  - Toàn bộ bộ lọc, từ khóa tìm kiếm, sắp xếp và số trang (`page`) phải đồng bộ hai chiều với URL Query Params.
- **Edge Cases:**
  - Khách bấm F5 hoặc chia sẻ link trang 3 đang lọc theo Apple + `sort=price_asc`: Trang tải lại đúng kết quả trang 3 với bộ lọc giữ nguyên.
- **Acceptance Criteria:**
  - **Given** Admin xóa mềm một `ProductVariant`, **When** Customer truy vấn danh sách sản phẩm, **Then** biến thể đó không trả về trong catalog nhưng đơn hàng cũ chứa biến thể đó vẫn xem được chi tiết đầy đủ.

### 2.3. Module Cart, Voucher & Loyalty Points
- **User Story:** *As a Customer, I want to manage my cart (both as guest and logged-in user), apply valid vouchers, and redeem loyalty points with accurate price calculation.*
- **Business Rules:**
  - Guest cart lưu ở `localStorage` (`guestCart.js`), tự động merge vào DB Cart khi đăng nhập.
  - Thứ tự tính tiền đơn hàng:
    1. `subtotal = Σ (effectiveUnitPrice * quantity)` (tính từ giá DB hiện hành, **không tin giá từ client gửi lên**).
    2. `voucherDiscount` áp theo `minOrderValue`, `maxDiscount`, `maxUsage`, và `perUserLimit`.
    3. `pointsDiscount` quy đổi từ `user.loyaltyPoints` theo cấu hình `SystemSetting`, không vượt quá `(subtotal - voucherDiscount)`.
    4. `finalTotal = max(0, subtotal - voucherDiscount - pointsDiscount + shippingFee)`.
- **Edge Cases:**
  - **Sản phẩm bị xóa mềm hoặc hết hàng khi đang nằm trong giỏ:** API `POST /cart/validate` và `POST /order/create-new-order` phải phát hiện, đánh dấu item không hợp lệ (`CART_ITEM_UNAVAILABLE` / `INVENTORY_OUT_OF_STOCK`) và chặn checkout cho đến khi khách bỏ hoặc cập nhật số lượng.
- **Acceptance Criteria:**
  - **Given** giỏ hàng có sản phẩm vừa bị Admin xóa mềm, **When** Customer bấm Thanh toán, **Then** Backend trả HTTP `409` với `INVENTORY_ITEM_UNAVAILABLE` và Frontend hiển thị cảnh báo rõ item cần gỡ bỏ.

### 2.4. Module Checkout, Order Lifecycle & Payment (COD / VNPay / PayPal)
- **User Story:** *As a Customer, I want to place orders safely without duplicate charges and track or cancel my order according to its current status.*
- **Business Rules (Order State Machine):**
```mermaid
stateDiagram-v2
    [*] --> pending : Đặt hàng thành công
    pending --> confirmed : Admin xác nhận
    pending --> cancelled : Customer/Admin hủy (hoàn kho + hoàn điểm/voucher)
    confirmed --> processing : Chuẩn bị hàng
    confirmed --> cancel_requested : Customer gửi yêu cầu hủy
    processing --> shipped : Bàn giao vận chuyển
    processing --> cancel_requested : Customer gửi yêu cầu hủy
    shipped --> shipping : Đang giao
    shipped --> cancel_requested : Customer gửi yêu cầu hủy
    shipping --> delivered : Giao thành công
    shipping --> cancel_requested : Customer gửi yêu cầu hủy
    cancel_requested --> cancelled : Admin duyệt hủy (hoàn kho + hoàn tiền)
    cancel_requested --> confirmed : Admin từ chối hủy (khôi phục trạng thái trước)
    delivered --> completed : Customer xác nhận hoặc tự động sau N ngày
    cancelled --> [*]
    completed --> [*]
```
- **Edge Cases:**
  - **Hết hàng ngay lúc bấm thanh toán:** Giao dịch sử dụng `LOCK.UPDATE` kiểm tra `stock >= quantity`; nếu không đủ, rollback toàn bộ transaction và trả `409 INVENTORY_OUT_OF_STOCK`.
  - **Bấm nút đặt hàng 2 lần liên tiếp:** Client gửi bắt buộc header `X-Idempotency-Key` (UUID v4) + disable nút submit; Backend khóa qua `idempotencyMiddleware` + Redis user lock, trả lại kết quả đơn đã tạo thay vì tạo đơn thứ 2.
  - **Hủy đơn đã thanh toán (`paymentStatus === "paid"`):** Khi chuyển sang `cancelled`, hệ thống phải đánh dấu `paymentStatus = "refunded"` / ghi nhận `PaymentRefundService` và hoàn trả tồn kho + `loyaltyPoints` + `VoucherUsage` trong cùng Transaction.
- **Acceptance Criteria:**
  - **Given** tồn kho còn 1 chiếc và 2 khách bấm đặt mua cùng mili-giây, **When** 2 request vào Backend đồng thời, **Then** chỉ 1 đơn thành công (`stock = 0`) và request còn lại nhận `409 INVENTORY_OUT_OF_STOCK` (tuyệt đối không âm kho).

### 2.5. Module Admin Operations, Support, Warranty & Trade-In
- **User Story:** *As an Admin, I want to manage products, orders, users, vouchers, support tickets, live chat, warranties, and trade-in requests with full audit trails and persistent URL filters.*
- **Business Rules:**
  - Mọi thao tác nhạy cảm của Admin (đổi trạng thái đơn, hoàn tiền, khóa user, đổi cấu hình hệ thống, duyệt trả hàng) phải ghi vào `AuditLogs`.
  - Chỉ `root` mới có quyền thay đổi `role` của `admin` khác hoặc sửa các cấu hình bảo mật cấp cao.

---

## 3. Yêu Cầu Phi Chức Năng (Non-Functional Requirements)

| Hạng mục | Chỉ tiêu mục tiêu (Target) | Cách đo lường / Ràng buộc |
| :--- | :--- | :--- |
| **Hiệu năng API** | P95 latency `< 200ms` cho các API đọc catalog/đơn hàng; `< 500ms` cho đặt hàng | Index đầy đủ trên FK & composite filter; không có N+1 query; Redis cache cho settings & auth status. |
| **Hiệu năng Web (Core Web Vitals)** | LCP `< 2.5s`, CLS `< 0.1`, INP `< 200ms` | Lazy load routes, Skeleton Loading cố định kích thước, tối ưu bundle Vite. |
| **Bảo mật (OWASP Top 10)** | 0 lỗ hổng Critical/High (IDOR, XSS, CSRF, SQLi, Broken Auth) | Zod validation 100% input, `checkResourceOwnership`, Fail-Closed Auth, Helmet CSP, Rate Limit toàn diện. |
| **Responsive & Layout** | Tương thích `360px` → `1920px+` (Ultrawide) | **0px scroll ngang** toàn trang, **0 double scroll dọc**, bảng dữ liệu cuộn ngang cục bộ. |
| **Đa ngôn ngữ (i18n)** | Hỗ trợ `vi` ↔ `en` 100% UI & thông báo lỗi | Tiền tệ gốc VND format theo locale (`vi-VN` / `en-US`); script CI kiểm tra lệch key giữa `vi.json` & `en.json`. |
| **Accessibility (WCAG 2.1 AA)** | Focus trap chuẩn trên Modal/Drawer, contrast tối thiểu `4.5:1` | Hỗ trợ điều hướng bàn phím (`Esc`, `Tab`), `aria-label` đầy đủ trên nút icon, tôn trọng `prefers-reduced-motion`. |
