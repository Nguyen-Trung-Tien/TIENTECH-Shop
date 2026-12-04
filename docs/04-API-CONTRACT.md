# 04. Đặc Tả Hợp Đồng API & Mã Lỗi i18n (API Contract)

> **Chiến lược chuyển đổi:** Nâng cấp trực tiếp trên `/api/v1/*` theo từng Phase đồng bộ FE + BE (kèm adapter tạm trong `FrontEnd/src/utils/axiosClient.js`). Xóa bỏ hoàn toàn `ServiceResult { errCode, errMessage }` và 22+ điểm trả `res.json()` thô.

---

## 1. Response Envelope Thống Nhất

Mọi endpoint Express (trừ webhook raw bên thứ 3 nếu có quy định riêng như VNPay IPN `{ RspCode, Message }`) bắt buộc đi qua `handleResponse` / `handleError` chuẩn mới:

### 1.1. Thành Công (2xx)
```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 145,
    "totalPages": 8,
    "requestId": "req_01JXYZ..."
  }
}
```
*(Với endpoint không phân trang, `meta` chỉ chứa `{ "requestId": "..." }`.)*

### 1.2. Thất Bại (4xx / 5xx)
```json
{
  "success": false,
  "error": {
    "code": "INVENTORY_OUT_OF_STOCK",
    "details": [
      { "field": "items[0].quantity", "issue": "EXCEEDS_AVAILABLE_STOCK", "available": 1 }
    ]
  },
  "meta": {
    "requestId": "req_01JXYZ..."
  }
}
```
> **Quy tắc i18n Error Code:** Backend **tuyệt đối không trả chuỗi thông báo lỗi tiếng Việt/Anh cứng** để hiển thị UI. Backend chỉ trả `error.code` (UPPER_SNAKE_CASE) và `error.details` có cấu trúc; Frontend tự ánh xạ sang `t(\`errors.\${code}\`)`.

---

## 2. Catalog Mã Lỗi Chuẩn Hóa (Error Code Catalog)

| `error.code` | HTTP Status | Ngữ cảnh phát sinh |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | `400` | Dữ liệu `body`/`query`/`params` không qua được Zod schema. |
| `IDEMPOTENCY_KEY_REQUIRED` | `400` | Thiếu header `X-Idempotency-Key` trên API tạo đơn / thanh toán. |
| `IDEMPOTENCY_CONFLICT` | `409` | Request trùng `X-Idempotency-Key` đang được xử lý đồng thời. |
| `AUTH_INVALID_CREDENTIALS` | `401` | Sai email hoặc mật khẩu khi đăng nhập. |
| `AUTH_TOKEN_EXPIRED` | `401` | `accessToken` hết hạn (FE kích hoạt luồng refresh). |
| `AUTH_TOKEN_REVOKED` | `401` | Token nằm trong Redis Blacklist hoặc lệch `tokenVersion`. |
| `AUTH_EMAIL_NOT_VERIFIED` | `403` | Tài khoản chưa xác thực email/OTP. |
| `AUTH_ACCOUNT_LOCKED` | `403` | Tài khoản bị khóa (`isActive === false`). |
| `CSRF_TOKEN_INVALID` | `403` | Thiếu hoặc sai `X-XSRF-TOKEN` double-submit cookie. |
| `FORBIDDEN_ROLE` | `403` | Role hiện tại không được phép gọi endpoint. |
| `FORBIDDEN_RESOURCE_ACCESS` | `403` | Vi phạm sở hữu tài nguyên (IDOR guard). |
| `RESOURCE_NOT_FOUND` | `404` | Không tìm thấy bản ghi (hoặc đã bị xóa mềm `deleted_at IS NOT NULL`). |
| `INVENTORY_OUT_OF_STOCK` | `409` | Số lượng đặt vượt quá `stock` hiện có trong khóa `LOCK.UPDATE`. |
| `INVENTORY_ITEM_UNAVAILABLE` | `409` | Sản phẩm/biến thể đã ngừng bán hoặc xóa mềm khi checkout. |
| `ORDER_INVALID_TRANSITION` | `409` | Chuyển trạng thái đơn hàng không hợp lệ theo State Machine. |
| `ORDER_ALREADY_CANCELLED` | `409` | Đơn hàng đã hủy trước đó. |
| `VOUCHER_INVALID_OR_EXPIRED` | `422` | Voucher không tồn tại, hết hạn hoặc chưa đạt `minOrderValue`. |
| `VOUCHER_USAGE_EXCEEDED` | `409` | Voucher đã hết lượt sử dụng toàn hệ thống hoặc theo user. |
| `PAYMENT_SIGNATURE_INVALID` | `400` | Sai chữ ký HMAC `vnp_SecureHash` hoặc PayPal verification thất bại. |
| `PAYMENT_AMOUNT_MISMATCH` | `409` | Số tiền thanh toán webhook không khớp `order.totalPrice`. |
| `RATE_LIMIT_EXCEEDED` | `429` | Vượt ngưỡng `express-rate-limit`. |
| `SERVICE_UNAVAILABLE` | `503` | Lỗi kết nối DB/Redis tạm thời (kể cả Fail-Closed Auth). |
| `INTERNAL_SERVER_ERROR` | `500` | Lỗi hệ thống không xác định (ẩn stack trace ở production). |

---

## 3. Chuẩn Query & Header Dùng Chung

### 3.1. Phân trang, Tìm kiếm, Lọc & Sắp xếp (`GET` danh sách)
- `page` (int, default `1`, min `1`)
- `limit` (int, default `20`, max `100`)
- `search` (string, trim, max `100`)
- `sortBy` (enum whitelist theo từng resource, VD: `createdAt`, `basePrice`, `sold`)
- `sortOrder` (`asc` | `desc`, default `desc`)
- Các filter domain cụ thể (VD: `categoryId`, `brandId`, `minPrice`, `maxPrice`, `status`, `isFlashSale`).

### 3.2. Idempotency Header
- Bắt buộc gửi `X-Idempotency-Key: <UUID v4>` trên các endpoint:
  - `POST /api/v1/order/create-new-order`
  - `POST /api/v1/payment/create-payment`
  - `POST /api/v1/payment/paypal/create-order`
  - `POST /api/v1/payment/paypal/capture-order`
  - `POST /api/v1/vnpay/create-vnpay-payment`

---

## 4. Đặc Tả Endpoints Theo Module (`/api/v1/*`)

| Module & Base Path | Endpoints chính | Role | Ghi chú chuẩn hóa (Zod / IDOR / Idempotency) |
| :--- | :--- | :--- | :--- |
| **User & Auth** (`/user`) | `POST /register`, `/login`, `/refresh-token`, `/logout`, `/verify-email`, `GET /get-me`, `PUT /update-profile` | Public / Auth | Siết `loginAuthLimiter`, Rotate Refresh Token, trả `error.code`. |
| **Address** (`/address`) | `GET /get-all`, `POST /create`, `PUT /update/:addressId`, `DELETE /delete-address/:addressId`, `PATCH /set-default/:addressId` | Auth (`OWN`) | **Bổ sung `validate(addressIdParamSchema)`** cho `DELETE` + `checkResourceOwnership`. |
| **Product & Catalog** (`/product`, `/variant`, `/category`, `/brand`, `/attribute`) | `GET /get-all`, `GET /detail/:slug`, `POST /create`, `PUT /update/:id`, `DELETE /delete/:id` | Public (GET) / `admin` (Write) | **Bổ sung `validate()`** cho `AttributeRouter`, chỉ trả bản ghi `deleted_at IS NULL`. |
| **Cart & CartItem** (`/cart`, `/cartItem`) | `GET /`, `POST /validate`, `POST /add`, `PUT /update/:id`, `DELETE /remove/:id` | Auth (`OWN`) | Bổ sung `cartMutationLimiter`, `validate()`, kiểm tra `deleted_at IS NULL` & `stock`. |
| **Voucher** (`/voucher`) | `GET /public`, `POST /check`, `GET /admin/all`, `POST /create`, `PUT /:id`, `DELETE /:id` | Public / Auth / `admin` | `POST /check` giữ `voucherCheckLimiter`, trả `VOUCHER_*` codes. |
| **Order & OrderItem** (`/order`, `/order-item`) | `POST /create-new-order`, `GET /my-orders`, `GET /get-order/:id`, `PATCH /cancel/:id`, `PATCH /admin/status/:id`, `POST /order-item/:id/return` | Auth (`OWN`) / `admin` | **Bắt buộc `X-Idempotency-Key`** khi tạo đơn; gắn `validate()` cho `GET /get-order/:id`; thống nhất envelope thay vì raw `res.json` ở `OrderController`. |
| **Payment & VNPay** (`/payment`, `/vnpay`) | `POST /create-payment`, `POST /paypal/*`, `POST /create-vnpay-payment`, `GET /vnpay-return`, `GET /vnpay-ipn`, `POST /refund/:orderId` | Auth (`OWN`) / `admin` / VNPay | Chuẩn hóa `VNpay.js` sang `handleResponse` (trừ `/vnpay-ipn` giữ `{ RspCode, Message }` theo chuẩn VNPay). |
| **Review, Wishlist, Alerts** (`/review`, `/wishlist`, `/alerts`) | `GET /product/:productId`, `POST /create`, `PUT /:id`, `DELETE /:id`, `POST /toggle` | Public (GET) / Auth (`OWN`) | Loại bỏ 4 `res.json()` thô ở `ReviewController.js` & 2 ở `WishlistController.js`. |
| **After-Sales & Support** (`/contact`, `/warranty`, `/trade-in`, `/live-chat`) | `GET /my-tickets`, `POST /create`, `GET /lookup/:serial`, `POST /register`, `POST /:id/claim` | Public / Auth (`OWN`) / `admin` | Giữ `maskPhone` cho `GET /warranty/lookup/:serial`; gắn `checkResourceOwnership`. |
| **Admin & System** (`/admin`, `/system-settings`, `/notification`, `/chat`) | `GET /dashboard`, `GET /revenue`, `GET /audit-logs`, `PUT /system-settings`, `POST /chat/*` | `admin` / `root` | Gắn `adminMutationLimiter` cho `AdminRouter`; giới hạn `root` cho SystemSettings bảo mật & đổi role Admin. |
