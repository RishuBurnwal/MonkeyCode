# 07 - Final audit report

## A. Audit summary

- **Repository:** `C:\Users\rishu\Desktop\MonkeyCode`
- **Commit:** `fd025f90495a3c525415da1cedffcf2cc24952e1` (detached HEAD)
- **Worktree:** 490 modified files + 10 untracked paths before the audit (English translation pass, OSS fallbacks, `main.py`); the audit added only `audit-report/` (verified by before/after `git status`).
- **Environment:** Windows 11, Go 1.27, Node 24.22, pnpm 10.33, PostgreSQL 16 on 5433, Redis 8.10 on 6379, backend 8888, frontend 11180.
- **Mode:** read-only audit; no project file was modified.

### Results by severity

| Category | Count |
|----------|-------|
| Confirmed bugs | 5 (BUG-001, 002, 004, 005, 006) |
| Verified failures, root cause open | 1 (BUG-003, missing Taskflow) |
| Code-health observations | 3 (O-01, O-02, O-03) |
| Rejected leads | 4 |
| Release blockers (local self-host) | 2 (taskflow/hosts; wallet noise) |

### Coverage (executed scope)

- Features inventoried: 43; PASS 27; FAIL 6; BLOCKED/NOT RUN/N/A 10.
- UI routes exercised: 25/25 planned.
- Settings sections exercised: 8/8.
- HTTP probes: 26.
- Automated tests: 282 passed (258 frontend + 24 mobile) + 4 Go packages.
- Browser page exceptions: 0.

> This is not "no bugs exist". Task execution, live integrations, payments, DB migrations, multi-tenant RBAC, mobile device, and desktop were not executed.

### Top release risks

1. **Taskflow dependency** — without `TASKFLOW_SERVER`, hosts/VM/Git-bot/manager host features fail with generic 500s (BUG-003). This blocks the core "AI task" promise in a fresh self-host.
2. **Wallet/quota** — OSS backend has no wallet endpoints; the console still calls them and shows 404 toasts on every load (BUG-002).
3. **Broken error localization** — 401/403 responses expose i18n lookup errors and trace IDs (BUG-001).
4. **Untested execution path** — no task was actually started, so agent execution, VM lifecycle, quota charging, and cancellation remain unknown.

## B. Confirmed bug register

| ID | Title | Severity | Priority | Area | User impact | Evidence |
|----|-------|----------|----------|------|-------------|----------|
| BUG-001 | Standalone server does not load errcode locales | Low | P2 | API/i18n | 401/403 show `message "err-unauthorized" not found...` | `api-probes.json`, `security-probe.json` |
| BUG-002 | Wallet endpoints 404 but called on console load | Medium | P2 | FE/BE contract | Toast `v1UsersWalletList request failed: Not Found`; quota/check-in broken | `api-probes.json`, `e2e-dialogs.json` |
| BUG-003 | Host list fails without Taskflow | High | P1 (local) | Integration | Git bots page, manager settings show `Internal server error`; host/VM unusable | backend log, `api-probes.json`, `e2e-dialogs.json` |
| BUG-004 | Invalid task/project URLs show generic "Unknown" | Low | P3 | FE error states | User cannot tell the item does not exist | `e2e-flows.json` |
| BUG-005 | Account tab shows sign-in prompt while signed in | Low | P3 | FE UX | Confusing; no profile/logout there | `settings-account.png` |
| BUG-006 | Settings labels/menu items clipped | Low | P4 | UI layout | "Development e...", "Bind GitHub identit..." | `settings-hosts.png`, `git-bind-dialog.png` |

Full details, repro steps, root cause, connected nodes, disproof attempts and fix direction: `05-findings-ledger.md`.

### Root-cause highlights

- **BUG-001:** `main.go:32` calls `RegisterInfra(injector)` with no web instance; `register.go:66-72` creates `web.New()` with only library default locale. `bridge.go:119` is the correct pattern but is not used by the standalone binary.
- **BUG-002:** `data-provider.tsx:314-357` gates only on `IS_OFFLINE_EDITION`; server edition is `private`; no wallet routes exist in `backend/**`.
- **BUG-003:** `host.go:287-294` calls Taskflow `IsOnline`; `TASKFLOW_SERVER` points to a closed port; no degraded-mode handling.
- **BUG-004:** detail pages do not branch on API `code !== 0`.
- **BUG-005:** `settings-dialog.tsx:70-85` unconditionally renders the anonymous sign-in card.
- **BUG-006:** fixed `w-44` sidebar and dropdown width without truncation/tooltip.

## C. Other sections

### Verified failures (root cause open)
- BUG-003 is environment-dependent: the code path is correct for a configured Taskflow, but the OSS stack cannot supply it. Treat as a deployment/product gap, not a logic error.

### Unverified leads / requirement clarifications
- **Duplicate email rows:** two users share `admin@monkeycode.local` (enterprise + subaccount). User and Admin login tabs select different rows; this appears intentional but is undocumented. No bug proven.
- **Add project requires Git identity:** local-only projects are impossible from the UI. May be by design; needs product clarification.
- **Manager license redirect:** online edition redirects `/manager/license` → overview. Expected gating.
- **Session `Secure=false`:** expected on HTTP localhost; production TLS configuration was not tested.

### Code-health / partial implementations
- OSS wallet/check-in removed from backend but still referenced by frontend.
- Taskflow-dependent UI lacks a "service unavailable" state.
- Account settings section is a placeholder.
- 490-file uncommitted translation diff makes `git blame`/review hard; not a runtime bug.

### Blocked / not run (exact reason)
| Area | Reason | Remaining step |
|------|--------|----------------|
| Task execution / VM lifecycle | Taskflow absent (H5 side effects) | Provide Taskflow or approve a sandbox run |
| Email/SMS/WeChat notifications | H5, no credentials | Approve one test recipient |
| GitHub/GitLab/Gitee/Gitea OAuth | H5, no app credentials | Approve test app + account |
| LLM calls | H5, no API key | Approve provider + budget |
| Payments/license | H5, edition lacks API | Sandbox account + approval |
| Full `go test ./...` | CGO/sqlite toolchain missing | Enable CGO or exclude DB tests |
| Desktop build/auto-update | Not attempted | Run `pnpm build` + installer test |
| Mobile device flows | Not attempted | Expo device/emulator run |

## D. Domain verdicts

| Module | Verdict | Evidence |
|--------|---------|----------|
| WEB-FE | Partially verified | `e2e-*.json`, screenshots |
| API/BACKEND | Partially verified | `api-probes.json` |
| DB/DATA | Not verified (static) | migrations not executed |
| AUTH/SECURITY | Partially verified | `security-probe.json` |
| ASYNC/JOBS/INTEGRATIONS | Blocked | taskflow log |
| AI/LLM | Not verified | no provider key |
| REALTIME/MEDIA | Not verified | no VM |
| CLI/DESKTOP/MOBILE | Partially verified | launcher + mobile tests |
| PAYMENTS/MONEY | N/A / blocked | 404 wallet/license |
| INFRA/CI/DEPLOY | Partially verified | files inspected |
| DOCS/CLAIMS | Partially verified | claims table in `06-domain-audits.md` |

## E. Docs-claims table

| Claim | Verified? | Note |
|-------|-----------|------|
| Fully open source | Yes | repository code present |
| One-command self-host | Partial | `python main.py` works with native PG/Redis; taskflow still required |
| Cloud dev environments | No | taskflow missing locally |
| Broad model support | No | bind UI only; no provider calls |
| Native mobile support | Partial | typecheck + 24 tests, no device |
| Private offline deployment | No | offline edition not built |
| Team collaboration / RBAC | Partial | API separation tested; multi-role not |
| 258 frontend / 24 mobile tests | Yes | executed |

## F. Appendices

### Evidence index
`evidence/git-status-before.txt`, `git-status-after.txt`, `environment.json`, `fingerprint.json`, `frontend-test-output.txt`, `mobile-test-output.txt`, `backend-unit-output.txt`, `frontend-tsc-output.txt`, `e2e-discovery.json`, `e2e-flows.json`, `e2e-dialogs.json`, `e2e-settings.json`, `e2e-validation.json`, `api-probes.json`, `security-probe.json`, plus screenshots (`settings-*.png`, `manager-*.png`, `*-dialog.png`).

### Coverage matrix
`04-coverage-matrix.md`.

### Prioritized next steps (suggestions only)
1. Fix BUG-001 (locale wiring) — small, high clarity.
2. Gate or stub wallet endpoints (BUG-002) — removes recurring console errors.
3. Add degraded Taskflow handling (BUG-003) — clear message instead of 500; document requirement in README.
4. Fix detail-page not-found states (BUG-004) and Account section (BUG-005).
5. Add regression tests for the above.
6. Only then apply the broader fix/README/push work requested earlier.

## Audit completeness

**PARTIAL AUDIT** by design: live integrations and execution paths are blocked by H5/external services. Executed scope is documented above; unexecuted areas are explicitly listed and must not be read as "working".
