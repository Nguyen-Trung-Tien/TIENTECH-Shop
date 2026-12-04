# 03. Đặc Tả Database & Nâng Cấp Sequelize

> **Mục tiêu:** Chuẩn hóa lược đồ quan hệ (ERD), áp dụng Soft Delete có kiểm soát cho 6 bảng danh mục/lịch sử, hoàn thiện Indexing & Constraints, chuyển sang `sequelize-cli` append-only migrations, và đảm bảo an toàn giao dịch đặt hàng.

---

## 1. ERD Chuẩn Hóa (Nhóm Bảng Cốt Lõi)

```mermaid
erDiagram
    Users ||--o{ UserAddresses : "has"
    Users ||--o| Carts : "owns"
    Users ||--o{ Orders : "places"
    Users ||--o{ Reviews : "writes"
    Users ||--o{ Wishlists : "saves"
    Users ||--o{ Notifications : "receives"
    Users ||--o{ AuditLogs : "performs"

    Categories ||--o{ Products : "contains"
    Brands ||--o{ Products : "manufactures"
    Products ||--o{ ProductVariants : "has"
    Products ||--o{ ProductImages : "displays"
    Products ||--o{ Reviews : "receives"

    Carts ||--o{ CartItems : "contains"
    ProductVariants ||--o{ CartItems : "referenced_in"
    Products ||--o{ CartItems : "referenced_in"

    Orders ||--o{ OrderItems : "contains"
    Orders ||--o| Payments : "paid_by"
    Orders ||--o{ VoucherUsages : "applies"
    Vouchers ||--o{ VoucherUsages : "tracked_in"
    ProductVariants ||--o{ OrderItems : "snapshot_of"
```

### Quy Tắc Khóa Ngoại (`ON DELETE`) & Soft Delete (`deleted_at`)
| Nhóm Bảng | Danh sách bảng | Chiến lược xóa | `ON DELETE` FK |
| :--- | :--- | :--- | :--- |
| **Danh mục & Lịch sử** | `Users`, `Products`, `ProductVariants`, `Categories`, `Brands`, `Vouchers` | **Soft Delete (`paranoid: true`, `deleted_at TIMESTAMP NULL`)** | `RESTRICT` trên `OrderItems`, `Payments`, `VoucherUsages`, `Reviews` để bảo toàn lịch sử tài chính. |
| **Giao dịch bất biến** | `Orders`, `OrderItems`, `Payments`, `VoucherUsages`, `AuditLogs` | **Immutable / Không xóa vật lý** (chỉ đổi `status`) | `RESTRICT` với `Users` / `Products` / `ProductVariants`. |
| **Dữ liệu tạm / Phụ thuộc** | `Carts`, `CartItems`, `Wishlists`, `Notifications`, `UserSessions`, `UserAddresses`, `ProductImages`, `ReviewLikes` | **Hard Delete** | `CASCADE` khi xóa `Cart` hoặc `UserAddress` không còn dùng. |

---

## 2. Ràng Buộc Dữ Liệu (Constraints) & Indexing

### 2.1. Data Types & CHECK Constraints
- **Tiền tệ:** `DECIMAL(15, 2)` cho mọi cột giá, tổng tiền, giảm giá (`totalPrice`, `price`, `subtotal`, `amount`, `basePrice`, `salePrice`, `flashSalePrice`, `discountAmount`). Phần trăm dùng `DECIMAL(5, 2)`.
- **Thời gian:** Lưu UTC (`TIMESTAMP` / `DATETIME`), Sequelize `timestamps: true`.
- **CHECK Constraints bắt buộc (qua Migration mới):**
  - `ProductVariants`: `CHECK (stock >= 0)`, `CHECK (price >= 0)`.
  - `Products`: `CHECK (basePrice >= 0)`, `CHECK (totalStock >= 0)`.
  - `CartItems` & `OrderItems`: `CHECK (quantity > 0)`, `CHECK (price >= 0)`.
  - `Orders`: `CHECK (totalPrice >= 0)`, `CHECK (discountAmount >= 0)`.

### 2.2. Indexing & Partial Index cho Soft Delete
1. **100% Khóa ngoại (FK) phải có Index:** Bổ sung index cho các bảng hiện chưa khai báo trong model (`UserAddresses.userId`, `Wishlists(userId, productId)`, `Reviews(productId, userId)`, `ReviewLikes(reviewId, userId)`, `WarrantyRecords(userId, serialNumber)`, `TradeInRequests(userId)`).
2. **Composite Indexes cho truy vấn lọc/sắp xếp nặng:**
   - `Orders`: `(userId, status, createdAt DESC)` và `(status, createdAt DESC)`.
   - `Products`: `(categoryId, brandId, isActive, basePrice)` và `(isFlashSale, deleted_at)`.
   - `Notifications`: `(userId, isRead, createdAt DESC)`.
3. **Partial Index cho Soft Delete (`deleted_at IS NULL`):**
   - Với **MySQL 8.0 / TiDB** (không hỗ trợ cú pháp `CREATE INDEX ... WHERE deleted_at IS NULL` như PostgreSQL):
     - **Giải pháp chuẩn MySQL:** Tạo **Composite Unique Index** có chứa cột ảo hoặc cột `isActive`/`deleted_at` (VD: `UNIQUE (email, deleted_at)` hoặc generated column `active_flag TINYINT AS (IF(deleted_at IS NULL, 1, NULL)) STORED`, sau đó `UNIQUE (email, active_flag)` để chỉ enforce unique khi `deleted_at IS NULL`!).
     - Áp dụng cho: `Users(email, active_flag)`, `Products(slug, active_flag)`, `ProductVariants(sku, active_flag)`, `Vouchers(code, active_flag)`.

---

## 3. Chuẩn Hóa Sequelize CLI Migration & Idempotent Seed

### 3.1. Lộ Trình Gỡ Bỏ `autoMigrate.js` Sang `sequelize-cli`
- **Hiện trạng:** `BackEnd/src/config/connectDB.js:15` gọi `autoMigrate.js` mỗi lần app khởi động.
- **Quy chuẩn mới:**
  1. Giữ nguyên lịch sử trong bảng `SequelizeMeta` hiện có.
  2. Tách bước migrate ra khỏi `connectDB.js`; chỉ chạy qua CLI `npx sequelize-cli db:migrate` (hoặc `npm run db:migrate` ở root) trong CI/CD trước khi start server.
  3. **Nguyên tắc Append-Only:** Tuyệt đối **không sửa** các file migration đã chạy trong `BackEnd/src/migrations/2025*` và `2026*`. Mọi thay đổi schema mới (thêm `deleted_at`, `active_flag`, `CHECK` constraints, `inventory_logs`) phải tạo file migration mới với timestamp mới.

### 3.2. Quy Chuẩn Seed Idempotent
- Mọi seeder trong `BackEnd/src/seeders/` phải dùng `findOrCreate` hoặc `bulkInsert(..., { updateOnDuplicate: [...] })` để chạy lại nhiều lần không báo lỗi `ER_DUP_ENTRY`.

---

## 4. An Toàn Giao Dịch Đặt Hàng & Xử Lý `DECIMAL`

### 4.1. Sequence Diagram Giao Dịch Đặt Hàng An Toàn
```mermaid
sequenceDiagram
    autonumber
    participant C as Client (CheckoutPage)
    participant IM as IdempotencyGuard (Redis)
    participant UC as OrderCreationUseCase
    participant DB as MySQL (InnoDB Transaction)

    C->>IM: POST /api/v1/order/create-new-order + Header(X-Idempotency-Key)
    IM->>IM: SET NX idem:<userId>:<key> (409 nếu đang xử lý, replay nếu đã 2xx)
    IM->>UC: Forward request
    UC->>UC: Acquire Redis user lock (order_create:<userId>)
    UC->>DB: BEGIN TRANSACTION
    UC->>UC: Sort items theo (productId, variantId) chống Deadlock
    UC->>DB: SELECT ... FROM Products & ProductVariants FOR UPDATE (LOCK.UPDATE)
    alt stock < quantity hoặc deleted_at IS NOT NULL
        DB-->>UC: Insufficient stock / Unavailable
        UC->>DB: ROLLBACK
        UC-->>C: 409 INVENTORY_OUT_OF_STOCK
    end
    UC->>DB: UPDATE ProductVariants SET stock = stock - qty, sold = sold + qty
    UC->>DB: SELECT Voucher FOR UPDATE & INSERT VoucherUsage (nếu có)
    UC->>DB: INSERT Orders & OrderItems & InventoryLogs & AuditLogs
    UC->>DB: COMMIT
    UC-->>IM: 201 Created (Cache response theo Idempotency-Key)
    IM-->>C: 201 Created { success: true, data: order }
```

### 4.2. Chuẩn Xử Lý Kiểu `DECIMAL(15, 2)` Từ Sequelize
- Driver `mysql2` + Sequelize trả cột `DECIMAL` dưới dạng **string** (VD: `"15990000.00"`).
- **Quy tắc bắt buộc ở Service:**
  - Tuyệt đối không dùng toán tử `+` trực tiếp trên field từ Sequelize model (tránh nối chuỗi `"1000.00" + "500.00"`).
  - Tập trung mọi phép tính tiền vào `BackEnd/src/utils/priceHelper.js`: chuyển đổi sang **integer VND** (`Math.round(Number(val))`) khi tính tổng/chiết khấu trên đơn vị đồng, hoặc dùng `big.js`/`decimal.js` nếu có phép tính phần trăm phức tạp, sau đó mới format lại chuỗi `toFixed(2)` khi ghi xuống DB.
