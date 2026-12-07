# 03 - Visual map

## Architecture

```mermaid
flowchart LR
  Browser[React console / landing] -->|REST + WS| API[Go backend :8888]
  Mobile[Expo app] -->|REST + WS| API
  Desktop[Electron shell] --> Browser
  API --> PG[(PostgreSQL :5433)]
  API --> Redis[(Redis :6379)]
  API --> TF[Taskflow service]
  API --> Git[GitHub / GitLab / Gitee / Gitea]
  API --> Mail[SMTP]
  API --> LLM[Model providers]
  API --> CH[(ClickHouse optional)]
  API --> Store[(Object storage optional)]
  Launcher[main.py] --> PG
  Launcher --> Redis
  Launcher --> API
  Launcher --> Browser
```

## Request / data flow

```mermaid
sequenceDiagram
  participant U as User
  participant FE as Frontend
  participant BE as Backend
  participant DB as PostgreSQL
  participant RD as Redis
  U->>FE: open /login
  FE->>BE: POST /api/v1/users/password-login (+captcha)
  BE->>RD: verify captcha / create session
  BE->>DB: load user + password hash
  BE-->>FE: Set-Cookie monkeycode_ai_session
  FE->>BE: GET /api/v1/users/status
  BE->>RD: session lookup
  BE->>DB: user/team/quota queries
  FE->>BE: GET /api/v1/tasks (console)
  BE->>DB: task list
  BE-->>FE: JSON
  FE->>BE: WS /api/v1/tasks/:id/events
  BE->>RD: stream/queue
```

## Change-impact table

| Area | Files | Risk if changed |
|------|-------|-----------------|
| Auth | `backend/biz/user/**`, `frontend/src/pages/login*` | login lockout, session leaks |
| Launcher | `main.py` | wrong ports, Docker/native mismatch, data loss on clean |
| i18n / English pass | ~490 modified files | broken labels, mismatched tests, truncated code |
| Task lifecycle | `backend/biz/task/**`, `frontend/src/pages/console/**` | tasks stuck, duplicate VMs, quota errors |
| Git integrations | `backend/biz/git/**`, `frontend/src/pages/console/user/git-bots*` | external repo access, token handling |
| Files/terminal | `backend/biz/file/**`, `backend/biz/host/**` | path traversal, command execution |
| Edition gates | `IS_OFFLINE_EDITION`, OSS DI fallbacks | missing endpoints (e.g. wallet) |
| Desktop/mobile | `desktop/**`, `mobile/**` | platform-only breakage not covered by web tests |

## Trust boundaries

- Browser/mobile -> backend: cookie session, captcha, RBAC middleware.
- Backend -> host agent/taskflow: internal service calls.
- Backend -> Git providers: stored access tokens.
- Backend -> LLM providers: prompts may contain repository code.
- Launcher -> local DB/Redis: developer machine trust boundary.
