# TIENTECH-Shop — AI Agent Governance Entrypoint

> **Single Source of Truth:** Toàn bộ quy chuẩn kỹ thuật, bảo mật, UI/UX và quyền thao tác file được quản lý tập trung tại [`.agents/rules/`](.agents/rules/). Mọi AI Agent và kỹ sư phần mềm **bắt buộc đọc và tuân thủ** các tài liệu dưới đây trước khi chỉnh sửa mã nguồn.

---

## 1. Hệ Thống Luật Cốt Lõi (`.agents/rules/`)

| File Luật | Phạm vi áp dụng | Đặc tả gốc (`docs/`) |
| :--- | :--- | :--- |
| [`00-architecture.md`](.agents/rules/00-architecture.md) | Stack `Vite + React 19 + Express 5 + MySQL + Sequelize`; phân tầng `routes → controllers → services → models` (BE) và `ui/ → shared/ → features/` (FE); Soft Delete & DB. | `docs/00`, `docs/01`, `docs/03`, `docs/05` |
| [`01-code-standards.md`](.agents/rules/01-code-standards.md) | Chuẩn Response Envelope `{ success, data, meta }` / `{ success: false, error: { code, details } }`; cấm hardcode text lỗi BE; cấm `useEffect` fetch ở FE; Transaction & Token Efficiency. | `docs/04`, `docs/05`, `docs/06` |
| [`02-ui-ux-antiscroll.md`](.agents/rules/02-ui-ux-antiscroll.md) | `lucide-react` 100% (cấm emoji & Unicode thô); Light/Dark mode; App Shell `h-dvh`, `overflow-x-clip`, `min-w-0`, Modal `max-h-[90dvh]`. | `docs/05`, `docs/01` |
| [`03-security-rbac.md`](.agents/rules/03-security-rbac.md) | Pipeline `rateLimiter → authenticateToken (Fail-Closed 503) → authorizeRoles → validate → checkResourceOwnership (IDOR) → idempotencyGuard`; Zod `.env` Fail-Fast. | `docs/02`, `docs/04` |
| [`04-git-and-permissions.md`](.agents/rules/04-git-and-permissions.md) | Conventional Commits; Husky Pre-push Gate; Ma trận quyền thao tác file (Tier 1 Read/Write, Tier 2 Create-Only, Tier 3 Read-Only, Tier 4 Prohibited). | `docs/03`, `docs/06` |

---

## 2. Nguyên Tắc Bất Biến (Quick Guardrails)
- **Không tự ý đổi Stack:** Giữ nguyên `Vite + React JS + Express + MySQL + Sequelize + Redis`.
- **Fail-Closed & Zero IDOR:** Mọi route bảo vệ phải đi qua `authenticateToken`, `authorizeRoles`, `validate`, và `checkResourceOwnership`.
- **API & i18n:** BE chỉ trả `error.code` (`UPPER_SNAKE_CASE`); FE dịch qua `i18next` và quản lý Server State 100% qua `@tanstack/react-query`.
- **An toàn dữ liệu:** Thao tác ghi đa bảng bắt buộc dùng `db.sequelize.transaction()`; migration chỉ **append-only**.
- **Bảo mật file nhạy cảm:** Tuyệt đối không đọc/ghi `.env` hoặc `*.key`; mọi biến mẫu chỉ cập nhật ở `BackEnd/.env.example` và `FrontEnd/.env.example` với placeholder `CHANGE_ME`.

---

## 3. Lệnh Kiểm Chứng Monorepo (Quality Baseline)
Chạy từ thư mục gốc trước khi commit/push hoặc báo cáo hoàn tất:
```bash
npm run lint && npm run test && npm run build
```
