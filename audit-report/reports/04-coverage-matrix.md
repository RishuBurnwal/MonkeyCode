# 04 - Feature inventory + coverage matrix

Status legend: PASS (executed), FAIL (executed, wrong), BLOCKED (needs approval/external service), NOT RUN, N/A.
Label: IMPLEMENTED-WORKING / HALF-IMPLEMENTED / BROKEN / POSSIBLY-UNUSED / UNKNOWN.

| ID | Feature / setting | Entry point | Expected + source | Cases executed | Status | Evidence | Classification |
|----|-------------------|-------------|-------------------|----------------|--------|----------|----------------|
| F01 | Landing page | `/` | Public marketing page renders | Load, links present | PASS | `e2e-discovery.json` | IMPLEMENTED-WORKING |
| F02 | Self-hosting page | `/self-hosting` | Deployment info renders | Load | PASS | `e2e-discovery.json` | IMPLEMENTED-WORKING |
| F03 | Privacy / agreement | `/privacy-policy`, `/user-agreement` | Legal pages render | Load | PASS | `e2e-discovery.json` | IMPLEMENTED-WORKING |
| F04 | Public playground | `/playground` | Read-only docs playground | Load | PASS (empty content) | `e2e-discovery.json` | IMPLEMENTED-WORKING |
| F05 | User password login | `/login` → Email and Password | Authenticate, set cookie | Correct + wrong password | PASS | `e2e-flows.json`, `e2e-validation.json`, `security-probe.json` | IMPLEMENTED-WORKING |
| F06 | Manager/admin login | `/login` → Admin tab | Authenticate team admin | Correct login → `/manager/overview` | PASS | `e2e-flows.json` | IMPLEMENTED-WORKING |
| F07 | Captcha enforcement | login API | Reject login without captcha | POST without token | PASS (403) | `security-probe.json` | IMPLEMENTED-WORKING |
| F08 | Session cookie | login response | HttpOnly session | Inspect cookie | PASS (HttpOnly, SameSite=Lax) | `security-probe.json` | IMPLEMENTED-WORKING |
| F09 | User console shell | `/console/tasks` | Tasks, quota, settings | Load | PASS | `e2e-flows.json` | IMPLEMENTED-WORKING |
| F10 | Task history | `/console/tasks` | List tasks | Load empty state | PASS | `e2e-flows.json` | IMPLEMENTED-WORKING |
| F11 | Start-task dialog | Start task | Prompt required | Empty prompt | PASS (submit disabled) | `e2e-settings.json` | IMPLEMENTED-WORKING |
| F12 | Task execution | Start task with prompt | Create VM + run agent | — | BLOCKED (H5 side effect; taskflow absent) | backend log | UNKNOWN |
| F13 | Add project | Add project | Repo + Git identity required | Open dialog, empty state | PASS (Create disabled; requires Git) | `e2e-settings.json` | HALF-IMPLEMENTED (no local-only project) |
| F14 | Invalid task detail | `/console/task/<uuid>` | Not-found state | Random UUID | FAIL (400 + generic "Unknown") | `e2e-discovery.json`, `e2e-flows.json` | BROKEN (error UX) |
| F15 | Invalid project detail | `/console/project/<uuid>` | Not-found state | Random UUID | FAIL (400 + generic shell) | `e2e-flows.json` | BROKEN (error UX) |
| F16 | File manager | `/console/files` | Browse files | Load, New menu, Create-folder dialog | PASS (no write) | `e2e-dialogs.json` | IMPLEMENTED-WORKING |
| F17 | Terminal | `/console/terminal` | List connections | Load | PASS (empty state) | `e2e-discovery.json` | IMPLEMENTED-WORKING |
| F18 | Git bots page | `/console/gitbot` | Review tasks / bots | Load | FAIL (hosts 500 toast) | `e2e-dialogs.json` | BROKEN in local env |
| F19 | Settings – Git identities | Settings → Git identities | Bind providers | Open menu | PASS | `settings-git-identities.png` | IMPLEMENTED-WORKING |
| F20 | Settings – MCP and tools | Settings → MCP and tools | Add/list MCP servers | Add empty, toast | PASS | `e2e-validation.json` | IMPLEMENTED-WORKING |
| F21 | Settings – AI models | Settings → AI models | Bind model | Open bind dialog; Save disabled empty | PASS | `settings-ai-models.png`, `e2e-settings.json` | IMPLEMENTED-WORKING |
| F22 | Settings – System images | Settings → System images | Bind image | Load empty state | PASS | `settings-system-images.png` | IMPLEMENTED-WORKING |
| F23 | Settings – Hosts | Settings → Hosts | Bind host | Load empty state | PASS (empty) | `settings-hosts.png` | PARTIAL (host API fails) |
| F24 | Settings – Development environments | Settings → Development environments | List VMs | Load empty state | PASS | `settings-development-environments.png` | IMPLEMENTED-WORKING |
| F25 | Settings – Notifications | Settings → Notifications | Add receiver | Open dialog; empty Add disabled | PASS | `receiver-dialog.png`, `e2e-settings.json` | IMPLEMENTED-WORKING |
| F26 | Settings – Account | Settings → Account | Account management | Load | FAIL (shows "Sign in" while logged in) | `settings-account.png` | HALF-IMPLEMENTED |
| F27 | Theme switch | Toggle theme | Light/dark/system | Dark + reload persists | PASS | `e2e-settings.json` | IMPLEMENTED-WORKING |
| F28 | Language | browser/localStorage | EN/ZH resources | Static inspection | NOT RUN (no UI switcher) | `frontend/src/i18n/index.ts` | IMPLEMENTED-WORKING (static) |
| F29 | Wallet / quota | console load | Balance, daily quota | Automatic calls | FAIL (404) | `api-probes.json`, `e2e-dialogs.json` | HALF-IMPLEMENTED |
| F30 | Manager dashboard | `/manager/overview` | Stats | Load | PASS | `manager-overview.png` | IMPLEMENTED-WORKING |
| F31 | Manager projects/tasks/conversations | `/manager/*` | Lists | Load empty | PASS | `e2e-flows.json` | IMPLEMENTED-WORKING |
| F32 | Manager members | `/manager/members` | Member list | Load | PASS | `e2e-flows.json` | IMPLEMENTED-WORKING |
| F33 | Manager skills / MCP | `/manager/*` | Lists | Load | PASS | `e2e-flows.json` | IMPLEMENTED-WORKING |
| F34 | Manager settings | `/manager/settings` | Policy, hosts, images, models, OIDC | Load | PASS except hosts errors | `manager-settings.png` | PARTIAL |
| F35 | Manager audit logs | `/manager/logs` | Audit rows | Load | PASS | `manager-logs.png` | IMPLEMENTED-WORKING |
| F36 | Manager license | `/manager/license` | Offline license | Load (online edition) | N/A (redirects to overview) | `e2e-flows.json` | IMPLEMENTED-WORKING (gated) |
| F37 | Authz: team APIs | `/api/v1/teams/*` | User session denied | User cookie | PASS (401) | `api-probes.json` | IMPLEMENTED-WORKING |
| F38 | Authz: user APIs | `/api/v1/users/*` | Manager session denied | Manager cookie | PASS (401) | `api-probes.json` | IMPLEMENTED-WORKING |
| F39 | CORS | preflight | No wildcard origin | OPTIONS with evil origin | PASS (no ACAO) | `security-probe.json` | IMPLEMENTED-WORKING |
| F40 | Error i18n | 401/403 | Human message | Anonymous API | FAIL (i18n key error) | `api-probes.json` | BROKEN |
| F41 | Mobile app | Expo | Typecheck + tests | tsc, jest | PASS (24 tests) | `mobile-test-output.txt` | IMPLEMENTED-WORKING (static) |
| F42 | Desktop app | Electron | Package/run | — | NOT RUN (no build) | — | UNKNOWN |
| F43 | Email/SMS/OAuth/Git/LLM integrations | providers | Live flows | — | BLOCKED (H5, no credentials) | — | UNKNOWN |

## Coverage totals (executed scope)

- Features listed: 43
- PASS: 27
- FAIL: 6 (F14, F15, F18, F26, F29, F40)
- BLOCKED / NOT RUN / N/A: 10
- Executed UI routes: 25
- Settings sections exercised: 8/8
- HTTP probes: 26
- Automated tests executed: 282 (258 frontend + 24 mobile), 4 Go packages
