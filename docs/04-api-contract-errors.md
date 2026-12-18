# 04. API Contract & Error Code Catalog

> **Quy tắc bất biến:** BackEnd chỉ trả `error.code` (`UPPER_SNAKE_CASE`) và `error.details` có cấu trúc. Cấm tuyệt đối hardcode chuỗi lỗi tiếng Việt/Anh để hiển thị UI. FrontEnd dịch 100% qua `i18next` (`FrontEnd/src/locales/{vi,en}/errors.json`).

---

## 1. Chuẩn Response Envelope (100% Endpoints)

### 1.1. Thành công (`2xx`)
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
*(Endpoint không phân trang: `meta` chỉ chứa `{ "requestId": "..." }`.)*

### 1.2. Thất bại (`4xx` / `5xx`)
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

### 1.3. Kiểm Toán Các Điểm Chưa Đạt Chuẩn Envelope (Cần Sửa Ở Phase 1)
Qua quét toàn bộ `BackEnd/src/controllers/`, phát hiện **5 controllers** vẫn gọi `res.status(...).json(...)` thô thay vì `sendSuccess` / `sendError` trong `BackEnd/src/utils/controllerHelper.js`:
1. `chatController.js` (line 13): `res.status(400).json(...)` -> chuyển sang `sendError` + `VALIDATION_ERROR`.
2. `pricePredictorController.js` (lines 10, 13, 16): trả raw `result` (`errCode`) -> chuyển sang `sendSuccess` / `sendError`.
3. `visualSearchController.js` (lines 10, 13, 16): trả raw `result` (`errCode`) -> chuyển sang `sendSuccess` / `sendError`.
4. `NotificationController.js` (lines 71, 81): trả raw `res.status(403/400).json(...)` -> chuyển sang `sendError`.
5. `VNpay.js` (lines 4, 60, 62):
   - **Ngoại lệ duy nhất được phép:** Webhook IPN (`vnpayIpn`) bắt buộc giữ nguyên `{ RspCode, Message }` theo đặc tả cổng VNPay.
   - Các endpoint client-facing trong `VNpay.js` (tạo URL thanh toán, kiểm tra kết quả) **bắt buộc** chuyển về Envelope chuẩn.

---

## 2. Error Code Catalog (`UPPER_SNAKE_CASE`) & Mapping `i18next`

Đã đồng bộ với `FrontEnd/src/locales/{vi,en}/errors.json` (50+ mã chuẩn). Bổ sung thêm nhóm mã cho AI Suite & After-Sales ở Phase 1:

| HTTP Status | Error Code | Nhóm nghiệp vụ | Ghi chú sử dụng |
| :--- | :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR`, `BAD_REQUEST`, `IDEMPOTENCY_KEY_REQUIRED` | Input & Protocol | Kèm `error.details` từ Zod schema. |
| `401` | `UNAUTHORIZED`, `AUTH_INVALID_CREDENTIALS`, `AUTH_TOKEN_EXPIRED`, `AUTH_TOKEN_REVOKED`, `AUTH_EMAIL_NOT_VERIFIED` | Authentication | Refresh rotation thu hồi token cũ -> `AUTH_TOKEN_REVOKED`. |
| `403` | `FORBIDDEN_ROLE`, `FORBIDDEN_RESOURCE_ACCESS`, `CSRF_TOKEN_INVALID`, `AUTH_ACCOUNT_LOCKED`, `ACCOUNT_TEMPORARILY_LOCKED` | RBAC & IDOR | `checkResourceOwnership` trả `FORBIDDEN_RESOURCE_ACCESS`. |
| `404` | `RESOURCE_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `NOT_FOUND` | Resource | Không lộ thông tin tồn tại của user khác. |
| `409` | `CONFLICT`, `IDEMPOTENCY_CONFLICT`, `INVENTORY_OUT_OF_STOCK`, `INVENTORY_ITEM_UNAVAILABLE`, `ORDER_INVALID_TRANSITION`, `ORDER_ALREADY_CANCELLED` | Concurrency & State | Dùng khi đụng lock, hết kho, hoặc sai chuyển trạng thái đơn. |
| `409` / `400` | `VOUCHER_INVALID_OR_EXPIRED`, `VOUCHER_NOT_STARTED`, `VOUCHER_MIN_ORDER_NOT_MET`, `VOUCHER_ALREADY_USED`, `VOUCHER_USAGE_EXCEEDED` | Voucher | Validate lại 100% ở BE trong transaction. |
| `400` / `409` | `PAYMENT_SIGNATURE_INVALID`, `PAYMENT_AMOUNT_MISMATCH` | Payment | Chữ ký VNPay/PayPal sai hoặc lệch số tiền. |
| `429` | `RATE_LIMIT_EXCEEDED`, `AI_QUOTA_EXCEEDED` *(mới)* | Rate Limit & AI | Áp dụng cho `aiApiLimiter` & cost-guard. |
| `503` | `SERVICE_UNAVAILABLE`, `AI_PROVIDER_UNAVAILABLE` *(mới)* | Availability | Bắt buộc cho **Fail-Closed Auth** khi DB/Redis lỗi. |
| `500` | `INTERNAL_SERVER_ERROR` | Fallback | Log chi tiết qua Pino với `requestId`, không lộ stack trace ra client. |
