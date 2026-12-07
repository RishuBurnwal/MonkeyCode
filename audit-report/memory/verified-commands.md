# Verified commands and outputs

Date: 2026-12-02 (local). All commands run from `C:\Users\rishu\Desktop\MonkeyCode`.

| # | Command | Exit | Output / evidence |
|---|---------|------|-------------------|
| 1 | `git rev-parse HEAD` | 0 | `fd025f90495a3c525415da1cedffcf2cc24952e1` |
| 2 | `git status --porcelain` | 0 | 503 lines (490 modified, 10 untracked + audit later) → `evidence/git-status-before.txt` |
| 3 | `go build ./...` (backend) | 0 | no output |
| 4 | `go test ./errcode ./pkg/kbqa ./biz/task/service ./consts` | 0 | 4 packages ok → `evidence/backend-unit-output.txt` |
| 5 | `node --test test/*.test.ts test/*.test.mjs` (frontend) | 0 | tests 258, pass 258, fail 0 → `evidence/frontend-test-output.txt` |
| 6 | `npx tsc -b` (frontend) | 0 | no output → `evidence/frontend-tsc-output.txt` |
| 7 | `npx jest --ci` (mobile) | 0 | 7 suites / 24 tests pass → `evidence/mobile-test-output.txt` |
| 8 | `python main.py` | 0 | web/API/Redis/Postgres OK, LIVE URL printed (previous session) |
| 9 | Playwright login (user tab) | 0 | reaches `/console/tasks`, cookie set → `evidence/e2e-flows.json` |
| 10 | Playwright login (Admin tab) | 0 | reaches `/manager/overview` → `evidence/e2e-flows.json` |
| 11 | Playwright 25-route sweep | 0 | `evidence/e2e-discovery.json`, screenshots |
| 12 | Playwright settings + dialogs | 0 | `evidence/e2e-settings.json`, `evidence/e2e-dialogs.json` |
| 13 | Playwright API probes | 0 | `evidence/api-probes.json` |
| 14 | Security probe (cookie/captcha/CORS) | 0 | `evidence/security-probe.json` |
| 15 | Direct backend vs proxy hosts call | 0 | both HTTP 200 + body code 500 → `evidence/hosts-status` (console output recorded in report) |

## Not executable / blocked

- `go test ./...` (full): SQLite-backed repository tests require CGO (`go-sqlite3`). Not run to avoid environment changes.
- Live task execution: requires Taskflow (not shipped).
- Email/SMS/OAuth/Git/LLM/payment calls: H5 approval not given.
- Desktop packaging, mobile device run: not attempted.
