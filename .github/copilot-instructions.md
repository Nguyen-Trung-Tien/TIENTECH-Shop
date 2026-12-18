# TIENTECH-Shop — GitHub Copilot Workspace Instructions

> **Single Source of Truth:** Follow [`AGENTS.md`](../AGENTS.md), [`.agents/rules/`](../.agents/rules/), and [`.agents/skills/`](../.agents/skills/) strictly before modifying code.

## 1. Core Rules (`.agents/rules/`)
- **Architecture (`00-architecture.md`):** Locked stack `Vite 7 + React 19 + Express 5 + MySQL 8 + Sequelize 6 + Redis` (`npm`). BE 4 layers (`routes → controllers → services → models`); FE 3 layers (`ui/ → shared/ → features/`). Check `docs/01-feature-consolidation-and-evolution-spec.md` before adding modules/routes/components.
- **Code Standards (`01-code-standards.md`):** Envelope `{ success, data, meta }` / `{ success: false, error: { code, details }, meta }` (sole exception: VNPay IPN `{ RspCode, Message }`). Never hardcode error strings in BE (`UPPER_SNAKE_CASE` -> `i18next`). 100% `@tanstack/react-query` (zero `useEffect` API fetches). Wrap multi-table writes in `db.sequelize.transaction()`.
- **UI/UX & Anti-Scroll (`02-ui-ux-antiscroll.md`):** Glassmorphic Light/Dark tokens, 5 UI states, **0 Emoji** (`lucide-react` 100%), Storefront Natural Scroll vs Admin `h-dvh overflow-x-clip`, `min-w-0`, Modal `max-h-[90dvh]`.
- **Security & RBAC (`03-security-rbac.md`):** 6-layer pipeline (`rateLimiter → authenticateToken (Fail-Closed 503) → authorizeRoles → validate (Zod) → checkResourceOwnership → idempotencyGuard`), Zod `.env` Fail-Fast, `npm audit --audit-level=moderate`.
- **Git & Permissions (`04-git-and-permissions.md`):** Conventional Commits, Husky, `npm run verify`. Tier 1: `BackEnd/src/`, `FrontEnd/src/`, `docs/`, `tests/`; Tier 2: `BackEnd/src/migrations/` (Create-Only); Tier 3: `.agents/rules/`, CI configs, `package-lock.json` (Read-Only); Tier 4: `.env`, `*.key` (Prohibited).

## 2. Skill Routing & Priority (`.agents/skills/`)
1. **`.agents/rules/` always overrides any `SKILL.md`** on conflict.
2. **Context-Scoped Loading:** Load only the skill(s) relevant to the current task (see routing table in `AGENTS.md`):
   - **Internal (5):** `safe-dependency-upgrade`, `feature-consolidation`, `backend-module-evolution`, `frontend-ui-unification`, `qa-regression-security-audit`.
   - **Curated (8):** `writing-plans`, `systematic-debugging`, `test-driven-development`, `verification-before-completion`, `frontend-design`, `webapp-testing`, `react-best-practices`, `web-design-guidelines`.

## 3. Verification Gate
```bash
npm run verify
```
