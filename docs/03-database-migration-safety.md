# 03. Database & Migration Safety (MySQL 8 + Sequelize 6)

> **Nguyên tắc bất biến:** Zero Data Loss trên MySQL 8. Mọi thay đổi schema chỉ thực hiện qua migration **append-only** trong `BackEnd/src/migrations/` kèm hàm `down()` hoàn chỉnh. Tuyệt đối không sửa/xóa các file migration `2025*` và `2026*` đã tồn tại.

---

## 1. Sơ Đồ Thực Thể Quan Hệ (Mermaid ERD — 40 Models Cốt Lõi & 55 Migrations)

```mermaid
erDiagram
    Users ||--o{ UserAddresses : "has"
    Users ||--o{ UserSessions : "has"
    Users ||--o{ Orders : "places"
    Users ||--o{ Carts : "owns"
    Users ||--o{ Wishlists : "saves"
    Users ||--o{ Reviews : "writes"
    Users ||--o{ ProductAlerts : "subscribes"
    Users ||--o{ TradeInRequests : "submits"
    Users ||--o{ WarrantyRecords : "owns"
    Users ||--o{ ChatSessions : "starts"
    Users ||--o{ ContactTickets : "opens"
    Users ||--o{ Notifications : "receives"
    Users ||--o{ AuditLogs : "triggers"

    Brands ||--o{ Products : "manufactures"
    Categories ||--o{ Products : "categorizes"
    Products ||--o{ ProductVariants : "has"
    Products ||--o{ ProductImages : "has"
    Products ||--o{ ProductEmbeddings : "indexed_in"
    Products ||--o{ Reviews : "receives"
    ProductVariants ||--o{ CartItems : "in"
    ProductVariants ||--o{ OrderItems : "ordered_in"
    ProductVariants ||--o{ InventoryLogs : "tracks"

    Attributes ||--o{ AttributeValues : "defines"
    ProductVariants ||--o{ VariantAttributeValues : "maps"
    AttributeValues ||--o{ VariantAttributeValues : "maps"

    Carts ||--o{ CartItems : "contains"
    Orders ||--o{ OrderItems : "contains"
    Orders ||--o| Payments : "paid_by"
    Vouchers ||--o{ VoucherUsages : "redeemed_in"
    Orders ||--o{ VoucherUsages : "applies"
    ChatSessions ||--o{ ChatMessages : "contains"
```

---

## 2. Phân Loại Bảng & Quy Tắc Xóa Dữ Liệu

1. **6 Bảng Soft Delete (`paranoid: true` + `deleted_at` + generated `active_flag`):**
   - `Users`, `Products`, `ProductVariants`, `Categories`, `Brands`, `Vouchers`.
   - Đã có migration `20261204000002-phase2-soft-delete-and-inventory-logs.js` và bật `paranoid: true` trong models.
2. **Bảng Tài Chính / Kiểm Toán Bất Biến (Immutable — Cấm xóa vật lý):**
   - `Orders`, `OrderItems`, `Payments`, `VoucherUsages`, `AuditLogs`, `InventoryLogs`.
   - Khóa ngoại sử dụng `ON DELETE RESTRICT` để bảo vệ toàn vẹn lịch sử giao dịch.
3. **Tiền tệ:**
   - 100% cột tiền tệ sử dụng `DECIMAL(15, 2)` (tỷ lệ `%` dùng `DECIMAL(5, 2)`). Tính toán qua `BackEnd/src/utils/priceHelper.js` (quy đổi integer VND, không cộng trực tiếp string `DECIMAL`).

---

## 3. Chiến Lược Migration Append-Only & Kiểm Toán Index

- **Quy trình bắt buộc:**
  1. Tạo file mới `BackEnd/src/migrations/YYYYMMDDHHMMSS-<description>.js` với cả `up(queryInterface, Sequelize)` và `down(queryInterface, Sequelize)`.
  2. Chạy `npm run migration:gate` (kiểm tra không sửa file cũ) và `npm run db:migrate` độc lập khỏi boot path (`server.js`).
- **Kiểm toán Index & N+1 (Phase 2 Target):**
  - Đã có `20261201000001-add-composite-performance-indexes.js` và `20261204000001-phase2-indexes-checks-idempotency.js`.
  - **Cần rà soát bổ sung (nếu thiếu trong migration mới):**
    - `ProductAlerts`: composite index `(userId, productId, alertType, isActive)`.
    - `LiveChat` (`ChatSessions`, `ChatMessages`): index `(sessionId, createdAt)` và `(status, assignedAdminId)`.
    - `TradeInRequests` & `WarrantyRecords`: index `(userId, status)` và `(serialNumber)` / `(orderItemId)`.
  - **Xử lý N+1 Sequelize:**
    - Mọi danh sách (Product, Order, Review, Admin Dashboard) phải dùng `include` với `attributes` giới hạn hoặc batch-fetch `Op.in` (như `CartService`), tuyệt đối không `await model.find...` bên trong `for` / `map`.
    - Khi tạo/cập nhật nhiều biến thể sản phẩm, ưu tiên `bulkCreate(..., { transaction: t })` thay cho vòng lặp tuần tự.

---

## 4. Transaction & Concurrency (Đặt Hàng / Kho / Voucher)

- Mọi thao tác ghi từ 2 bảng trở lên (`OrderCreationUseCase`, hủy đơn, hoàn tiền, duyệt Trade-In cộng voucher/điểm, cập nhật kho) **bắt buộc** nằm trong:
  ```js
  const t = await db.sequelize.transaction();
  try {
    // 1. Sort items by (productId, variantId) to prevent deadlocks
    // 2. Lock rows with { transaction: t, lock: t.LOCK.UPDATE }
    // 3. Verify deletedAt === null & stock >= quantity
    // 4. Decrement stock & insert InventoryLogs
    await t.commit();
  } catch (err) {
    await t.rollback();
    throw err;
  }
  ```
- Kết hợp `CHECK (stock >= 0)` ở tầng MySQL để đảm bảo **Zero Oversell** ngay cả khi có race condition.
