# ADR-003: Backward-Safe MySQL Migrations & Unified API Envelope

- **Trạng thái:** Accepted
- **Ngữ cảnh:** Hệ thống đang có 37 Sequelize models, 46 migrations trong `BackEnd/src/migrations/`, và dữ liệu thực tế trên MySQL 8. Đồng thời, vẫn còn 5 controllers trả JSON thô (`chatController`, `pricePredictorController`, `visualSearchController`, `NotificationController`, `VNpay`) chưa tuân thủ Envelope chuẩn.
- **Quyết định:**
  1. **Append-Only Migrations:** Cấm tuyệt đối sửa/xóa các file migration `2025*` và `2026*` đã có. Mọi thay đổi index/cột mới phải tạo file migration mới kèm hàm `down()` và chạy qua `sequelize-cli` (kiểm tra bằng `npm run migration:gate`).
  2. **Zero Data Loss & Concurrency:** Duy trì `paranoid: true` trên 6 bảng danh mục/người dùng, `ON DELETE RESTRICT` cho bảng tài chính, và `db.sequelize.transaction()` + `LOCK.UPDATE` sắp xếp theo `(productId, variantId)` cho mọi giao dịch đặt hàng/kho.
  3. **100% API Envelope:** Mọi endpoint client-facing trả về `{ success, data, meta }` hoặc `{ success: false, error: { code, details }, meta }` với `error.code` dạng `UPPER_SNAKE_CASE`. Ngoại lệ duy nhất là webhook VNPay IPN (`{ RspCode, Message }`) theo chuẩn đối tác.
- **Hệ quả:** Nâng cấp schema không làm mất dữ liệu hay hỏng lịch sử đơn hàng; Frontend dịch lỗi đa ngôn ngữ `vi ↔ en` đồng bộ 100%.
