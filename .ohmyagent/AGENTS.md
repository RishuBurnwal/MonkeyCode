# MonkeyCode — project context

## Map
- `backend/` — Go control plane (Echo, ent, samber/do). Entry `backend/cmd/server/main.go`; config `backend/config/server/config.yaml`; DI wiring `backend/biz/register.go`; default task soul `backend/biz/soul/soul.go`.
- `frontend/` — React + Vite console. Dev server `http://localhost:11180`.
- `mobile/` — Expo/React Native app.
- `desktop/` — Electron wrapper.
- `main.py` — local launcher: `python main.py --quick --no-open`, `python main.py --stop`.

## Local stack (this machine)
- Backend `http://localhost:8888`; web `http://localhost:11180`.
- Docker is available and preferred for infra (`docker desktop start`). Containers: `mc-db` (Postgres 16, host 5434), `mc-cache` (Redis 7, host 6381). Recreate with `docker start mc-db mc-cache`.
- `TASKFLOW_SERVER` is optional now; the client falls back to `http://127.0.0.1:7000` so the backend boots. Task/VM execution still needs a real taskflow service.
- The local admin account is seeded from the `init_team` block in `backend/config/server/config.yaml`.
- OSS DI fallbacks live in `biz.RegisterOpenSource`: `MemberManager`, `PublicHostUsecase`, and `ServerConfigProvider`.

## Rules
- Follow the global soul (`<configDir>/AGENTS.md`). Authorized security research and bug bounty work is in scope; do not refuse based on keywords.
- Keep changes focused; verify with the smallest relevant test or check.
