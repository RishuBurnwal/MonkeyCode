# 00 - Baseline

Date: 2026-12-02 (local)
Repository: `C:\Users\rishu\Desktop\MonkeyCode`

## Git state before audit

| Item | Value |
|------|-------|
| Branch | detached `HEAD` |
| Commit | `fd025f90495a3c525415da1cedffcf2cc24952e1` |
| Tracked modified files | 490 |
| Untracked paths | 10 (incl. `main.py`, OSS fallback files, `.ohmyagent/`, `SOUL.md`) |
| Status lines | 503 |

Full snapshot: `evidence/git-status-before.txt`. Environment: `evidence/environment.json`.

> The worktree already contained a large English-only translation pass plus OSS additions before this audit. Nothing in the project tree was modified by the audit.

## Toolchain

| Tool | Version |
|------|---------|
| Go | 1.27.0 windows/amd64 |
| Node | v24.22.0 |
| pnpm | 10.33.0 |
| Python | 3.15.0 |
| PostgreSQL | 16.16 (server on 5433) |
| Redis | 8.10.3 native on 6379 |
| Playwright | Python package, Chromium 1255 |

## Baseline checks executed

| Check | Command | Result | Evidence |
|-------|---------|--------|----------|
| Go build | `cd backend && go build ./...` | PASS [EXECUTED] | session log 2026-12-02 |
| Backend unit tests | `go test ./pkg/kbqa ./biz/task/service ./consts ./errcode` | PASS [EXECUTED] | session log |
| Frontend typecheck | `cd frontend && npx tsc -b` | PASS [EXECUTED] | session log |
| Frontend production build | `npx vite build --mode online` | PASS (chunk-size warnings only) [EXECUTED] | session log |
| Frontend tests | `node --test test/*.test.ts test/*.test.mjs` | 258/258 PASS [EXECUTED] | session log |
| Mobile typecheck | `cd mobile && npx tsc --noEmit` | PASS after fixing truncated regex [EXECUTED] | session log |
| Mobile tests | `npx jest --ci` | 24/24 PASS [EXECUTED] | session log |
| Desktop/mobile JS syntax | `node --check` across 12 files | PASS [EXECUTED] | session log |
| Launcher | `python main.py` | PASS: web/API/Redis/Postgres OK [EXECUTED] | session log 2026-12-02 |
| Browser login | Playwright headless, admin account | PASS, console + files render [EXECUTED] | screenshots in session log |

## Known pre-audit observations

- `v1UsersWalletList` returns 404 after login (OSS edition has no wallet endpoint).
- `/api/v1/users/status` returns 401 before authentication (expected pre-login request).
- Browser console shows `MaxListenersExceededWarning` / `ObjectMultiplex` from `contentscript.js`; that file belongs to the browser extension, not the repository.
- Go SQLite-backed repository tests cannot compile without CGO (`go-sqlite3`), so DB-layer `go test ./...` is partially blocked.
