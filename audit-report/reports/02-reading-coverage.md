# 02 - Reading coverage (honest)

## Coverage log

| Metric | Value |
|--------|-------|
| Total tracked-ish source/docs files (excluding node_modules/dist) | ~1,800 |
| Tier 1 files opened and read | 18 |
| Tier 2 files opened (full or substantial) | ~45 |
| Tier 3 files sampled by automated scan (syntax/CJK/punctuation/URL scans) | ~1,300 |
| Files never opened | remainder |

Percentages are deliberately approximate; automated scans checked syntax and character sets, **not** business semantics.

### Tier 1 (read line-by-line)

- `main.py` - launcher, ports, native infra, demo checks.
- `backend/cmd/server/main.go` - bootstrap, migrations, DI.
- `backend/config/config.go` - env prefix, defaults (partially).
- `backend/config/server/config.yaml` - runtime config.
- `backend/biz/register.go` - DI registration and OSS fallbacks.
- `backend/biz/user/handler/v1/auth.go` - login/captcha paths (partially).
- `backend/biz/server/handler/v1/config.go` - health/config endpoint.
- `frontend/src/App.tsx` - all routes and edition gates.
- `frontend/src/main.tsx` - bootstrap.
- `frontend/vite.config.ts` - host/port/proxy.
- `mobile/src/api/client.ts` - native HTTP/WebSocket client.
- `mobile/src/api/upload.ts` - upload/error paths.
- `mobile/src/components/ui.tsx` - option list primitives (partially).
- `mobile/src/messages/handler.ts` - ACP event handling (header).
- `backend/pkg/captcha/captcha.go` - captcha parameters.
- `backend/pkg/kbqa/client.go` - markdown cleanup.
- `backend/biz/task/service/tasksummary.go` - summary normalization.
- `backend/templates/temp.go` - embedded templates.

### Tier 2 (full or substantial)

Auth/session handlers, team user handler, task handler/usecase, host install template, Git bot handler, file handler, server config provider, notification templates, frontend console pages (tasks, files, git bots, manager settings), i18n setup, API client, test files.

### Tier 3 (sampled only)

Ent generated code (`backend/ent/**`), migration SQL, UI primitives, icon sets, static assets, most mobile screens, Electron scripts, docs.

## Explicit untested / unread risk areas

- Ent generated schema and 54 SQL migrations were not line-reviewed.
- Team RBAC and tenant isolation were not exhaustively exercised.
- Payment/license/quota flows were not exercised (edition and provider dependent).
- Live email/SMS/OAuth/Git/LLM integrations were not executed (H5).
- Mobile app was typechecked and unit-tested, not run on a device/emulator.
- Desktop packaging/auto-update was not executed.
- ClickHouse/telemetry paths were not exercised.

## Verification labels

All findings in this report use [EXECUTED], [INSPECTED], or [INFERRED]; unexecuted areas are marked NOT RUN or BLOCKED.
