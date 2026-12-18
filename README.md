<div align="center">

  <!-- Logo Header -->
  <a href="https://github.com/Nguyen-Trung-Tien/Project-App">
    <img src="FrontEnd/src/assets/logo.svg" alt="TIENTECH Logo" width="280" style="margin-bottom: 15px;" />
  </a>

  <!-- Hero Banner -->
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:667eea,100:764ba2&height=220&section=header&text=TIENTECH%20PREMIUM%20SHOP&fontSize=42&fontColor=fff&animation=fadeIn&fontAlignY=35&desc=Next-Gen%20AI-Driven%20E-Commerce%20Ecosystem&descSize=18&descAlignY=58&descAlign=50" width="100%" />

  <br />

  <p>
    <img src="https://img.shields.io/badge/Node.js-v22.x+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/React-v19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Express-v5.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/MySQL-8.x-005C84?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
    <img src="https://img.shields.io/badge/Redis-6.x+-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
  </p>

  <p>
    <img src="https://img.shields.io/github/repo-size/Nguyen-Trung-Tien/Project-App?style=flat-square&color=orange" alt="Repo Size" />
    <img src="https://img.shields.io/github/issues/Nguyen-Trung-Tien/Project-App?style=flat-square&color=red" alt="Open Issues" />
    <img src="https://img.shields.io/github/last-commit/Nguyen-Trung-Tien/Project-App?style=flat-square&color=green" alt="Last Commit" />
    <img src="https://img.shields.io/badge/Architecture-Clean_Layered-blue?style=flat-square" alt="Architecture" />
    <img src="https://img.shields.io/badge/PRs-Welcome-brightgreen?style=flat-square" alt="PRs Welcome" />
  </p>

  <p>
    <b>TIENTECH Shop</b> là hệ sinh thái thương mại điện tử tích hợp <b>Trí tuệ nhân tạo (AI)</b> chuyên sâu vào mua sắm và quản trị. Dự án xây dựng trên nền tảng <b>React 19 + Vite 7 + TanStack Query v5</b> và <b>Express 5 + Sequelize 6 + MySQL 8 + Redis</b> cùng giao diện <b>Glassmorphic High-Tech</b> đồng bộ Light/Dark mode.
  </p>

  <p>
    <a href="#cai-dat-va-trien-khai-local"><strong>Bắt đầu ngay</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="#he-sinh-thai-ai"><strong>Khám phá AI</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/Nguyen-Trung-Tien/Project-App/issues"><strong>Báo lỗi</strong></a>
  </p>

</div>

---

## Mục lục

- [Tại sao chọn TIENTECH?](#tai-sao-chon-tientech)
- [Đột phá UI/UX và Nâng cấp mới nhất](#dot-pha-uiux-va-nang-cap-moi-nhat)
- [Hệ sinh thái AI](#he-sinh-thai-ai)
- [Kiến trúc hệ thống](#kien-truc-he-thong)
- [Tech Stack toàn diện](#tech-stack-toan-dien)
- [Tính năng chủ chốt](#tinh-nang-chu-chot)
- [Cấu trúc dự án (Anatomy)](#cau-truc-du-an-anatomy)
- [Cài đặt và Triển khai Local](#cai-dat-va-trien-khai-local)
- [Bảo mật và Hiệu năng](#bao-mat-va-hieu-nang)
- [Đóng góp và Phát triển](#dong-gop-va-phat-trien)

---

## Tại sao chọn TIENTECH?

**TIENTECH** tập trung cá nhân hóa trải nghiệm người dùng thông qua dữ liệu và AI:

- **Modern Frontend:** **React 19** + **Vite 7**, tách bạch Server State (**TanStack Query v5**) và Client UI State (**Redux Toolkit**), chuẩn **Glassmorphic High-Tech Design System** + **Bento Layout** với `lucide-react` 100% và i18n `vi`/`en`.
- **High Performance Backend:** API viết trên **Express 5**, chuẩn hóa Response Envelope (`{ success, data, meta }` / `{ success: false, error: { code, details } }`), **Redis Cache**, **Pino** structured logging và **Sequelize 6** chống N+1 query.
- **AI Suite Hợp nhất:** Tích hợp Omni-Chatbot, Visual Image Search, Tư vấn Phong thủy, Dự báo xu hướng giá và AI Insights Admin qua quota/rate-limit và circuit-breaker fallback thống nhất.
- **Global & Local Payment:** Hỗ trợ **VNPay (Nội địa)** và **PayPal (Quốc tế)** kèm `X-Idempotency-Key` chống thanh toán trùng lặp.
- **Enterprise Admin:** Dashboard Bento trực quan, tìm kiếm toàn cục `Ctrl + K` và quản lý đơn hàng/kho hàng thời gian thực.

---

## Đột phá UI/UX và Nâng cấp mới nhất

| Hạng mục | Chi tiết nâng cấp |
| :--- | :--- |
| **Search System (`Ctrl + K`)** | Tìm kiếm nhanh bằng phím tắt `Ctrl + K`, hỗ trợ AI Vision Search, gợi ý từ khóa và lịch sử tìm kiếm. |
| **System-Wide Filter** | Bộ lọc đồng bộ URL (`useSearchParams`): chọn nhanh khoảng giá preset, thương hiệu, danh mục và thông số kỹ thuật. |
| **Glassmorphic Modal & Toast** | Modal (`max-h-[90dvh]`) và Toast dạng kính mờ (`backdrop-blur-xl`) với 5 trạng thái UI chuẩn (`Loading`, `Empty`, `Error`, `Partial`, `Success`). |
| **Anti-Scroll & Responsive** | Storefront cuộn tự nhiên, Admin cố định khung `h-dvh`, `0` scroll ngang trên `360px`, `768px`, `1440px+`. |
| **i18n & Error Code Mapper** | BackEnd chỉ trả `error.code` (`UPPER_SNAKE_CASE`), FrontEnd dịch song ngữ `vi`/`en` qua `i18next` (`7` namespaces đồng bộ). |

---

## Hệ sinh thái AI

| Tính năng | Công nghệ | Mô tả |
| :--- | :--- | :--- |
| **Omni-Chatbot** | Gemini AI (`@google/genai`) | Trợ lý ảo hiểu ngữ cảnh, hỗ trợ tra cứu đơn hàng, tư vấn sản phẩm và giải đáp thắc mắc 24/7. |
| **Tư vấn Phong thủy** | Gemini AI | Phân tích năm sinh người dùng để gợi ý sản phẩm (màu sắc, bản mệnh) phù hợp. |
| **Visual Search** | Vision AI + Vector Index | Tìm kiếm sản phẩm bằng hình ảnh thông qua tải ảnh trực tiếp hoặc embedding vector. |
| **Price Predictor** | AI Analytics | Dự đoán xu hướng giá sản phẩm giúp khách hàng chọn thời điểm mua tối ưu. |
| **AI Insights Admin** | Gemini AI | Phân tích tồn kho, doanh số và đề xuất chiến dịch marketing cho Quản trị viên. |

---

## Kiến trúc hệ thống

Dự án tuân thủ mô hình phân tầng **Clean Layered Architecture**:

```mermaid
graph TD
    subgraph Client_Layer ["Frontend - React 19 + Vite 7"]
        UI["UI / Shared / Features (Glassmorphism)"] --> TQ["TanStack Query v5 (Server State)"]
        UI --> Redux["Redux Toolkit (Client UI State)"]
        TQ --> API_Client["Axios Client + i18n Error Mapper"]
    end

    subgraph API_Gateway ["Backend - Express 5 (6-Layer Security Pipeline)"]
        API_Client --> Sec["rateLimiter -> authenticateToken (Fail-Closed 503) -> authorizeRoles"]
        Sec --> Val["validate (Zod) -> checkResourceOwnership (IDOR) -> idempotencyGuard"]
        Val --> Controllers["Controllers (Envelope JSON)"]
    end

    subgraph Business_Logic ["Service Layer"]
        Controllers --> Services["Services (Transactions + Anti N+1)"]
        Services --> AI["Unified AI Suite (Quota + Circuit Breaker)"]
        Services --> Socket["Socket.IO + Redis Adapter"]
    end

    subgraph Data_Layer ["Persistence & Cache"]
        Services --> ORM["Sequelize 6 ORM"]
        ORM --> MySQL[("MySQL 8.0")]
        Services --> Cache[("Redis Cache & Idempotency")]
        Services --> Storage["Cloudinary (Media)"]
    end

    subgraph External_APIs ["Third Party"]
        Services --> VNPay["VNPay Gateway (IPN)"]
        Services --> PayPal["PayPal API"]
        Services --> Mail["Nodemailer"]
    end
```

---

## Tech Stack toàn diện

### Frontend Ecosystem

- **Core:** React 19, Vite 7, TypeScript/JSX
- **State:** TanStack Query v5 (Server State) + Redux Toolkit / Redux Persist (Client UI State)
- **Styling:** Tailwind CSS 4, Glassmorphism Design Tokens (Light/Dark), `lucide-react`
- **Animation:** Framer Motion 12
- **Visualization:** Recharts (Admin Dashboards)
- **Forms & Validation:** React Hook Form + Zod 4
- **i18n & Testing:** `i18next` (`vi`/`en`), Vitest + Testing Library

### Backend Ecosystem

- **Core:** Node.js 22+, Express 5
- **ORM:** Sequelize 6 + `mysql2`
- **Caching & Realtime:** Redis 5 client (`@socket.io/redis-adapter`), Socket.IO 4
- **Security:** Passport.js (Google OAuth), JWT, `bcryptjs`, Zod 4 (Validation & `.env` Fail-Fast), Helmet, `express-rate-limit`, `xss`
- **Observability & Media:** Pino (`pino-http`), Cloudinary SDK, Sharp, `node-cron`
- **Testing:** Jest + Supertest

---

## Tính năng chủ chốt

### Dành cho Khách hàng

- **Smart Authentication:** Đăng nhập Google OAuth, xác thực OTP qua Email, 2FA và quản lý phiên đăng nhập.
- **Advanced Shopping:** Giỏ hàng thông minh, áp mã Voucher đa lớp, tìm kiếm sản phẩm ngữ nghĩa, Visual Search và so sánh sản phẩm (`/compare`).
- **Checkout & Tracking:** Thanh toán VNPay/PayPal bảo vệ bởi `X-Idempotency-Key` và khóa tồn kho Flash Sale (`LOCK.UPDATE`), theo dõi hành trình đơn hàng.
- **Interactive Review & Support:** Đánh giá sản phẩm kèm hình ảnh, tra cứu bảo hành, thu cũ đổi mới (Trade-In), Live Chat và Support Tickets.

### Dành cho Quản trị viên

- **Enterprise Dashboard:** Bento KPIs, biểu đồ doanh thu/đơn hàng và cảnh báo tồn kho thấp.
- **Global Search (`Ctrl + K`):** Tìm nhanh Sản phẩm, Đơn hàng và Người dùng trên thanh Header Admin.
- **Inventory & Promotion Control:** Quản lý kho hàng, biến thể sản phẩm, Flash Sale và mã giảm giá.
- **Order Fulfillment & CRM:** Xử lý đơn hàng, hoàn tiền có ghi chú, quản lý liên hệ, Live Chat Console và AI Insights.

---

## Cấu trúc dự án (Anatomy)

```text
TIENTECH-Shop/
├── BackEnd/
│   ├── src/
│   │   ├── config/          # Cấu hình DB, Redis, Cloudinary, Passport, Zod env
│   │   ├── controllers/     # Request/Response + Envelope JSON
│   │   ├── services/        # Logic nghiệp vụ (product, order, ai, user, ...)
│   │   ├── models/          # 37 Sequelize Models
│   │   ├── migrations/      # Append-Only MySQL Migrations
│   │   ├── middleware/      # Auth (Fail-Closed 503), RBAC, IDOR, Idempotency, Zod
│   │   ├── routes/          # Express 5 Routers
│   │   └── server.js        # Main server & Socket.IO entrypoint
│   └── tests/               # Jest Unit & Integration tests
│
├── FrontEnd/
│   ├── src/
│   │   ├── ui/              # Design system primitives
│   │   ├── shared/          # Shared components, hooks, query keys
│   │   ├── features/        # Feature-sliced modules
│   │   ├── pages/           # Storefront & Auth pages
│   │   ├── Admin/           # Admin Portal pages & widgets
│   │   ├── locales/         # i18n JSON (vi/ & en/ - 7 namespaces)
│   │   └── tests/           # Vitest suites
│   └── vite.config.js       # Vite 7 + manualChunks configuration
│
├── docs/                    # Architecture, API Reference, Audit Brief & ADRs
└── scripts/                 # Monorepo gates (migration-gate.js)
```

---

## Cài đặt và Triển khai Local

### 1. Yêu cầu hệ thống

- **Node.js** `v22.x` trở lên (kèm `npm`).
- **MySQL 8.0** (hoặc MariaDB tương thích).
- **Redis 6.x+** (tùy chọn ở local; khuyến nghị bật để dùng cache, rate-limit phân tán và idempotency store).

### 2. Cài đặt dependencies và cấu hình `.env`

```bash
# Tại thư mục gốc monorepo
npm install

# Tạo file .env từ mẫu (KHÔNG commit file .env)
cp BackEnd/.env.example BackEnd/.env
cp FrontEnd/.env.example FrontEnd/.env
```

> Mở `BackEnd/.env` và `FrontEnd/.env`, thay toàn bộ giá trị `CHANGE_ME` bằng thông tin kết nối MySQL (`DB_HOST`, `DB_PORT`, `DB_DATABASE_NAME`, `DB_USERNAME`, `DB_PASSWORD`) và các secret JWT (`JWT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` >= 32 ký tự).

### 3. Khởi tạo Database (Migrate & Seed)

```bash
# Tạo database rỗng trong MySQL (ví dụ: tientech_shop) trước khi migrate
npm run db:migrate

# (Tùy chọn) Nạp dữ liệu mẫu ban đầu
npm run db:seed --prefix BackEnd
```

> Lưu ý: Hệ thống áp dụng chính sách **Append-Only Migrations** — tuyệt đối không sửa/xóa các file migration cũ trong `BackEnd/src/migrations/`.

### 4. Chạy môi trường Development

```bash
# Terminal 1: Khởi chạy BackEnd (mặc định http://localhost:8080)
npm run dev:backend

# Terminal 2: Khởi chạy FrontEnd (mặc định http://localhost:5173)
npm run dev:frontend
```

### 5. Kiểm thử và Quality Gates

```bash
# Chạy toàn bộ test (BackEnd Jest/Supertest + FrontEnd Vitest)
npm run test

# Chạy riêng BackEnd hoặc FrontEnd tests
npm run test:backend
npm run test:frontend

# Kiểm tra ESLint, TypeScript, đồng bộ khóa i18n (vi/en), và Append-Only Migration Gate
npm run lint
npm run typecheck --prefix FrontEnd
npm run i18n:check
npm run migration:gate

# Chạy toàn bộ Quality Gate tổng hợp (migration:gate + lint + i18n:check + test + build)
npm run verify
```

---

## Bảo mật và Hiệu năng

- **6-Layer Security Pipeline:** `rateLimiter -> authenticateToken (Fail-Closed 503) -> authorizeRoles -> validate (Zod) -> checkResourceOwnership (IDOR) -> idempotencyGuard`.
- **Zero Oversell & Idempotency:** Khóa tồn kho tuần tự `(productId, variantId)` kèm `LOCK.UPDATE` trong `db.sequelize.transaction()` và `X-Idempotency-Key` cho luồng thanh toán.
- **Performance:** Redis caching, composite MySQL indexes, Vite 7 `manualChunks` code-splitting (initial JS chunk `~101 KB` gzip), và Cloudinary image optimization.

---

## Đóng góp và Phát triển

1. **Fork** dự án.
2. Tạo nhánh tính năng: `git checkout -b feat/AmazingFeature`.
3. Commit theo Conventional Commits: `git commit -m 'feat: add AmazingFeature'`.
4. Chạy `npm run verify` và push lên nhánh: `git push origin feat/AmazingFeature`.
5. Mở một **Pull Request**.

---

## Giấy phép

Dự án này được cấp phép theo Giấy phép **MIT** - xem tệp [LICENSE](LICENSE) để biết chi tiết.

---

<div align="center">
  <p>Được xây dựng bởi <b>Nguyễn Trung Tiến</b></p>
  <p>
    <a href="https://github.com/Nguyen-Trung-Tien">
      <img src="https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white" />
    </a>
  </p>
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:667eea,100:764ba2&height=100&section=footer" width="100%" />
</div>
