# TIENTECH-Shop — AI Agent Governance Entrypoint (Claude)

> **Single Source of Truth:** Toàn bộ quy chuẩn và danh mục 13 skills nằm tại [`AGENTS.md`](AGENTS.md), [`.agents/rules/`](.agents/rules/) và [`.agents/skills/`](.agents/skills/).

## 1. Hệ Thống Luật Cốt Lõi (`.agents/rules/`)
- [`00-architecture.md`](.agents/rules/00-architecture.md): Stack `Vite 7 + React 19 + Express 5 + MySQL 8 + Sequelize 6 + Redis` (`npm`), BE 4 lớp, FE 3 lớp, chống trùng lặp.
- [`01-code-standards.md`](.agents/rules/01-code-standards.md): Envelope `{ success, data, meta }` / `{ success: false, error: { code, details } }`, `UPPER_SNAKE_CASE` -> `i18next`, 100% `@tanstack/react-query`, `db.sequelize.transaction()`.
- [`02-ui-ux-antiscroll.md`](.agents/rules/02-ui-ux-antiscroll.md): Glassmorphic Light/Dark, 5 trạng thái UI, `lucide-react` 100% (0 Emoji), Storefront Natural Scroll vs Admin `h-dvh overflow-x-clip`, `min-w-0`, Modal `max-h-[90dvh]`.
- [`03-security-rbac.md`](.agents/rules/03-security-rbac.md): 6 lớp (`Fail-Closed 503`, `Zod`, `checkResourceOwnership`, `idempotencyGuard`), Zod `.env`, `npm audit --audit-level=moderate`.
- [`04-git-and-permissions.md`](.agents/rules/04-git-and-permissions.md): Conventional Commits, Husky Pre-push, `npm run verify`, Ma trận quyền 4 Tier.

## 2. Skill Routing & Priority (`.agents/skills/`)
1. **Ưu tiên tuyệt đối `.agents/rules/`:** Nếu bất kỳ `SKILL.md` nào mâu thuẫn với `.agents/rules/`, `.agents/rules/` luôn thắng.
2. **Nạp đúng ngữ cảnh:** Chỉ đọc skill khớp tác vụ (xem bảng định tuyến đầy đủ trong [`AGENTS.md`](AGENTS.md)):
   - **Nội bộ (5):** `safe-dependency-upgrade`, `feature-consolidation`, `backend-module-evolution`, `frontend-ui-unification`, `qa-regression-security-audit`.
   - **Chuyên sâu (8):** `writing-plans`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `frontend-design`, `webapp-testing`, `react-best-practices`, `web-design-guidelines`.

## 3. Lệnh Kiểm Chứng Monorepo
```bash
npm run verify
```
