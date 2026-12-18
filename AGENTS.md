# TIENTECH-Shop — AI Agent Governance Entrypoint

> **Single Source of Truth:** Toàn bộ quy chuẩn kỹ thuật, bảo mật, UI/UX và quyền thao tác file được quản lý tập trung tại [`.agents/rules/`](.agents/rules/) và [`.agents/skills/`](.agents/skills/). Mọi AI Agent và kỹ sư phần mềm **bắt buộc đọc và tuân thủ** trước khi chỉnh sửa mã nguồn.

---

## 1. Hệ Thống Luật Cốt Lõi (`.agents/rules/`)

| File Luật | Phạm vi áp dụng | Đặc tả gốc (`docs/`) |
| :--- | :--- | :--- |
| [`00-architecture.md`](.agents/rules/00-architecture.md) | Stack `Vite 7 + React 19 + Express 5 + MySQL 8 + Sequelize 6 + Redis`; phân tầng `routes → controllers → services → models` (BE) & `ui/ → shared/ → features/` (FE); chống trùng lặp. | `docs/00`, `docs/01`, `docs/03`, `docs/05` |
| [`01-code-standards.md`](.agents/rules/01-code-standards.md) | Chuẩn Response Envelope `{ success, data, meta }` / `{ success: false, error: { code, details } }`; cấm hardcode text lỗi BE; 100% `@tanstack/react-query`; Transaction & Token Efficiency. | `docs/04`, `docs/05`, `docs/07` |
| [`02-ui-ux-antiscroll.md`](.agents/rules/02-ui-ux-antiscroll.md) | Glassmorphic High-Tech + Bento Layout; Light/Dark; 5 trạng thái UI; `lucide-react` 100% (0 Emoji); Storefront Natural Scroll vs Admin `h-dvh`, `overflow-x-clip`, `min-w-0`, Modal `max-h-[90dvh]`. | `docs/05`, `docs/06` |
| [`03-security-rbac.md`](.agents/rules/03-security-rbac.md) | Pipeline `rateLimiter → authenticateToken (Fail-Closed 503) → authorizeRoles → validate (Zod) → checkResourceOwnership (IDOR) → idempotencyGuard`; Zod `.env` Fail-Fast; `npm audit`. | `docs/02`, `docs/04` |
| [`04-git-and-permissions.md`](.agents/rules/04-git-and-permissions.md) | Conventional Commits; Husky Pre-push Gate; `npm run verify`; Ma trận quyền 4 Tier (`BackEnd/src/`, `FrontEnd/src/`, `migrations/`, `.agents/rules/`, `.env`). | `docs/03`, `docs/07` |

---

## 2. Skill Routing & Priority (`.agents/skills/` — 13 Skills)

### Nguyên tắc ưu tiên cứng
1. **`.agents/rules/` luôn thắng tuyệt đối:** Nếu bất kỳ `SKILL.md` nào có hướng dẫn mâu thuẫn với `.agents/rules/`, **ưu tiên tuyệt đối `.agents/rules/`** và stack `Vite 7 + React 19 + Express 5 + MySQL 8 + Sequelize 6 + Redis + npm`.
2. **Nạp đúng ngữ cảnh (Context-Scoped Loading):** Agent chỉ đọc skill khớp đúng tác vụ hiện tại — **không** load toàn bộ 13 skills cùng lúc để tiết kiệm context window.

### Bảng Định Tuyến Skill Theo Giai Đoạn & Tình Huống

| Giai đoạn / Tình huống | Skill cần gọi (`.agents/skills/<name>/SKILL.md`) | Mục đích |
| :--- | :--- | :--- |
| **Phase 0 / Lập kế hoạch** | [`writing-plans`](.agents/skills/writing-plans/SKILL.md) | Tách task, chốt phạm vi trước khi đụng code. |
| **Phase 1 / Nâng cấp `npm` & CVE** | [`safe-dependency-upgrade`](.agents/skills/safe-dependency-upgrade/SKILL.md) | Nâng cấp `root → BackEnd → FrontEnd`, `npm audit --audit-level=moderate`. |
| **Phase 2 / Gộp module, BE & DB** | [`feature-consolidation`](.agents/skills/feature-consolidation/SKILL.md), [`backend-module-evolution`](.agents/skills/backend-module-evolution/SKILL.md) | Gộp AI Suite (`MERGE`), tách Redux vs TanStack Query, áp 6 lớp bảo mật & chống N+1. |
| **Phase 3 / FE & Glassmorphism** | [`frontend-ui-unification`](.agents/skills/frontend-ui-unification/SKILL.md), [`frontend-design`](.agents/skills/frontend-design/SKILL.md), [`react-best-practices`](.agents/skills/react-best-practices/SKILL.md) | Đồng bộ Light/Dark tokens, Anti-Scroll, 0 Emoji, tối ưu render React 19. |
| **Phase 4 / Dọn code & A11y** | [`feature-consolidation`](.agents/skills/feature-consolidation/SKILL.md), [`web-design-guidelines`](.agents/skills/web-design-guidelines/SKILL.md) | Đủ 5 trạng thái UI, A11y, xóa sạch `DEPRECATE_REMOVE`. |
| **Phase 5 / Nghiệm thu & Release** | [`qa-regression-security-audit`](.agents/skills/qa-regression-security-audit/SKILL.md), [`webapp-testing`](.agents/skills/webapp-testing/SKILL.md), [`verification-before-completion`](.agents/skills/verification-before-completion/SKILL.md) | Test thực tế luồng mua hàng/Admin, chặn báo xong ảo khi chưa pass `npm run verify`. |
| **Debug lỗi khó (500, VNPay, UI)** | [`systematic-debugging`](.agents/skills/systematic-debugging/SKILL.md) | Tìm đúng root cause trước khi sửa. |
| **Viết tính năng mới / Tiền / Kho** | [`test-driven-development`](.agents/skills/test-driven-development/SKILL.md) | Viết test Jest/Vitest trước rồi mới implement. |

---

## 3. Nguyên Tắc Bất Biến & Lệnh Kiểm Chứng (Quality Baseline)
- **Không tự ý đổi Stack:** Giữ nguyên `Vite 7 + React 19 + Express 5 + MySQL 8 + Sequelize 6 + Redis` (`npm`).
- **Fail-Closed & Zero IDOR:** Mọi route bảo vệ đi qua đủ 6 lớp middleware; BE chỉ trả `error.code` (`UPPER_SNAKE_CASE`), FE dịch qua `i18next`.
- **An toàn dữ liệu:** Ghi đa bảng dùng `db.sequelize.transaction()`; migration **append-only**; cấm đọc/ghi `.env` hoặc `*.key`.
- **Quality Gate:** Chạy từ thư mục gốc monorepo trước khi commit/push hoặc báo cáo hoàn tất:
```bash
npm run verify
```
