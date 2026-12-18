# 05. Đặc Tả Kiến Trúc Frontend, Design System & Anti-Scroll

> **Mục tiêu:** Chuyển đổi Frontend sang kiến trúc sạch sẽ (100% Server State qua TanStack Query, URL State Sync, `react-hook-form` + Zod), hoàn thiện Design System tối giản Light/Dark, chống tràn màn hình ở mọi độ phân giải `360px → 1920px+`, và hỗ trợ đa ngôn ngữ `vi ↔ en`.

---

## 1. Design System (Refined Neutral Minimalism + Bento Layout)

### 1.1. Hệ Màu, Bề Mặt & Typography
- **Light / Dark Mode:** Tiếp tục phát triển trên `@custom-variant dark` và `@theme` tokens trong `FrontEnd/src/tailwind.css` kết hợp `ThemeContext.jsx`.
  - **Light:** Nền chính `#F8FAFC` / `#FFFFFF`, bề mặt thẻ `#FFFFFF`, viền mảnh `1px solid` (`#E2E8F0`), chữ chính `#0F172A`, chữ phụ `#64748B`.
  - **Dark:** Nền chính `#0B0F19`, bề mặt thẻ `#111827`, viền mảnh `1px solid` (`#1F2937`), chữ chính `#F8FAFC`, chữ phụ `#94A3B8`.
- **Bento Layout (Dashboard & Trang chủ):** Sử dụng CSS Grid khoảng cách đồng nhất (`gap-4` / `gap-6`), bo góc chuẩn (`rounded-2xl` cho card lớn, `rounded-xl` cho input/button), không đổ bóng nặng (ưu tiên viền `1px` tinh tế).

### 1.2. Quy Chuẩn Icon & Animation
- **Icon 100% Vector (`lucide-react`):** Cấm tuyệt đối emoji trong UI. Thay thế nốt **7 ký tự Unicode thô** (`✓`, `✕`, `★`, `☆`) đang sót lại tại `ProductFormModal.jsx:141`, `TabBasicInfo.jsx:56`, `SystemSettingsPage.jsx:379`, `QuickVariantModal.jsx:129,185`, `OrderPage.jsx:296`, `ProductDetailPage.jsx:103` bằng `Check`, `X`, `Star` từ `lucide-react`.
- **Animation & Loading:**
  - Dùng **Skeleton Loading** khớp kích thước thật (chống CLS `< 0.1`) thay vì spinner toàn trang khi tải danh sách/bảng.
  - Duy trì `<MotionConfig reducedMotion="user">` trong `App.jsx:128` để tôn trọng `prefers-reduced-motion`.

---

## 2. Quy Tắc Bắt Buộc Chống Lỗi Layout & Scroll (`360px` → `1920px+`)

| Vùng giao diện | Vấn đề hiện tại / Rủi ro | Quy tắc CSS Bắt Buộc |
| :--- | :--- | :--- |
| **Root & App Shell** | `AdminLayout.jsx:26` dùng `h-screen` có thể bị cắt bởi thanh địa chỉ động trên mobile. | Dùng `h-dvh` (hoặc `min-h-dvh`) trên `AdminLayout.jsx` và `LayoutComponent.jsx`; `html, body` giữ `overflow-x-clip max-w-full`. |
| **Flex & Grid Children** | Chuỗi dài (tên SP, địa chỉ, mã đơn, email) đẩy vỡ khung flex. | Mọi flex/grid child chứa text động bắt buộc có `min-w-0 flex-1 break-words [overflow-wrap:anywhere]`. |
| **Double Vertical Scroll** | Container cha và con cùng `overflow-y-auto` gây 2 thanh cuộn dọc. | Trang User chỉ cuộn ở `document` (`min-h-dvh`); trang Admin chỉ cuộn duy nhất ở `<main className="flex-1 min-w-0 overflow-y-auto">`. |
| **Tables** | Bảng nhiều cột gây tràn ngang toàn trang trên mobile `360px`. | Bọc bảng trong `<div className="w-full overflow-x-auto">` để cuộn ngang cục bộ; trên mobile `< 640px` ưu tiên Card List cho đơn hàng (`OrderPage`). |
| **Modals & Drawers** | Modal dài tràn khỏi màn hình nhỏ. | Bọc Modal trong `max-h-[90dvh] flex flex-col overflow-hidden`, phần header/footer cố định, chỉ `ModalBody` có `overflow-y-auto`. |

---

## 3. Phân Tách State Management (4 Tầng Rạch Ròi)

| Loại State | Công cụ chuẩn | Phạm vi áp dụng & Lộ trình di dời |
| :--- | :--- | :--- |
| **1. Server State** | `@tanstack/react-query` (`v5`) | **100% API fetch & mutation.** Di dời toàn bộ các file còn dùng `useEffect` thủ công: `useAdminCrud.js` (`BrandManage`, `Categories`, `VoucherManage`), `useAdminOrders.js`, `ReviewPage.jsx`, `SystemSettingsPage.jsx`, `WishlistPage.jsx`, `Notifications.jsx`, `ProductDetailPage.jsx`, `useProductList.js`. |
| **2. URL State** | `useSearchParams` (React Router v7) | Đồng bộ `page`, `limit`, `search`, `sort`, `tab`, `filters` lên URL cho: `ProductListPage` (kể cả `currentPage` hiện đang ở `useState`), `OrderPage`, `ProductManage` (`usePaginatedFilters.ts`), `useAdminOrders`, `useAdminUsers`, `useAdminCrud`, `ReviewPage`. |
| **3. Form State** | `react-hook-form` + `@hookform/resolvers/zod` | Cài mới và thay thế form `useState` thủ công tại `LoginPage`, `RegisterPage`, `CheckoutForm`, `Profile`, `ProductFormModal`, `GenericAdminModal`. Khóa nút submit bằng `formState.isSubmitting` + gửi `X-Idempotency-Key`. |
| **4. Client UI State** | Redux Toolkit (`user`, `cart`, `compare`) & React Context (`Theme`, `Dialog`) | Chỉ giữ auth session, giỏ hàng guest/sync, compare list, theme, sidebar collapse. Không lưu server cache vào Redux. |

---

## 4. Phân Tầng Component Tái Sử Dụng

Hợp nhất các component trùng lặp hiện tại vào 3 tầng rõ ràng:
1. **`src/components/ui/` (Primitives):** `Button`, `Input`, `Select`, `Badge`, `Skeleton`, `Modal` (hợp nhất 15+ modal `fixed inset-0` tự chế về dùng chung `Modal` / `Drawer` có focus trap), `Table`.
2. **`src/components/shared/` (Composed Shared):**
   - `DataTable`: Hợp nhất `Table.jsx` + `GenericAdminTable.jsx` + các bảng bespoke (`OrderDesktopTable`, `ProductTable`, `PaymentTable`), tích hợp sẵn pagination URL sync, sorting, skeleton, `EmptyState`, `ErrorState`.
   - `ConfirmDialog`: Hợp nhất `DialogContext` + `ConfirmModal` + `OrderActionModals`/`UserStatusModals`.
   - `FormModal`: Modal chuẩn tích hợp `react-hook-form` + Zod.
   - `PageHeader`, `EmptyState`, `ErrorState`, `RoleGate`.
3. **`src/features/<domain>/` (Domain Modules):** Chứa `queries.ts`, `schemas.ts` (Zod), và components đặc thù theo domain (`products`, `orders`, `cart`, `checkout`, `auth`, `admin`).

---

## 5. Đa Ngôn Ngữ (`vi` ↔ `en`) & Formatting

- **Thư viện:** `i18next` + `react-i18next`.
- **Cấu trúc Namespace (`FrontEnd/src/locales/{vi,en}/`):**
  - `common.json` (nút bấm, điều hướng, trạng thái chung)
  - `errors.json` (ánh xạ 1:1 với toàn bộ `error.code` từ Backend, VD: `errors.INVENTORY_OUT_OF_STOCK`)
  - `auth.json`, `catalog.json`, `checkout.json`, `order.json`, `admin.json`.
- **Format Tiền tệ & Ngày giờ theo Locale:**
  - Tiền tệ gốc **VND**, không quy đổi tỷ giá:
    - `vi-VN`: `new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount)` → `15.990.000 ₫`
    - `en-US`: `new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount) + " VND"` → `15,990,000 VND`
  - Ngày giờ: `Intl.DateTimeFormat(locale, ...)` từ chuỗi UTC ISO trả về bởi Backend.
- **Script kiểm tra thiếu key:** Bổ sung script `npm run i18n:check` (Node script so sánh đệ quy toàn bộ key giữa `locales/vi/*.json` và `locales/en/*.json`, fail CI nếu lệch key).
