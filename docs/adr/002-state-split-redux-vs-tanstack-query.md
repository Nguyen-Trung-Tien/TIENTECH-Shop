# ADR-002: State Split — Redux Toolkit vs `@tanstack/react-query`

- **Trạng thái:** Accepted
- **Ngữ cảnh:** Trong `FrontEnd/src/`, tồn tại song song `Redux Toolkit` (`user`, `cart`, `checkout`, `compare` với `redux-persist`), `@tanstack/react-query` v5 (`src/features/`), và một số `useEffect` fetch thủ công ở Admin (`AIInsightsWidget`, `RevenueForecastWidget`, `Revenue`, `useAdminOrders`, `LiveChatConsole`). Điều này dễ gây lệch cache khi có mutation hoặc cập nhật realtime qua Socket.IO.
- **Quyết định:**
  1. **Server State (100%):** Quản lý độc quyền bởi `@tanstack/react-query` v5 với `queryKeys` factory chuẩn hóa. Cấm viết `useEffect` gọi API trực tiếp trong component/hook.
  2. **Client UI & Session State:** Giữ trong Redux Toolkit (`user`, `cart` guest/sync, `checkout` draft, `compare`) và React Context (`ThemeContext`, `DialogContext`). Không lưu danh sách sản phẩm, đơn hàng hay thống kê từ API vào Redux.
  3. **URL State:** Filter, search, sort, tab, pagination đồng bộ 2 chiều qua `useSearchParams`.
  4. **Socket.IO Sync:** Listener realtime chỉ gọi `queryClient.invalidateQueries(...)` thay vì tự quản lý state song song.
- **Hệ quả:** Cache nhất quán toàn cục, bấm F5 giữ nguyên trạng thái lọc/trang, giảm code boilerplate loading/error.
