# 06. Page-by-Page Upgrade Blueprint (Storefront & Admin)

> **Phạm vi:** Toàn bộ các trang trong `FrontEnd/src/routes/UserRoutes.jsx` và `FrontEnd/src/routes/AdminRoutes.jsx`. Lưới responsive chuẩn: `360px` (Mobile S) → `640px` (`sm`) → `768px` (`md`) → `1024px` (`lg`) → `1280px` (`xl`) → `1920px+`.

---

## 1. Storefront Công Khai (`UserRoutes.jsx`)

| Route / Trang | File nguồn (`FrontEnd/src/`) | Trạng thái AS-IS | Nâng cấp TO-BE & Lưới Responsive | 5 Trạng Thái & Edge Cases |
| :--- | :--- | :--- | :--- | :--- |
| `/` (`HomePage`) | `pages/HomePage/HomePage.jsx` | Đã có Bento/FlashSale/BrandSection. | Đồng bộ Glassmorphic Bento cards, `1 col` (`360px`) -> `2/4 cols` (`md`/`xl`), tối ưu LCP ảnh hero (`fetchPriority="high"`). | Skeleton hero + product grid; Partial fallback nếu FlashSale rỗng. |
| `/products`, `/category/*` | `pages/ProductListPage/ProductListPage.jsx`, `hooks/useProductList.js` | Đã dùng `useSearchParams` + TanStack Query. | Đồng bộ filter drawer mobile (`max-h-[90dvh]`), Glassmorphic filter bar, `1 col` -> `2` (`sm`) -> `3/4` (`lg`/`xl`). | Empty filter state + nút Reset filters; URL sync 100% khi F5. |
| `/product/:id` | `pages/ProductDetailPage/ProductDetailPage.jsx`, `hooks/useProductDetail.js` | Có biến thể, review, PricePrediction, Alert. | Hợp nhất PricePredictor & Stock/Price Alert vào Glassmorphic action panel; chống tràn chuỗi thông số kỹ thuật (`min-w-0`). | Hết hàng biến thể -> disable Add to Cart, hiện nút "Báo khi có hàng"; 404 nếu SP bị xóa mềm. |
| `/cart` | `pages/CartPage/CartPage.jsx`, `hooks/useCart.js` | Guest cart + Server cart. | Row responsive `flex-col sm:flex-row min-w-0`, cập nhật số lượng optimistic với rollback khi `409`. | Hiển thị cảnh báo rõ ràng nếu item bị xóa mềm (`INVENTORY_ITEM_UNAVAILABLE`) hoặc vượt tồn kho. |
| `/checkout`, `/checkout-success`, `/checkout-failed` | `pages/CheckoutPage/`, `CheckoutSuccess/`, `CheckoutFailed/` | Có `X-Idempotency-Key`, VNPay, PayPal, COD. | Khóa nút đặt hàng khi `isSubmitting`, cảnh báo rời trang (`useUnsavedChangesGuard`) khi đang nhập địa chỉ. | **409 Out-of-Stock:** Modal/Alert báo chi tiết SKU hết hàng, không tạo đơn trùng; VNPay/PayPal retry an toàn. |
| `/orders`, `/order/:id`, `/order-tracking` | `pages/OrderPage/`, `OrderDetail/`, `OrderTrackingPage/` | Có `useSearchParams` tab/page. | Mobile `< 640px` dùng Card List thay table; `min-w-0 break-words` cho mã vận đơn & địa chỉ. | Empty order state; xác nhận hủy đơn qua `ConfirmDialog` có focus trap. |
| `/fortune-products`, `/compare`, `/trade-in`, `/warranty`, `/support`, `/wishlist`, `/profile`, `/notifications` | `components/FortuneProducts/`, `features/{compare,trade-in,warranty}/`, `pages/{Support*,WishlistPage,Profile,Notifications}/` | Đã hoạt động, một số trang còn lệch nhẹ glass tokens hoặc thiếu error state chuẩn. | Đồng bộ 100% Glassmorphic Light/Dark tokens, kiểm tra `useSearchParams` cho list, và chuẩn hóa i18n `vi ↔ en`. | Dirty form guard trên `Profile` & `TradeIn`; 401/403 redirect mượt qua `PrivateRoute`. |

---

## 2. Enterprise Admin Dashboard (`AdminRoutes.jsx`)

| Route / Trang | File nguồn (`FrontEnd/src/Admin/`) | Vấn đề AS-IS phát hiện | Nâng cấp TO-BE & Lưới Responsive |
| :--- | :--- | :--- | :--- |
| **App Shell & Header** | `AdminLayout.jsx`, `HeaderAdmin.jsx`, `Sidebar.jsx`, `CommandPaletteModal.jsx` | `HeaderAdmin` & `Sidebar` có `useEffect` listener/fetch; cần đồng bộ glass surface. | Khóa `h-dvh` + `<main className="flex-1 min-w-0 overflow-y-auto">`; `Ctrl+K` (`cmdk`) hỗ trợ tìm kiếm nhanh đa ngôn ngữ. |
| `/admin/dashboard` | `pages/Dashboard/Dashboard.jsx`, `AIInsightsWidget.jsx`, `RevenueForecastWidget.jsx` | `AIInsightsWidget` & `RevenueForecastWidget` còn dùng `useEffect` fetch trực tiếp. | Chuyển 100% sang **TanStack Query** (`useQuery`); Bento grid `1 col` (`360px`) -> `2 cols` (`md`) -> `4 cols` (`xl`) với Partial/Degraded fallback nếu AI service chậm. |
| `/admin/revenue` | `pages/Revenue/Revenue.jsx` | Còn `useEffect` fetch ở line 17. | Chuyển sang TanStack Query + `useSearchParams` (khoảng thời gian/biểu đồ); bọc Recharts trong `ResponsiveContainer` `min-w-0`. |
| `/admin/orders`, `/admin/order/:id` | `pages/OrderManage/`, `hooks/useAdminOrders.js` | `useAdminOrders.js` còn `useEffect` ở line 57. | Chuẩn hóa 100% TanStack Query + `useSearchParams`; xử lý **409 Conflict** (`ORDER_INVALID_TRANSITION`) bằng toast i18n + auto `refetch()`. |
| `/admin/products`, `/admin/product/edit/:id` | `pages/ProductManage/`, `hooks/useProductForm.js`, `VariantManager.jsx` | `ProductManage.jsx` & `useProductForm.js` có `useEffect` sync. | Tách rõ `useEffect` DOM/form reset vs server fetch; dùng `useUnsavedChangesGuard` chống mất dữ liệu khi đang sửa biến thể/ảnh; Modal `max-h-[90dvh]`. |
| `/admin/live-chat` | `pages/LiveChat/LiveChatConsole.tsx` | Có 4 `useEffect` (fetch sessions/messages + socket). | Chuyển fetch sang TanStack Query; giữ `useEffect` chỉ cho Socket.IO subscription và auto-invalidate `queryKeys`. |
| `/admin/users`, `/admin/categories`, `/admin/brands`, `/admin/vouchers`, `/admin/payment`, `/admin/reviews`, `/admin/contacts`, `/admin/settings` | `pages/*` | Một số modal trạng thái (`UserStatusModals`, `PaymentModals`, `GenericAdminModal`) còn `useEffect` sync state. | Hợp nhất bảng về `DataTable` (`overflow-x-auto`), modal về `Modal`/`FormModal` (`max-h-[90dvh]`), và đồng bộ Glassmorphic Light/Dark tokens. |
