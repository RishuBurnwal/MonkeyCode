# 05 - Findings ledger

All findings were reproduced in the current worktree unless labelled otherwise.

---

## BUG-001 - Standalone server never loads errcode locales; API errors return i18n lookup failures

- **Status:** CONFIRMED BUG
- **Priority:** P2
- **Severity:** Low (user-facing error text; internal key/trace leak)
- **Category:** Backend / i18n / API errors
- **Where:** `backend/cmd/server/main.go:32`, `backend/pkg/register.go:66-72`, contrast `backend/bridge.go:119-120`
- **Evidence:** `evidence/api-probes.json`, `evidence/security-probe.json`

**Expected:** A 401/403 returns a human-readable localized message ("Unauthorized" / "Forbidden").
**Actual:** `{"code":401,"message":"message \"err-unauthorized\" not found in language \"zh\" [trace_id: ...]"}`
and `{"code":403,"message":"message \"err-forbidden\" not found in language \"zh\" ..."}`.

**Reproduction [EXECUTED]:**
1. `GET http://localhost:8888/api/v1/users/status` without a cookie → 401 with the broken message.
2. `POST /api/v1/users/password-login` without a captcha token → 403 with the broken message.

**Disproof attempts:** The same `errcode` package tests pass because they construct their own localizer (`backend/errcode/errcode_test.go:18`). The bridge path (`backend/bridge.go:119`) sets the localizer and works; the standalone binary path does not.
**Root cause:** `pkg.RegisterInfra` creates `web.New()` when no web instance is passed. `web.New()` loads only the library's `default.*.toml`, which lacks project keys. `main.go` calls `RegisterInfra(injector)` with no web instance and never calls `SetLocale`.
**Connected nodes:** all `web.NewErr` call sites inherit the default localizer (401/403, captcha, validation). `bridge.go` is unaffected.
**Minimal fix direction:** create the web instance in `RegisterInfra` (or `main.go`), call `locale.NewLocalizerWithFile(language.Chinese, errcode.LocalFS, []string{"locale.zh.toml", "locale.en.toml"})`, and `SetLocale` before serving.
**Regression test idea:** start the standalone handler with no web argument and assert the 401 message is exactly "Unauthorized" or "未授权", not an i18n error.

**ELI10:** School ke notice board par sab messages English mein likhe hain, lekin gatekeeper ke paas sirf maths ki book hai. Isliye error aane par wo "message not found" bolta hai — asli "Unauthorized" nahi.

---

## BUG-002 - Wallet endpoints are missing in OSS backend but called on every console load

- **Status:** CONFIRMED BUG
- **Priority:** P2
- **Severity:** Medium (visible error toast on every console load; quota/check-in broken)
- **Category:** Frontend/Backend contract, edition gating
- **Where:** `frontend/src/components/console/data-provider.tsx:314-327` and `:330-357`
- **Evidence:** `evidence/api-probes.json`, `evidence/e2e-dialogs.json`, `evidence/e2e-flows.json`

**Expected:** Either the wallet endpoints exist, or the UI does not call them when the edition does not provide them.
**Actual:** `GET /api/v1/users/wallet` → 404, `GET /api/v1/users/wallet/checkin` → 404, repeated on every console load. UI toast: `v1UsersWalletList request failed: Not Found`; daily quota shows 0.
**Reproduction [EXECUTED]:** log in as `admin@monkeycode.local`, open `/console/tasks`; network log shows 6× 404 for each wallet route across navigation.
**Disproof attempts:** `IS_OFFLINE_EDITION` is false because the server reports edition `private`; the frontend gate only checks that one flag. No wallet route exists anywhere in `backend/**/*.go`.
**Root cause:** edition/capability mismatch: frontend assumes wallet for all non-offline editions, OSS build does not register wallet endpoints.
**Connected nodes:** nav balance, daily quota card, check-in action, `serverConfig.edition`.
**Minimal fix direction:** gate wallet calls on an explicit capability from `/server/config` (e.g. `edition !== "oss"`), or register stub endpoints returning empty data.
**Regression test idea:** in OSS edition, mount console with a mocked 404 wallet route and assert no error toast and quota card renders an empty state.

**ELI10:** Ghar mein fridge hai hi nahi, lekin har subah koi dudh lene fridge kholta hai aur "fridge not found" chillata hai. Ya to fridge lago, ya aawaz band karo.

---

## BUG-003 - Host listing fails without Taskflow; Git bots and manager settings show raw 500 errors

- **Status:** VERIFIED FAILURE - ROOT CAUSE OPEN (missing external service)
- **Priority:** P1 for local self-host; Severity: High (host/VM/Git-bot features unusable)
- **Category:** Integration / deployment robustness
- **Where:** `backend/biz/host/usecase/host.go:287-294`, `backend/pkg/taskflow/client.go`, `TASKFLOW_SERVER=127.0.0.1:7000`
- **Evidence:** `evidence/api-probes.json`, `evidence/e2e-dialogs.json`, backend log trace `dbab31f7...`

**Expected:** `/api/v1/users/hosts` returns an empty list or a clear "taskflow not configured" error; pages remain usable.
**Actual:** `GET /api/v1/users/hosts` → HTTP 200, body `{"code":500,"message":"服务器错误 [trace_id: ...]"}`, log:
`Post "http://127.0.0.1:7000/internal/host/is-online": dial tcp 127.0.0.1:7000: connectex: ... refused`.
Git bots page toast: `Failed to load hosts: Internal server error [trace_id: ...]`; manager settings shows two identical toasts.
**Reproduction [EXECUTED]:** start the documented native stack with `python main.py`; open `/console/gitbot`, `/manager/settings`, or call the API.
**Disproof attempts:** Postgres and Redis were healthy; the failing call is specifically the taskflow HTTP request. No fallback exists when taskflow is absent. `TASKFLOW_SERVER` is documented as required and not shipped in this repo.
**Root cause:** the OSS launcher cannot supply the proprietary taskflow service, and the backend treats its absence as a generic internal error instead of a degraded capability.
**Connected nodes:** hosts list, VM list, Git bot review tasks, manager settings, task creation (not executed).
**Minimal fix direction:** detect taskflow unavailability (`TASKFLOW_SERVER` empty or connection refused), return a typed "service unavailable" response, and let the UI show "Taskflow is not configured" instead of a generic toast. Longer term: ship a minimal mock or disable host-dependent pages.
**Regression test idea:** point taskflow at a closed port, call `HostUsecase.List`, assert a typed `ErrServiceUnavailable` and no panic/500.

**ELI10:** Ghar ka intercom doosre building se juda hai. Wo building band hai, to intercom har baar "internal error" dikhata hai — "doosri building off hai" nahi bolta.

---

## BUG-004 - Invalid task/project URLs produce 400 and a generic "Unknown" screen

- **Status:** CONFIRMED BUG (UX)
- **Priority:** P3
- **Severity:** Low
- **Category:** Frontend error states
- **Where:** `/console/task/:id`, `/console/project/:id` pages
- **Evidence:** `evidence/e2e-flows.json`, `evidence/e2e-discovery.json`

**Expected:** A clear "Task not found" / "Project not found" state with a back link.
**Actual:** API returns 400 for random UUIDs; the page renders `Tasks Unknown ...` / generic shell with no explanation.
**Reproduction [EXECUTED]:** navigate to `/console/task/00000000-0000-0000-0000-000000000000` and `/console/project/00000000-0000-0000-0000-000000000000` while logged in.
**Disproof attempts:** valid IDs were not available to compare; 400 confirms the API rejects the ID, so the frontend's generic state is the defect.
**Root cause:** detail views do not branch on `code !== 0` to render a not-found component.
**Minimal fix direction:** map 400/404 to an explicit not-found panel; keep the task id in the message.
**Regression test idea:** component test with a mocked 400 response asserting "Task not found" and a back button.

**ELI10:** Aapne galat kamre ka number khola. Darwaza khula par andar sirf "Unknown" likha board hai — "ye kamra nahi hai" batana chahiye.

---

## BUG-005 - Settings → Account shows a sign-in prompt while the user is signed in

- **Status:** CONFIRMED BUG (UX)
- **Priority:** P3
- **Severity:** Low
- **Category:** Frontend UX
- **Where:** `frontend/src/components/console/settings/settings-dialog.tsx:70-85`
- **Evidence:** `evidence/settings-account.png`

**Expected:** Account section shows the signed-in user's identity and sign-out action (the sidebar already has a logout flow).
**Actual:** "Sign in to MonkeyCode. The sign-in page is only reachable from here." + "Open sign-in page" button, even when authenticated.
**Reproduction [EXECUTED]:** Settings → Account as `admin@monkeycode.local`.
**Disproof attempts:** the section is unconditional (no auth branch), so this is not a stale-state issue.
**Minimal fix direction:** render profile/email and sign-out when authenticated; keep the current copy only for anonymous visitors.
**Regression test idea:** render `AccountSection` with an authenticated runtime and assert the email is visible and "Open sign-in page" is absent.

**ELI10:** Aap ghar ke andar hain, lekin darwaza kholne wala board keh raha hai "pehle andar aao". Confusing.

---

## BUG-006 - Fixed-width settings UI clips labels and menu items

- **Status:** CONFIRMED BUG (cosmetic)
- **Priority:** P4
- **Severity:** Low
- **Category:** UI layout
- **Where:** `frontend/src/components/console/settings/settings-dialog.tsx` sidebar (`w-44`), Git identity bind menu
- **Evidence:** `evidence/settings-hosts.png` ("Development e..."), `evidence/git-bind-dialog.png` ("Bind GitHub identit..."), `evidence/settings-development-environments.png` ("environmen ts")

**Expected:** Full labels visible or ellipsized with a tooltip.
**Actual:** Labels and dropdown items are cut off at 1440px width; one empty-state sentence wraps mid-word.
**Reproduction [EXECUTED]:** open Settings and the Git identities bind menu at 1440×900.
**Minimal fix direction:** widen the nav/dropdown, add `min-w-0` + `truncate` with `title`, and avoid forced word breaks in empty states.
**Regression test idea:** screenshot test at 1280px asserting no clipped menu item text.

---

## Observation O-01 - `/api/v1/users/status` 401 on every public page

- **Status:** EXPECTED BEHAVIOR (not a bug)
- **Evidence:** 22× 401 in `evidence/e2e-flows.json`
- **Why:** `AppRuntimeProvider` (`frontend/src/components/app-runtime-provider.tsx:67-87`) calls the status endpoint globally to restore the session; 401 is the correct anonymous response. Fixing it would only reduce console noise, not a user-facing failure.

## Observation O-02 - Handler errors use HTTP 200 with `code: 500`

- **Status:** FRAMEWORK CONTRACT (not a project bug)
- **Evidence:** `api-probes.json`; `GoYoko/web` `handler.go:32,57` calls `ctx.Failed(http.StatusOK, http.StatusInternalServerError, ...)`.
- **Implication:** clients must trust the body `code`, not the HTTP status. This makes external monitoring harder and should be documented.

## Observation O-03 - Browser `contentscript.js` warnings are not from this repository

- **Status:** NOT A PROJECT DEFECT
- **Evidence:** warnings reference `contentscript.js` (browser extension) and `React DevTools` info.
- **Why:** none of these file names or messages exist in the repo; the extension injects them.

## Rejected leads

- **Theme toggle "not working":** rejected after using the dropdown; dark mode applies and persists across reload (`e2e-settings.json`).
- **MCP empty submit "silent":** rejected after capturing the toast; it shows "Please enter an MCP server name".
- **Empty task/project submits:** rejected; submit buttons are disabled until required fields exist.
- **Manager login "broken":** rejected; manager console requires the separate Admin tab.
