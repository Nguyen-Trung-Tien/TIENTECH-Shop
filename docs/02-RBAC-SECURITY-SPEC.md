# 02. Đặc Tả Phân Quyền & Kiến Trúc Bảo Mật (RBAC & Security Spec)

> **Mục tiêu:** Chuẩn hóa ma trận phân quyền 3 vai trò (`customer`, `admin`, `root`), khắc phục lỗ hổng **Fail-Open** trong `authMiddleware`, tập trung hóa chống **IDOR**, và chuẩn hóa validation `.env` lúc khởi động.

---

## 1. Ma Trận Phân Quyền RBAC (Role-Based Access Control)

Quy ước quyền:
- `CRUD`: Create, Read, Update, Delete toàn hệ thống.
- `OWN`: Chỉ thao tác trên tài nguyên thuộc `userId === req.user.id` (`OWN_ONLY`).
- `READ_PUB`: Đọc dữ liệu công khai (active, chưa xóa mềm).
- `—`: Không có quyền truy cập.

| Tài nguyên (Resource) | Guest (Unauthenticated) | `customer` | `admin` | `root` |
| :--- | :--- | :--- | :--- | :--- |
| **Products / Variants / Categories / Brands** | `READ_PUB` | `READ_PUB` | `CRUD` (Soft Delete) | `CRUD` (Soft Delete + Hard Purge) |
| **Vouchers** | `READ_PUB` (public active) | `READ_PUB` + Validate/Apply | `CRUD` (Soft Delete) | `CRUD` |
| **Cart & CartItems** | LocalStorage Guest | `OWN` (CRUD) | `OWN` | `OWN` |
| **UserAddresses** | — | `OWN` (CRUD) | `OWN` | `OWN` |
| **Orders & OrderItems** | — | `CREATE`, `READ (OWN)`, `CANCEL/RETURN (OWN)` | `READ`, `UPDATE_STATUS`, `REFUND` | `CRUD` |
| **Payments / VNPay / PayPal** | VNPay IPN (chữ ký HMAC) | `CREATE (OWN)`, `READ (OWN)` | `READ`, `REFUND` | `READ`, `REFUND` |
| **Reviews & ReviewReplies** | `READ_PUB` | `CREATE`, `UPDATE/DELETE (OWN)`, `LIKE` | `READ`, `REPLY`, `HIDE/DELETE` | `CRUD` |
| **Wishlists & ProductAlerts** | — | `OWN` (CRUD) | `OWN` | `OWN` |
| **SupportTickets (Contact) & LiveChat** | `CREATE` (Contact form) | `CREATE`, `READ/REPLY (OWN)` | `READ`, `REPLY`, `CLOSE` | `CRUD` |
| **WarrantyRecords & TradeInRequests** | `READ_PUB` (Lookup masked) | `CREATE (OWN)`, `READ (OWN)` | `READ`, `APPROVE/CLAIM` | `CRUD` |
| **Notifications** | — | `READ/UPDATE/DELETE (OWN)` | `READ/UPDATE/DELETE (OWN)` + Broadcast | `CRUD` |
| **Users Management** | — | `READ/UPDATE (OWN Profile)` | `READ`, `LOCK/UNLOCK (customer)` | `CRUD` + `CHANGE_ROLE (admin/customer)` |
| **SystemSettings & AuditLogs** | `READ_PUB` (public theme/banner) | `READ_PUB` | `READ` (Settings), `READ` (AuditLogs) | `READ/UPDATE` (Sensitive Settings) |

---

## 2. Kiến Trúc Xác Thực & Middleware Backend

### 2.1. Luồng Xác Thực JWT (`HttpOnly` Cookie + `XSRF-TOKEN` + Rotation)
```mermaid
sequenceDiagram
    autonumber
    participant C as FrontEnd (Axios)
    participant E as Express Middleware
    participant R as Redis (Blacklist & Cache)
    participant DB as MySQL (Users)

    C->>E: Request + Cookies(accessToken, XSRF-TOKEN) + Header(X-XSRF-TOKEN)
    E->>E: Double-Submit CSRF Check (timingSafeEqual)
    E->>E: Verify JWT Signature (HS256, iss, aud)
    E->>R: Check Blacklist Key (bl:token:<hash>)
    alt Token bị thu hồi trong Blacklist
        R-->>E: Hit
        E-->>C: 401 AUTH_TOKEN_REVOKED
    end
    E->>R: Get cached userStatus (role, isActive, tokenVersion)
    alt Cache Miss
        E->>DB: SELECT id, role, isActive, tokenVersion FROM Users
        alt DB Lỗi kết nối / Timeout (FIX FAIL-OPEN)
            DB-->>E: Error
            E-->>C: 503 AUTH_SERVICE_UNAVAILABLE (Chặn tuyệt đối!)
        end
    end
    E->>E: Check isActive === true && decoded.ver === userStatus.tokenVersion
    E->>E: checkResourceOwnership (nếu route có resource param)
    E-->>C: Cho phép vào Controller
```

### 2.2. Khắc Phục Lỗ Hổng Fail-Open (`authTokenValidator.js` & `authMiddleware.js`)
- **Hiện trạng lỗi:** `BackEnd/src/utils/authTokenValidator.js:26-29` trả `{ dbError: true, userStatus: null }`, khiến `authMiddleware.js:64-101` bỏ qua kiểm tra `isActive` và `tokenVersion`.
- **Đặc tả sửa lỗi bắt buộc:**
  - Nếu `dbError === true`, `authenticateToken` **bắt buộc từ chối request** với HTTP `503` (`error.code = "SERVICE_UNAVAILABLE"`), tuyệt đối không gán `req.user`.
  - Khi `POST /user/refresh-token` chạy, bắt buộc thực hiện **Refresh Token Rotation**: thu hồi refresh token cũ (blacklist + cập nhật session/tokenVersion) và phát cặp cookie mới.

### 2.3. Chuẩn Hóa Middleware Pipeline Trên Express Router
Thứ tự gắn middleware bắt buộc trên mỗi route:
1. `rateLimiter` (chuyên biệt theo nhóm hành động).
2. `authenticateToken` (kiểm tra JWT + Blacklist + `isActive` + `tokenVersion`).
3. `authorizeRoles(...allowedRoles)` (`root` kế thừa quyền `admin`, nhưng route `root`-only như đổi role/system setting nhạy cảm phải ghi rõ `authorizeRoles("root")`).
4. `validate(zodSchema)` (validate `params`, `query`, `body` — phủ 100% route kể cả `AttributeRouter`, `AddressRouter`, `OrderRouter`).
5. `checkResourceOwnership(model, paramKey, ownerField)` — middleware dùng chung chặn cứng **IDOR**:
   - Nếu `req.user.role` thuộc `["admin", "root"]` (khi cấu hình `allowAdminBypass: true`) → cho qua.
   - Ngược lại, truy vấn bản ghi theo `req.params[paramKey]` và xác minh `String(record[ownerField]) === String(req.user.id)`. Nếu không khớp → trả `403 FORBIDDEN_RESOURCE_ACCESS` (hoặc `404` để tránh resource enumeration với dữ liệu nhạy cảm).
6. `idempotencyGuard({ required: true })` cho các mutation tài chính (`POST /order/create-new-order`, `POST /payment/*`, `POST /vnpay/*`).

---

## 3. Hardening Bảo Mật Tầng Express & `.env`

### 3.1. Helmet, CORS & Rate Limiting
- **Helmet (`src/app.js`):** Duy trì `frameguard: deny`, `objectSrc: 'none'`, `hsts` (production), `X-XSS-Protection: 0`, `Permissions-Policy`.
- **CORS (`src/config/corsConfig.js`):** Chỉ cho phép các origin trong whitelist (`FRONTEND_URL`, `localhost:5173` ở dev); từ chối mọi origin lạ (`callback(null, false)`).
- **Rate Limiter (`src/middleware/rateLimiter.js`):**
  - Siết chặt các endpoint nhạy cảm: `/user/login`, `/user/register`, `/user/verify-otp` (`5–10 req / 15 phút / IP+email`).
  - `/order/create-new-order`, `/payment/*`, `/vnpay/*` (`15–30 req / 15 phút / userId`).
  - **Bổ sung mới:** Gắn `adminMutationLimiter` cho toàn bộ `AdminRouter.js` và `cartMutationLimiter` cho `CartRouter.js`, `CartItemRouter.js`, `AddressRouter.js` (hiện đang thiếu).

### 3.2. Validate 100% Biến Môi Trường `.env` Bằng Zod (Fail-Fast)
Tạo `BackEnd/src/config/env.js` chạy đầu tiên trong `server.js` (trước khi import DB/Redis/Passport):
- **Production:** Bắt buộc `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_ACCESS_SECRET` (min 32 chars), `JWT_REFRESH_SECRET` (min 32 chars), `FRONTEND_URL`, `REDIS_URL`. Nếu thiếu bất kỳ biến nào → `logger.fatal` và `process.exit(1)`.
- **Xóa bỏ hardcoded fallback nguy hiểm:** Không dùng `"dummy_key"` (`gemini.js`), `"dummy_google_client_id"` (`passport.js`), hay `"123456"` (`config.js`) ở môi trường staging/production; chỉ cho phép cấu hình tường minh qua `.env.test` / `.env.development`.

---

## 4. Đặc Tả Phân Quyền Frontend (`<RoleGate>`)

- Tạo component `FrontEnd/src/components/shared/RoleGate.jsx`:
  ```jsx
  <RoleGate allowedRoles={["admin", "root"]} fallback={null}>
    <AdminActionToolbar />
  </RoleGate>
  ```
- **Nguyên tắc vàng:** `<RoleGate>` và `<PrivateRoute>` chỉ phục vụ **ẩn/hiện giao diện và điều hướng UX**. Mọi hành động gọi API đều phải được Backend kiểm chứng lại qua `authenticateToken`, `authorizeRoles`, và `checkResourceOwnership`.
