<div align="center">

  <!-- Logo Header -->
  <a href="https://github.com/Nguyen-Trung-Tien/TIENTECH-Shop">
    <img src="FrontEnd/src/assets/logo.svg" alt="TIENTECH Logo" width="260" />
  </a>

  <!-- Hero Banner -->
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:1d4ed8,100:0f172a&height=210&section=header&text=TIENTECH%20SHOP&fontSize=44&fontColor=fff&animation=fadeIn&fontAlignY=35&desc=Full-Stack%20AI-Driven%20E-Commerce%20Ecosystem&descSize=18&descAlignY=58&descAlign=50" width="100%" />

  <br />

  <p>
    <img src="https://img.shields.io/badge/Node.js-v22.x+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/React-v19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Vite-v7.x-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/Express-v5.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/MySQL-8.x-005C84?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL" />
    <img src="https://img.shields.io/badge/Redis-7.x-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
  </p>

  <p>
    <img src="https://img.shields.io/badge/Models-40-blue?style=flat-square" alt="40 Models" />
    <img src="https://img.shields.io/badge/Migrations-54_Append--Only-indigo?style=flat-square" alt="54 Migrations" />
    <img src="https://img.shields.io/badge/Services-72-teal?style=flat-square" alt="72 Services" />
    <img src="https://img.shields.io/badge/BE_Tests-52_files-success?style=flat-square" alt="BE Tests" />
    <img src="https://img.shields.io/badge/FE_Tests-44_files_(200_tests)-success?style=flat-square" alt="FE Tests" />
    <img src="https://img.shields.io/badge/i18n-vi%2Fen_(8_namespaces)-orange?style=flat-square" alt="i18n" />
  </p>

  <p>
    <b>TIENTECH Shop</b> là hệ sinh thái thương mại điện tử công nghệ tích hợp <b>Trí tuệ nhân tạo (Gemini AI)</b> chuyên sâu cho mua sắm, hậu mãi và quản trị. Dự án xây dựng theo kiến trúc phân tầng trên <b>React 19 + Vite 7 + TanStack Query v5 + Redux Toolkit</b> và <b>Express 5 + Sequelize 6 + MySQL 8 + Redis + Socket.IO</b> với giao diện <b>Precision Tech Hybrid (Light/Dark)</b>.
  </p>

  <p>
    <a href="#cai-dat-va-trien-khai-local"><strong>Bắt đầu ngay</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="#he-sinh-thai-tinh-nang"><strong>Tính năng</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="#tai-lieu-noi-bo-docs"><strong>Tài liệu kỹ thuật</strong></a>
    &nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/Nguyen-Trung-Tien/TIENTECH-Shop/issues"><strong>Báo lỗi</strong></a>
  </p>

</div>

---

## Mục lục

- [Quy mô mã nguồn hiện tại](#quy-mo-ma-nguon-hien-tai)
- [Hệ sinh thái tính năng](#he-sinh-thai-tinh-nang)
- [Hệ sinh thái AI](#he-sinh-thai-ai)
- [Kiến trúc hệ thống](#kien-truc-he-thong)
- [Tech Stack toàn diện](#tech-stack-toan-dien)
- [Giao diện, Modal & Hiệu ứng UI/UX](#giao-dien-modal--hieu-ung-uiux)
- [Cấu trúc dự án (Anatomy)](#cau-truc-du-an-anatomy)
- [Cài đặt và Triển khai Local](#cai-dat-va-trien-khai-local)
- [Bảo mật, Thông báo & Hiệu năng](#bao-mat-thong-bao--hieu-nang)
- [CI/CD & Quality Gates](#cicd--quality-gates)
- [Tài liệu nội bộ (`docs/`)](#tai-lieu-noi-bo-docs)

---

## Quy mô mã nguồn hiện tại

Số liệu quét trực tiếp từ repository (HEAD `0c240cb`):

| Thành phần | Backend (`BackEnd/`) | Frontend (`FrontEnd/`) |
| :--- | :--- | :--- |
| **Modules chính** | `36` route files · `33` controllers · `72` services | `27` storefront/auth pages · `23` Admin pages · `15` feature folders |
| **Dữ liệu & Lịch trình** | `40` Sequelize models · `54` append-only migrations · `3` cron jobs | `8` i18n namespaces đồng bộ (`vi/` & `en/`, gồm `features.json`) |
| **Bảo mật & Middleware** | `8` middlewares (Auth Fail-Closed `503`, RBAC, IDOR, Zod, Idempotency, Rate Limit, Cache-Control, Pagination) | `0` emoji (100% `lucide-react`) · Strict Light/Dark tokens · Anti-Scroll Admin |
| **Kiểm thử tự động** | `52` Jest test files (`unit` + `integration`) | `44` Vitest test files (`200` tests passed) |

---

## Hệ sinh thái tính năng

### Dành cho Khách hàng (Storefront)
- **Xác thực & Bảo mật tài khoản:** Đăng nhập Google OAuth 2.0, xác thực email/OTP, bật **2FA**, quản lý phiên đăng nhập đa thiết bị và luồng khiếu nại khóa tài khoản.
- **Mua sắm & Tìm kiếm thông minh:** Lọc đa tiêu chí đồng bộ URL (`useSearchParams`), Omni-Search (`Ctrl + K`), Visual Search bằng hình ảnh, **So sánh sản phẩm** (`/compare` với benchmark scoring & AI verdict), **Flash Sale Hub** (`/flash-sale`), Wishlist và **PC Builder** (`/pc-builder`).
- **Giỏ hàng & Thanh toán an toàn:** Đồng bộ giỏ hàng khách → user sau đăng nhập, áp mã Voucher (public & targeted per-user), thanh toán **VNPay (IPN)**, **PayPal**, **COD** bảo vệ bằng `X-Idempotency-Key` và khóa tồn kho chống oversell.
- **Hậu mãi & Nội dung:**
  - **Loyalty** (`/loyalty`): tích điểm, thăng/giảm hạng (`Bronze → Diamond`), đổi thưởng cấp **mã voucher riêng single-use** (`LOY-...`) có kiểm tra hạn dùng.
  - **Hóa đơn điện tử VAT**: gửi yêu cầu từ chi tiết đơn hàng (`InvoiceRequestModal`), theo dõi trạng thái `requested → issued / rejected` (state machine khóa sửa sau khi phát hành).
  - **Bảo hành điện tử** (`/warranty-lookup`): tra cứu theo Serial/IMEI, gửi yêu cầu bảo hành (`WarrantyClaimModal`).
  - **Thu cũ đổi mới** (`/trade-in`): ước tính giá nhanh bằng AI & theo dõi thẩm định.
  - **Tech Hub CMS** (`/tech-hub`): bài viết công nghệ có Redis cache, buffered `viewCount`, `Cache-Control` và SEO `/sitemap.xml` + `/robots.txt`.
  - **Hỗ trợ & Bảo mật tài khoản:** Live Chat real-time (Socket.IO), Support Tickets, Customer Hub (`/my-hub` kèm **Smart Next-Step Banner** & tab **Thiết bị đăng nhập `userSession`** thu hồi phiên lạ), gợi ý điểm Loyalty/Voucher (`SmartSuggestionCard`) trong Giỏ hàng, thông báo real-time & email.

### Dành cho Quản trị viên (Admin Portal — `23` trang)
- **Dashboard & Phân tích:** Bento KPIs, **`SmartActionStrip`** (engine gợi ý hành động ưu tiên `critical → warning → opportunity` + đồng bộ AI Vector trực tiếp), `AIInsightsWidget` (gắn lối tắt tạo nhanh Voucher/Nhập kho), `RevenueForecastWidget`, biểu đồ doanh thu (`Recharts`), `AdminSearch` & **`CommandPaletteModal` (`Ctrl + K`)** có nhóm **Quick Create** / **Smart Actions**, badge đếm realtime bằng TanStack Query (`AdminLayout`).
- **Vận hành & Đơn hàng:** `OrderManage`, `PaymentPage`, `InvoiceManage`, `InventoryManage` (hỗ trợ `?action=restock`), `AbandonedCartsPage` (nút **Tạo Voucher cứu giỏ**), vận chuyển GHN/GHTK (kèm webhook xác thực HMAC-SHA256).
- **Danh mục & Khuyến mãi:** `ProductManage` (biến thể ma trận + Flash Sale), `Categories`, `BrandManage`, `AttributeManage`, `VoucherManage` (hỗ trợ `?preset=recovery`), `LoyaltyManage`, `ArticleManage`.
- **CSKH & Quản trị hệ thống:** `UserManage` (Bulk actions & Audit logs), `ReviewPage`, `ContactManage`, `LiveChatConsole`, `TradeInManage`, `WarrantyManage` (hỗ trợ `?action=create`), `AuditLogManage`, `SystemSettingsPage` (kèm **`VectorIndexCard`** theo dõi & sync/reload AI Embeddings).

---

## Hệ sinh thái AI

| Tính năng | Công nghệ | Mô tả |
| :--- | :--- | :--- |
| **Omni-Chatbot** | `@google/genai` | Trợ lý ảo hiểu ngữ cảnh, tư vấn sản phẩm, tra cứu đơn hàng 24/7. |
| **Visual Search & Hybrid Search** | Vision AI + `VectorIndexService` | Tìm kiếm theo hình ảnh & ngữ nghĩa trên ma trận `Float32Array` đồng bộ qua Redis Pub/Sub. |
| **Tư vấn Phong thủy** | Gemini AI (`/fortune-products`) | Gợi ý sản phẩm theo năm sinh, màu sắc và bản mệnh. |
| **Price Predictor** | AI Analytics | Dự đoán xu hướng giá hỗ trợ quyết định mua sắm. |
| **Trade-In Estimator** | Gemini AI + Heuristic Fallback | Thẩm định khoảng giá thu cũ đổi mới tự động. |
| **Admin AI Insights & Revenue Forecast** | Gemini AI + Redis Cache | Phân tích tồn kho, doanh thu và gợi ý vận hành cho Admin. |

---

## Kiến trúc hệ thống

```mermaid
graph TD
    subgraph Client ["Frontend (React 19 + Vite 7)"]
        UI["components/ui + shared + features + pages + Admin"] --> TQ["TanStack Query v5 (Server State)"]
        UI --> Redux["Redux Toolkit + Persist (Client State)"]
        UI --> Motion["LazyMotion + reducedMotion (60fps)"]
        TQ --> Axios["Axios Client + i18n Error Mapper"]
    end

    subgraph API ["Backend (Express 5 — 6-Layer Security Pipeline)"]
        Axios --> Sec["rateLimiter (ResilientRedisStore) -> auth (Fail-Closed 503) -> authorizeRole"]
        Sec --> Val["validate (Zod 4) -> checkResourceOwnership (IDOR) -> idempotencyGuard"]
        Val --> Ctrl["33 Controllers (Envelope JSON)"]
    end

    subgraph Services ["Service Layer (72 Services)"]
        Ctrl --> Svc["Domain Services (Transactions + Anti N+1)"]
        Svc --> Noti["NotificationService (DB + Socket.IO)"]
        Svc --> AI["Unified AI Suite + VectorIndexService"]
        Svc --> Cron["3 Cron Jobs (Distributed Redis Lock)"]
    end

    subgraph Data ["Persistence, Cache & Realtime"]
        Svc --> ORM["Sequelize 6 (40 Models / 53 Migrations)"]
        ORM --> MySQL[("MySQL 8.0 (Pool max 20 prod)")]
        Svc --> Redis[("Redis 7 (Singleflight Cache, Hash Counters, Rate Limit, Socket Adapter)")]
        Svc --> Cloud["Cloudinary (Sharp image optimization)"]
    end

    subgraph External ["Third Party"]
        Svc --> Pay["VNPay (IPN) & PayPal"]
        Svc --> Ship["Shipping GHN/GHTK (HMAC Webhook)"]
        Svc --> Mail["Nodemailer (Strict TLS)"]
    end
```

---

## Tech Stack toàn diện

- **Frontend:** React 19, Vite 7, TypeScript 6 / JSX, Tailwind CSS 4, TanStack Query v5, Redux Toolkit, Framer Motion 12 (`LazyMotion`), Radix UI, Recharts 3, React Hook Form + Zod 4, `i18next` (`vi`/`en`), `lucide-react`, Socket.IO Client, Vitest + Testing Library.
- **Backend:** Node.js 22+, Express 5, Sequelize 6, `mysql2`, Redis 5 (`@socket.io/redis-adapter`), Socket.IO 4, `@google/genai`, Passport.js (Google OAuth 2.0), JWT, `bcryptjs`, Zod 4, Helmet, `express-rate-limit`, `xss`, Pino (`pino-http`), Cloudinary, Sharp, `node-cron`, Nodemailer, ExcelJS, Jest + Supertest.
- **DevOps & Quality:** npm workspaces monorepo, Husky (`pre-commit` lint-staged + `i18n:check`, `pre-push` full gate), GitHub Actions CI/CD (MySQL 8 + Redis 7 services, Docker dry-run & GHCR publish, GitHub Pages deploy), Kubernetes manifests (`deploy/local/`).

---

## Giao diện, Modal & Hiệu ứng UI/UX

- **Thành phần toàn cục:** `AnnouncementBar` (cấu hình từ `SystemSettings`), `BackToTopButton`, `CookieConsentBanner`, `NetworkStatusBanner`, `RouteProgressBar`, `KeyboardShortcutsModal`, `FloatingCompareBar`, `CartDrawer`.
- **Modal nghiệp vụ mới:** `QuickViewModal` (xem nhanh sản phẩm), `InvoiceRequestModal` (yêu cầu hóa đơn VAT tại chi tiết đơn), `WarrantyClaimModal` (gửi yêu cầu bảo hành tại trang tra cứu), `SharePopover` (copy link & chia sẻ Facebook/Telegram), `StickyMobileAddToCart` (thanh mua hàng cố định trên mobile).
- **Tối ưu hiệu ứng & render 60fps:**
  - `SuccessBurst` trên `CheckoutSuccess` (CSS/Framer particles nhẹ, 0 library nặng).
  - `SafeImage` tự reset trạng thái khi đổi `src` + `decoding="async"` + hỗ trợ `fetchPriority`.
  - `HeroSection` gắn `loading="eager"` + `fetchPriority="high"` cho ảnh LCP flagship.
  - `FlashSaleCountdown` tách riêng khỏi lưới sản phẩm (chỉ đồng hồ re-render mỗi giây).
  - `AdminLayout` chuyển polling counters sang TanStack Query (`refetchIntervalInBackground: false`).

---

## Cấu trúc dự án (Anatomy)

```text
TIENTECH-Shop/
├── .github/
│   ├── dependabot.yml       # Cập nhật npm (root/BE/FE) & GitHub Actions hàng tuần
│   └── workflows/           # GitHub Pure CI/CD, Security Scan (Trivy) & React Doctor
├── BackEnd/
│   ├── src/
│   │   ├── config/          # DB pool, Redis (singleflight/hash), Cloudinary, Passport, Zod env
│   │   ├── controllers/     # 33 Controllers (Envelope JSON + Socket.IO io wiring)
│   │   ├── cron/            # 3 Cron jobs (order, inventory, alert)
│   │   ├── middleware/      # 8 Middlewares (auth, RBAC, IDOR, idempotency, rateLimiter, cache, zod)
│   │   ├── migrations/      # 54 Append-Only MySQL Migrations
│   │   ├── models/          # 40 Sequelize Models
│   │   ├── repositories/    # ProductRepository
│   │   ├── routes/          # 36 Express 5 Routers (gồm SeoRouter /sitemap.xml, /robots.txt)
│   │   ├── seeders/         # Default users & attributes seeders
│   │   ├── services/        # 72 Services (ai, catalog, chat, common, compare, content, marketing, notification, order, product, shipping, system, user)
│   │   ├── utils/           # Helpers (AppError, jwtHelper, logger, priceHelper, loyaltyHelper...)
│   │   └── validators/      # Zod 4 schemas
│   └── tests/               # 52 Jest test files (unit + integration)
│
├── FrontEnd/
│   ├── src/
│   │   ├── Admin/           # 23 Admin pages, Shell, Sidebar, CommandPalette, Widgets
│   │   ├── api/             # Axios API modules
│   │   ├── components/
│   │   │   ├── ui/          # Design system primitives (Modal, SafeImage, BackToTopButton, SuccessBurst, CookieConsentBanner...)
│   │   │   ├── shared/      # Shared widgets, hooks, SharePopover, ConfirmDialog, DataTable
│   │   │   └── ...          # Header, Footer, Cart, Order, ProductCard (QuickViewModal), ChatBot...
│   │   ├── features/        # 15 feature-sliced modules (compare, loyalty, flash-sale, pc-builder, tech-hub, trade-in, warranty, live-chat...)
│   │   ├── locales/         # i18n JSON (vi/ & en/ — 8 namespaces gồm features.json)
│   │   ├── pages/           # 27 Storefront & Auth pages
│   │   ├── redux/           # Client UI state (user, cart, checkout)
│   │   ├── routes/          # UserRoutes & AdminRoutes (lazy loaded)
│   │   ├── styles/          # tokens.css, admin-tokens.css, motion.js
│   │   └── tests/           # 44 Vitest test files (200 tests)
│   └── vite.config.js       # Vite 7 + manualChunks code splitting
│
├── deploy/local/            # Kubernetes manifests (MySQL, Redis, BE, FE)
├── docs/                    # Architecture, API Reference, Audit Briefs, Roadmap & ADRs
└── scripts/                 # Monorepo quality gates (migration-gate.js)
```

---

## Cài đặt và Triển khai Local

### 1. Yêu cầu hệ thống
- **Node.js** `>= 22.x` kèm `npm`.
- **MySQL 8.0** (hoặc MariaDB tương thích).
- **Redis 6.x+** (tùy chọn ở local; khuyến nghị bật để dùng cache, singleflight, buffered counters, rate-limit phân tán và Socket.IO adapter).

### 2. Cài đặt & cấu hình `.env`

```bash
npm install
cp BackEnd/.env.example BackEnd/.env
cp FrontEnd/.env.example FrontEnd/.env
```

Cập nhật các biến kết nối MySQL (`DB_HOST`, `DB_PORT`, `DB_DATABASE_NAME`, `DB_USERNAME`, `DB_PASSWORD`), JWT secrets (`JWT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` >= 32 ký tự), và các secret tùy chọn (`GHN_WEBHOOK_SECRET`, `GHTK_WEBHOOK_SECRET`, `REDIS_URL`, `GEMINI_API_KEY`, `CLOUDINARY_*`, `SMTP_TLS_REJECT_UNAUTHORIZED`).

### 3. Khởi tạo Database (Migrate & Seed)

```bash
npm run db:migrate
npm run db:seed --prefix BackEnd   # tùy chọn
```

> Hệ thống áp dụng **Append-Only Migrations** — tuyệt đối không sửa/xóa các migration cũ trong `BackEnd/src/migrations/`.

### 4. Chạy Development

```bash
# Terminal 1 — BackEnd (http://localhost:8080)
npm run dev:backend

# Terminal 2 — FrontEnd (http://localhost:5173)
npm run dev:frontend
```

---

## Bảo mật, Thông báo & Hiệu năng

- **6-Layer Security Pipeline:** `rateLimiter -> authenticateToken (Fail-Closed 503) -> authorizeRole -> validate (Zod 4) -> checkResourceOwnership (IDOR) -> idempotencyGuard`.
- **Webhook & TLS Hardening:**
  - `POST /api/v1/shipping/webhook/:provider` xác thực HMAC-SHA256 / token bằng `crypto.timingSafeEqual` (fail-closed `503` ở production khi thiếu secret) và whitelist trạng thái vận đơn.
  - `EmailService` mặc định bật kiểm tra chứng chỉ TLS (`rejectUnauthorized: true`).
- **Real-time Notifications (Socket.IO + DB):** `NotificationService` phủ toàn diện các luồng Order, LiveChat, Contact, Inventory, ProductAlert, AbandonedCart, **Loyalty** (đổi thưởng & thay đổi điểm/hạng), **Invoice VAT**, **Shipping** (tạo vận đơn & webhook), **Warranty** (kích hoạt & yêu cầu/cập nhật), **Trade-In** và **ReviewReply**.
- **Hiệu suất Backend & Redis:**
  - `getOrSetCache(key, ttl, fetcher)` có singleflight in-process chống cache stampede.
  - `ArticleService` cache danh sách/chi tiết + đệm `viewCount` vào Redis hash `metrics:article_views` (kèm `flushArticleViewCounts()`).
  - `SeoRouter` sửa lỗi cache Redis, trả `200 OK` (`application/xml`) kèm `Cache-Control` cho `/sitemap.xml` và `/robots.txt`.
  - MySQL pool production mặc định `DB_POOL_MAX=20`, `DB_POOL_MIN=5`, `acquire=20000ms`.
- **Bundle Frontend (Vite 7 build gần nhất):** `index-*.js` `519.51 kB` (gzip `169.67 kB`), `react-vendor` `283.98 kB` (gzip `91.75 kB`), `UserRoutes` `265.24 kB` (gzip `71.66 kB`), `ui-vendor` `165.09 kB` (gzip `53.45 kB`), `vendor-recharts` `473.49 kB` (lazy).

---

## CI/CD & Quality Gates

Hệ thống gồm 3 GitHub Actions workflows + Dependabot:

1. **`.github/workflows/github_only_cicd.yml`** (chạy trên MySQL 8.0 + Redis 7 services):
   - **Migration Append-Only Gate** (`scripts/migration-gate.js`)
   - **Security Audit** (`npm audit --audit-level=moderate`)
   - **Backend** — idempotency migrate ×2, ESLint, Jest test suite (`52` files)
   - **Feature & Security Regression Gate** (gồm `auditFixes.test.js` & `smartSuggestionsAndI18n.test.js`)
   - **New Modules Smoke Check** (CMS, Loyalty, Shipping `verifyWebhookSignature`, Invoice, SEO, Redis helpers)
   - **Frontend** — ESLint, `tsc --noEmit`, `i18n:check` (`8` namespaces), Vitest (`44` files / `200` tests), `vite build`
   - **Docker Dry-Run / GHCR Push & GitHub Pages Deploy**
2. **`.github/workflows/security-scan.yml`** (PR/push + lịch `0 3 * * 1`):
   - `trivy-fs-scan`: quét `vuln,secret,misconfig` (`CRITICAL,HIGH`, report-only)
   - `workflow-and-i18n-guard`: kiểm tra nhanh `check-i18n.js` & `migration-gate.js`
3. **`.github/workflows/react-doctor.yml`**: phân tích chất lượng, bảo mật & hiệu năng React.
4. **`.github/dependabot.yml`**: tự động tạo PR cập nhật hàng tuần (gom nhóm) cho root, `BackEnd`, `FrontEnd` và `github-actions`.

Chạy toàn bộ kiểm tra local trước khi tạo PR:

```bash
npm run verify
# Gồm: migration:gate && lint && i18n:check && test && build
```

---

## Tài liệu nội bộ (`docs/`)

| Tài liệu | Nội dung |
| :--- | :--- |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Kiến trúc tổng thể Backend & Frontend |
| [API_REFERENCE.md](docs/API_REFERENCE.md) | Đặc tả API endpoints |
| [DEPLOYMENT_AND_OPERATIONS.md](docs/DEPLOYMENT_AND_OPERATIONS.md) | Hướng dẫn triển khai & vận hành |
| [00-upgrade-audit-brief.md](docs/00-upgrade-audit-brief.md) | Báo cáo audit nâng cấp hệ thống |
| [03-database-migration-safety.md](docs/03-database-migration-safety.md) | Quy chuẩn Append-Only Migrations |
| [04-api-contract-errors.md](docs/04-api-contract-errors.md) | Chuẩn Response Envelope & error codes |
| [05-design-system-ui-spec.md](docs/05-design-system-ui-spec.md) | Đặc tả Design System & UI tokens |
| [07-upgrade-roadmap.md](docs/07-upgrade-roadmap.md) | Lộ trình nâng cấp Phase 1–5 |

---

<div align="center">
  <p>Được xây dựng bởi <b>Nguyễn Trung Tiến</b></p>
  <p>
    <a href="https://github.com/Nguyen-Trung-Tien/TIENTECH-Shop">
      <img src="https://img.shields.io/badge/GitHub-TIENTECH--Shop-100000?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
    </a>
  </p>
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:1d4ed8,100:0f172a&height=100&section=footer" width="100%" />
</div>
