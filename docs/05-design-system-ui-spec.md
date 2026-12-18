# 05. Design System & UI/UX Specification (`REFINE_AND_UNIFY`)

> **Phong cách hợp nhất:** **Glassmorphic High-Tech + Bento Layout** — giữ nền Neutral Light/Dark sạch sẽ (`#F8FAFC`/`#FBFBFa` Light, `#0B0F19` Dark) kết hợp translucent glass surfaces (`backdrop-blur-md`, viền `1px` bán trong suốt) đồng bộ 100% giữa Storefront và Enterprise Admin Dashboard.

---

## 1. Design Tokens (`FrontEnd/src/tailwind.css` & `ThemeContext.jsx`)

| Nhóm Token | Light Mode | Dark Mode | Quy tắc áp dụng |
| :--- | :--- | :--- | :--- |
| **Page Canvas** | `#F8FAFC` / `#FBFBFA` (`--color-surface-50`) | `#0B0F19` (`--color-dark-bg`) | Nền chính toàn trang, tương phản chữ >= `4.5:1`. |
| **Glass Surface (Card / Bento)** | `rgba(255, 255, 255, 0.78)` + `backdrop-blur-md` | `rgba(17, 24, 39, 0.72)` + `backdrop-blur-md` | Dùng cho Bento cards, Sticky Header, Modal, Drawer. |
| **Glass Border** | `1px solid rgba(226, 232, 240, 0.85)` | `1px solid rgba(255, 255, 255, 0.08)` | Viền mảnh 1px tạo chiều sâu thay cho shadow nặng. |
| **Brand Primary** | `#1D4ED8` (`--color-primary`) | `#3B82F6` (`--color-primary-light`) | CTA chính, focus ring, active nav. |
| **Signal Accent** | `#84CC16` (`--color-accent`) | `#BEF264` (`--color-accent-light`) | Flash Sale badge, AI highlight, live status dot. |
| **Typography** | `Plus Jakarta Sans` | `Plus Jakarta Sans` | Font duy nhất toàn hệ thống. |
| **Radius & Spacing** | `rounded-2xl` (card), `rounded-xl` (input/btn), `gap-4`/`gap-6` | `rounded-2xl` / `rounded-xl` | Giữ đồng nhất Storefront & Admin. |

---

## 2. Icon, Motion & 0% Slop

- **100% `lucide-react` (`^1.61.0`):** Cấm tuyệt đối color emoji và ký tự Unicode trang trí (`✓`, `✕`, `★`, `☆`, `•`).
  - *Kết quả kiểm toán AS-IS:* Hiện tại `FrontEnd/src/` đã đạt **0** `h-screen` và **0** `[✓✕★☆]`; cần duy trì gate kiểm tra này ở CI.
- **Motion (`framer-motion ^12.23.24`):** Bọc toàn app trong `<MotionConfig reducedMotion="user">`.
- **5 Trạng Thái UI Bắt Buộc Trên Mọi Màn Hình Có Dữ Liệu:**
  1. `Loading`: **Skeleton** khớp kích thước layout thật (`CLS < 0.1`), không dùng spinner che toàn trang khi load list/table.
  2. `Empty`: `<EmptyState>` chuẩn với icon `lucide-react`, mô tả i18n, và nút hành động (VD: "Xóa bộ lọc" / "Tiếp tục mua sắm").
  3. `Error`: `<ErrorState>` kèm nút Retry (`refetch()` từ TanStack Query) và mã lỗi đã dịch qua `i18next`.
  4. `Partial / Degraded`: Xử lý khi một widget (VD: AI Insights / Revenue Forecast) lỗi hoặc offline nhưng phần còn lại của trang vẫn hoạt động bình thường.
  5. `Success / Populated`: Dữ liệu đầy đủ, có feedback toast/inline rõ ràng sau mutation.

---

## 3. Quy Tắc Anti-Scroll (`360px` → `1920px+`)

| Vùng giao diện | Quy tắc CSS bắt buộc | Mục tiêu |
| :--- | :--- | :--- |
| **HTML & Body** | `overflow-x-clip max-w-full` | **0px** scroll ngang ở mọi độ phân giải. |
| **Public Storefront** | **Natural Document Scroll** (`min-h-dvh flex flex-col`) | Chỉ có 1 thanh cuộn duy nhất ở `document`. |
| **Admin App Shell** | `h-dvh flex overflow-hidden` ngoài cùng; chỉ `<main className="flex-1 min-w-0 overflow-y-auto">` cuộn | **0 double scroll** dọc; sidebar cố định, nội dung cuộn mượt trên mobile (`dvh`). |
| **Flex / Grid Children** | `min-w-0 flex-1 break-words [overflow-wrap:anywhere]` cho text động | Tên SP dài, email, mã đơn, địa chỉ không đẩy vỡ `360px`. |
| **Tables** | Bọc trong `<div className="w-full overflow-x-auto">`; `< 640px` ưu tiên Card List | Bảng Admin/Order cuộn ngang cục bộ. |
| **Modals & Drawers** | `max-h-[90dvh] flex flex-col overflow-hidden`; header/footer cố định; chỉ `ModalBody` có `overflow-y-auto` + `useFocusTrap` (`Esc`/`Tab`) | Modal không tràn viewport nhỏ, đạt chuẩn WCAG 2.1 AA. |
