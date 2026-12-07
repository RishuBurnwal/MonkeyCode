# 09 - AI context (standalone summary)

Project: MonkeyCode. Go backend (`backend/`, Echo-like `GoYoko/web`, ent, PostgreSQL, Redis), React/Vite frontend (`frontend/`), Expo mobile (`mobile/`), Electron desktop (`desktop/`), Python launcher (`main.py`).

Audit date: 2026-12-02. Commit `fd025f9`, detached HEAD. Worktree had 490 modified files before audit; audit added only `audit-report/`.

Runtime used: native PostgreSQL 5433, Redis 6379, backend 8888, frontend 11180. No Docker. Admin login `admin@monkeycode.local`; password not stored.

Executed: 258 frontend node tests, 24 mobile jest tests, 4 Go packages, `go build`, `tsc`, 25-route Playwright sweep, 8/8 settings sections, 26 API/security probes, user+manager logins.

Key confirmed issues:

1. `BUG-001` standalone server lacks errcode locale wiring → 401/403 bodies say `message "err-unauthorized" not found in language "zh"`. Files: `backend/cmd/server/main.go:32`, `backend/pkg/register.go:66-72`; correct pattern in `backend/bridge.go:119`.
2. `BUG-002` wallet/check-in endpoints 404 in OSS but frontend calls them on every console load; toast "v1UsersWalletList request failed: Not Found". File: `frontend/src/components/console/data-provider.tsx:314-357`.
3. `BUG-003` host list calls Taskflow at 127.0.0.1:7000; service absent → HTTP 200/body code 500; Git bots + manager settings show raw "Internal server error". File: `backend/biz/host/usecase/host.go:287-294`.
4. `BUG-004` random task/project UUIDs → 400 + generic "Unknown" page.
5. `BUG-005` Settings → Account shows "Open sign-in page" while authenticated. File: `settings-dialog.tsx:70-85`.
6. `BUG-006` clipped settings labels/menu items at 1440px.

Non-issues: `/users/status` 401 before login is expected; browser `contentscript.js` warnings are from an extension; HTTP 200 + body code 500 is the GoYoko/web framework contract; theme toggle works and persists; empty-form submits are correctly disabled.

Blocked: task execution, email/SMS/WeChat, OAuth binds, LLM calls, payments/license, desktop package, mobile device. See `08-live-test-request-pack.md`.

Next action chosen by user: audit first, then fixes, README, and push to a new GitHub repo (repo name/approval pending). Do not push or edit project files until approved.
