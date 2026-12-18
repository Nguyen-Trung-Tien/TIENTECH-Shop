# 05. Design System & UI/UX Specification (`Precision Tech Hybrid`)

> **Phong cách hợp nhất:** **Precision Tech Hybrid** (Swiss Technical Grid + Command-First Hardware Editorial) — bề mặt phẳng sắc nét với viền `1px`, 3 cấp bo góc (`sm/md/lg`), 1 backbone trung tính (`Surface 0/1/2/3`) + 1 accent công nghệ (`Technical Blue`), bỏ `backdrop-blur` nặng GPU trên mobile, đồng bộ 100% giữa Storefront và Enterprise Admin Dashboard.

---

## 1. Design Tokens (`FrontEnd/src/styles/tokens.css`, `tailwind.css` & `ThemeContext.jsx`)

| Nhóm Token | Light Mode | Dark Mode | Quy tắc áp dụng |
| :--- | :--- | :--- | :--- |
| **Surface 0 (Canvas)** | `#FBFBFA` (`--surface-0`) | `#0B0F19` (`--surface-0`) | Nền chính toàn trang, tương phản chữ >= `4.5:1`. |
| **Surface 1 (Card / Cell)** | `#FFFFFF` (`--surface-1`) | `#111827` (`--surface-1`) | Card, TechnicalCell, Table, Drawer. |
| **Surface 2 / 3 (Inset / Hover)** | `#F4F4F0` / `#E4E4E7` | `#1E293B` / `#334155` | Input, Filter bar, Hover state, Active pill. |
| **Border (1px Crisp)** | `1px solid #E2E8F0` (`--border-subtle`) | `1px solid #1F2937` (`--border-subtle`) | Viền mảnh `1px` thay cho shadow nặng và `backdrop-blur`. |
| **Primary Accent** | `#1D4ED8` (`--accent-primary`) | `#3B82F6` (`--accent-primary`) | 1 Primary CTA nổi bật nhất mỗi màn hình, focus ring, active nav. |
| **Semantic States** | Success `#059669`, Warning `#D97706`, Danger `#DC2626`, Info `#0284C7` | Success `#10B981`, Warning `#F59E0B`, Danger `#EF4444`, Info `#38BDF8` | Badge, AlertBanner, StatusPill, ConfirmDialog. |
| **Typography** | `Plus Jakarta Sans` (UI) + `JetBrains Mono` (SKU/mã đơn/số liệu) | `Plus Jakarta Sans` + `JetBrains Mono` | Bắt buộc `tabular-nums` cho giá tiền, tồn kho, % giảm, countdown và biểu đồ. |
| **Radius (3 cấp)** | `sm: 6px` (badge/input), `md: 8px` (button/card), `lg: 12px` (modal/command) | `sm: 6px`, `md: 8px`, `lg: 12px` | Cấm trộn góc vuông và bo tròn tùy tiện. |

---

## 2. Icon, Motion & 0% Slop

- **100% `lucide-react` (`^1.61.0`):** Cấm tuyệt đối color emoji và ký tự Unicode trang trí (`✓`, `✕`, `★`, `☆`, `•`).
- **Motion (`framer-motion ^12.23.24` & `FrontEnd/src/styles/motion.js`):** Spring nhanh, dứt khoát (`PRECISION_SPRING`, `SNAPPY_TRANSITION`), bọc toàn app trong `<MotionConfig reducedMotion="user">`.
- **5 Trạng Thái UI Bắt Buộc Trên Mọi Màn Hình Có Dữ Liệu:**
  1. `Loading`: **Skeleton** khớp kích thước layout thật (`CLS < 0.1`).
  2. `Empty`: `<EmptyState>` / `<FilteredEmptyState>` kèm nút hành động 1 chạm.
  3. `Error`: `<ErrorState>` kèm nút Retry (`refetch()`) và mã lỗi dịch qua `i18next`.
  4. `Partial / Degraded`: Widget lỗi cô lập, không làm sập trang.
  5. `Success / Populated`: Dữ liệu đầy đủ, optimistic feedback `< 100ms` kèm rollback + Toast nếu API lỗi.

---

## 3. Quy Tắc Anti-Scroll (`360px` → `1920px+`)

| Vùng giao diện | Quy tắc CSS bắt buộc | Mục tiêu |
| :--- | :--- | :--- |
| **HTML & Body** | `overflow-x-clip max-w-full` | **0px** scroll ngang ở mọi độ phân giải. |
| **Public Storefront** | **Natural Document Scroll** (`min-h-dvh flex flex-col`) | Chỉ có 1 thanh cuộn duy nhất ở `document`. |
| **Admin App Shell** | `h-dvh flex overflow-hidden` ngoài cùng; chỉ `<main className="flex-1 min-w-0 overflow-y-auto">` cuộn | **0 double scroll** dọc; sidebar cố định. |
| **Flex / Grid Children** | `min-w-0 flex-1 break-words [overflow-wrap:anywhere]` cho text động | Tên SP dài, email, mã đơn, địa chỉ không đẩy vỡ `360px`. |
| **Tables** | Bọc trong `<div className="w-full overflow-x-auto">`; `< 640px` ưu tiên Card List | Bảng Admin/Order cuộn ngang cục bộ. |
| **Modals & Drawers** | `max-h-[90dvh] flex flex-col overflow-hidden`; header/footer cố định; chỉ `ModalBody` có `overflow-y-auto` + Radix UI Portal/Focus | Modal không tràn viewport nhỏ, đạt chuẩn WCAG 2.1 AA. |
