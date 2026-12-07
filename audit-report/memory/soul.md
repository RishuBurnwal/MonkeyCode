# Project understanding + current state

## What this project is
MonkeyCode is an AI software-engineering platform with:

- `backend/` - Go control plane (Echo, ent ORM, samber/do DI, Redis, PostgreSQL), module `github.com/chaitin/MonkeyCode/backend`.
- `frontend/` - React 19 + Vite console/landing site, dev server on port 11180.
- `mobile/` - Expo / React Native client.
- `desktop/` - Electron wrapper around the frontend.
- `main.py` - local one-command launcher (native PostgreSQL 5433 + Redis 6379 by default).
- `docs/` - documentation assets.

Core domains: users/teams, authentication (password, SMS, OAuth, OIDC, Apple, WeChat), tasks and ACP events, virtual machines/hosts, Git identities and Git bots, file/workspace management, model configuration, quotas/subscriptions, notifications, skills.

## Current state (2026-12-02)
- Detached HEAD at `fd025f90495a3c525415da1cedffcf2cc24952e1`.
- 490 tracked files modified and 10 untracked paths in the worktree (English-only translation pass, OSS DI fallbacks, new `main.py`); see `evidence/git-status-before.txt`.
- Local stack was started with `python main.py`; native PostgreSQL 5433, Redis 6379, backend 8888, frontend 11180.
- Previous session verified: frontend tests 258/258, mobile TypeScript clean + jest 24/24, Go build passes; Playwright login into console succeeds against native DB.

## Audit intent
Audit first, report bugs with evidence. Fixes, README, and GitHub push happen only after user approval.

## Audit result (2026-12-02)
Read-only audit complete. 5 confirmed bugs (locale wiring, wallet 404, invalid-detail UX, Account tab, clipped labels), 1 verified environment failure (Taskflow-dependent host listing), 3 observations, 4 rejected leads. Coverage: 43 features inventoried, 27 PASS, 6 FAIL, 10 blocked/not run; 282 automated tests passed. Full report: `reports/07-final-report.md`. Project files untouched (before/after git status differ only by `audit-report/`).
