# 01 - Project fingerprint

## Identity

| Layer | Technology | Entry point |
|-------|------------|-------------|
| Backend | Go 1.27, Echo-style `GoYoko/web`, ent ORM, samber/do DI, PostgreSQL, Redis | `backend/cmd/server/main.go` |
| Frontend | React 19, TypeScript, Vite, Tailwind, shadcn/Radix, TanStack Query | `frontend/src/main.tsx`, `frontend/src/App.tsx` |
| Mobile | Expo / React Native, expo-router | `mobile/package.json` (`expo-router/entry`) |
| Desktop | Electron shell | `desktop/package.json` (`electron/main.cjs`) |
| Launcher | Python 3 standard library | `main.py` |
| CI | GitHub Actions | `.github/workflows/build.yml`, `electron-release.yml`, `ios-testflight-upload.yml` |

Module path: `github.com/chaitin/MonkeyCode/backend`.
Size: ~1,800 source/docs files; ~38k lines Go application code (ent generated code dominates), ~62k lines TSX, ~24k lines TS.

## Project types

- **[WEB-FE]** landing site, login, user console, manager console.
- **[API/BACKEND]** REST API under `/api/v1`, WebSocket streams, pprof-enabled service.
- **[DB/DATA]** ent schema, 54 SQL migration files, soft deletes.
- **[AUTH/SECURITY]** password/SMS/OAuth/OIDC/Apple/WeChat login, sessions, RBAC, captcha.
- **[ASYNC/JOBS/INTEGRATIONS]** notifications, Git providers (GitHub/GitLab/Gitee/Gitea), WeChat, email, task lifecycle.
- **[AI/LLM]** model configs, task prompts, skills, MCP, ACP event stream.
- **[REALTIME/MEDIA]** terminal WebSocket, task event stream, shared terminal.
- **[CLI/DESKTOP/MOBILE]** Expo app and Electron wrapper.
- **[PAYMENTS/MONEY]** license/subscription/quota (edition dependent).
- **[INFRA/CI/DEPLOY]** Docker Compose, installer templates, systemd/VM host install.

Not applicable: telephony, scraping pipeline, public bot platform.

## External dependencies and side effects

| Dependency | Used for | Real-world side effect | Sandbox/mock |
|------------|----------|------------------------|--------------|
| PostgreSQL | primary store | data writes | local native DB |
| Redis | session/cache/queue | state | local native Redis |
| SMTP | password reset, bind email | sends email | not configured locally |
| SMS / WeChat | login and notifications | sends messages | unavailable locally |
| GitHub/GitLab/Gitee/Gitea | repo access, Git bots | external API writes | not configured |
| LLM providers | task execution | paid API calls | no key configured |
| Object storage (S3/OSS/RustFS) | uploads/artifacts | storage writes | optional |
| ClickHouse | task logs | analytics writes | optional, disabled |

Any live email/SMS/OAuth/LLM/provider call is **BLOCKED** under H5.

## Key configuration

- `backend/config/server/config.yaml`: DB DSN, Redis, session, SMTP, edition, quotas, ClickHouse, telemetry.
- Environment overrides: prefix `MCAI_`, dot replaced by `_` (e.g. `MCAI_DATABASE_MASTER`).
- Frontend mode: `vite --mode online` or `offline`; `IS_OFFLINE_EDITION` gates license pages.
- Launcher env: `TASKFLOW_SERVER` required by the control plane; local placeholder used.

## Side-effect map (selected)

| Path | Effect |
|------|--------|
| `POST /api/v1/users/password-login` | creates session cookie |
| task create/start endpoints | creates VM/task records, may call host agent |
| Git identity/bot endpoints | reads/writes external Git providers |
| notification config | can send email/SMS/WeChat |
| quota/license endpoints | billing-related state (edition dependent) |
| file upload/download | storage writes/reads |
| terminal WebSocket | interactive host commands |
