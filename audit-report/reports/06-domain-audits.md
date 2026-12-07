# 06 - Domain audits

## [WEB-FE] Frontend / UX

**Verdict: Partially verified**

- 25 routes loaded in a real Chromium session; 8/8 settings sections opened.
- Theme: light/dark/system dropdown works; dark persists across reload (`localStorage: dark`).
- Empty-state validation: task start, project create, model save, and notification receiver all disable submit until required data exists; MCP shows a required-name toast.
- Broken/weak states: invalid task/project IDs show a generic "Unknown" screen (BUG-004); Account tab shows sign-in prompt while logged in (BUG-005); fixed-width nav/menu clipping (BUG-006).
- Console errors are dominated by expected pre-auth 401 (`users/status`) and OSS 404 (`wallet`); no page JS exceptions were observed (`page_errors: 0` across 25 routes).
- Not verified: responsive mobile web layouts, keyboard-only navigation, screen-reader labels, 4K/zoom layouts.

## [API/BACKEND] API contract and authz

**Verdict: Partially verified**

- Anonymous access to protected routes returns 401 (`users/status`, `hosts`, `tasks`, `projects`, `teams/*`).
- User sessions cannot call team/manager APIs (401); manager sessions cannot call user APIs (401).
- Login without captcha is rejected with 403.
- Error i18n is broken in the standalone binary (BUG-001).
- Handler errors use HTTP 200 with body `code: 500` (framework contract, O-02); clients must check `code`.
- Not verified: rate limits, pagination boundaries, upload validation, OpenAPI drift, SQL injection probes (no source review of every query), websocket auth.

## [DB/DATA]

**Verdict: Not verified (static only)**

- PostgreSQL 5433 reachable; ent queries executed for users, teams, tasks, projects, models, hosts.
- 54 SQL migration files and 905 Go files (ent generated code dominates) were not line-reviewed.
- No schema-vs-migration drift check, no transaction rollback test, no backup/restore test.
- Test data: one team, two users sharing `admin@monkeycode.local` (enterprise + subaccount) — intentional seed pattern but worth documenting because user/admin tabs select different rows.

## [AUTH/SECURITY]

**Verdict: Partially verified (defensive scope)**

- Session cookie: `HttpOnly=true`, `SameSite=Lax`, `Secure=false` on local HTTP (expected locally; must be true behind TLS).
- Captcha enforced for password login.
- CORS preflight from `http://evil.example` returned no `Access-Control-Allow-Origin`.
- Manager/user API separation holds for tested endpoints.
- No `pprof`/`metrics` exposure found at `/debug/pprof/` or `/metrics`.
- Not verified: password reset token flow, OAuth/OIDC state validation, rate limiting, session fixation, tenant isolation across multiple teams, secret scanning of the 490-file diff.

## [ASYNC/JOBS/INTEGRATIONS]

**Verdict: Blocked**

- Taskflow integration is unreachable (`127.0.0.1:7000` refused), so host/VM/task execution paths cannot be exercised (BUG-003).
- Notification receiver UI exists; actual email/webhook delivery was not triggered (H5).
- Git provider bind dialogs exist; OAuth round-trips were not executed (H5).
- Manager audit log shows `team_user_login` entries, so audit logging works for login events.

## [AI/LLM]

**Verdict: Not verified**

- Model bind dialog exposes interface type, API URL, token, model, context/output length, reasoning toggle, image recognition.
- No provider key configured; no LLM call was made. Prompt-injection resistance, token caps, fallback behavior, and cost guards remain untested.
- Task prompt flow exists but starting a real task requires taskflow (blocked).

## [REALTIME/MEDIA]

**Verdict: Not verified**

- Terminal page loads and shows "Connection not established"; no host/VM available to open a terminal.
- WebSocket auth and message handling were not exercised.

## [CLI/DESKTOP/MOBILE]

**Verdict: Partially verified**

- `main.py` launcher executed end-to-end: native PG/Redis/backend/frontend, browser open, demo checks pass.
- Mobile: TypeScript clean, 24/24 jest tests pass; no device/emulator run.
- Desktop: Electron packaging and auto-update not executed; CI workflow inspected only.

## [PAYMENTS/MONEY]

**Verdict: Not applicable / blocked**

- OSS backend has no wallet endpoints (BUG-002). Subscription/license APIs return 404 in this edition; manager license route redirects to overview. No payment flow was executed.

## [INFRA/CI/DEPLOY]

**Verdict: Partially verified**

- Local native stack works; Docker Compose and GitHub Actions were inspected, not executed.
- `build.yml`, `electron-release.yml`, `ios-testflight-upload.yml` exist; CI status not queried.
- Taskflow absence is the main deployment gap for self-hosting.

## [DOCS/CLAIMS]

**Verdict: Partially verified**

| Claim | Source | Verified? | Evidence |
|-------|--------|-----------|----------|
| Open-source core | README | Yes (repository) | code present |
| One-command self-host | README/online install | No | install URL not executed; local `main.py` works only with native DB/Redis |
| Cloud development environments | README | No | taskflow missing locally |
| Broad model support | README | No | UI exists, no provider calls |
| Native mobile support | README | Partial | typecheck + 24 tests only |
| Private offline deployment | README | No | offline edition not built/run |
| Team collaboration / RBAC | README | Partial | manager/user API split tested, multi-role not |
| 258 frontend tests, 24 mobile tests | test files | Yes | executed 2026-12-02 |

## Phase 6 - Settings audit detail

| Setting | Default / observed | Persistence | Runtime effect | Verdict |
|---------|--------------------|-------------|----------------|---------|
| Theme | light; menu Light/Dark/System | localStorage `monkeycode-theme`, survives reload | html `dark` class applied | PASS |
| Task concurrency | 3 | server-side policy | not changed | INSPECTED |
| Auto sleep | 0.17 h | server-side policy | not changed | INSPECTED |
| Auto recycle | 168 h | server-side policy | not changed | INSPECTED |
| Git identities | unbound | server-side | binds via OAuth, not executed | INSPECTED |
| MCP built-in server | `http://localhost:8888/mcp` | server-side | lists tools; currently none | PASS (UI) |
| AI model | none | server-side | bind dialog; no model saved | INSPECTED |
| System images | none | server-side | bind dialog; no image saved | INSPECTED |
| Hosts | none; hosts API 500 | server-side | broken locally | FAIL (env) |
| Development environments | none | server-side | empty state | PASS |
| Notifications | no receivers | server-side | add-receiver form validates | PASS (UI) |
| Account | sign-in prompt | n/a | wrong for authenticated user | FAIL |
| Enterprise sign-in | disabled; issuer empty; password sign-in allowed | server-side | OIDC not executed | INSPECTED |
| Wallet/quota | n/a | n/a | 404 on load | FAIL |

Boundary/invalid-value tests performed: empty prompt, empty project, empty receiver, empty model save, empty MCP name, wrong password, random UUID detail routes. No destructive setting writes were performed.
