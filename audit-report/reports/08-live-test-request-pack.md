# 08 - Live test request pack (H5 blocked cases)

No live side-effect test was performed. Each item below needs an explicit approval in this exact shape:

`APPROVE <action> on <target>, max <N> times, budget <X>`

## 1. Task execution end-to-end

- **Action:** start one AI task and let it run to completion.
- **Target:** the local MonkeyCode tenant (`admin@monkeycode.local`), one disposable repository.
- **Max:** 1 task, 1 VM.
- **Budget:** no paid LLM call unless a test key is provided (state max tokens/$).
- **Prerequisites:** a reachable Taskflow service (`TASKFLOW_SERVER`), one Git identity, one model binding, one host/image.
- **Steps:** log in → Start task → enter "create a hello world README" → select model → start → wait up to 10 minutes → stop if still running.
- **Observe:** task status transitions, VM creation, event stream, log output, quota decrement, cleanup.
- **Save:** screenshots of task detail, browser network HAR, backend log slice, DB rows for task/VM (ids only).
- **Expected:** task reaches success, files are visible, VM is recycled.
- **Why blocked:** Taskflow absent; current attempt would fail before execution.

## 2. Email notification

- **Action:** send one task-completed notification.
- **Target:** a mailbox controlled by you.
- **Max:** 1 email.
- **Steps:** configure SMTP + receiver in Settings → Notifications → create/cancel a tiny task.
- **Save:** SMTP log message id, redacted headers.
- **Expected:** exactly one email.

## 3. Git provider bind (GitHub)

- **Action:** bind one GitHub account through OAuth.
- **Target:** a dedicated test GitHub account/app.
- **Max:** 1 authorization.
- **Steps:** Settings → Git identities → Bind GitHub → complete OAuth → list repos.
- **Save:** redacted OAuth callback URL, identity row id, repo list screenshot.
- **Expected:** identity bound; no token printed.

## 4. Model provider call

- **Action:** validate one model binding with a single short prompt.
- **Target:** provider sandbox/test key.
- **Budget:** max 1 request, max 100 tokens.
- **Steps:** Settings → AI models → bind → save → send "ping".
- **Save:** request id, latency, token usage.
- **Expected:** 200 response; no key in logs.

## 5. Password reset email

- **Action:** request one reset link for a disposable account.
- **Target:** test mailbox.
- **Max:** 1 email.
- **Steps:** Forgot password → submit test email → open link → set new password → log in.
- **Save:** redacted link, timestamp, result.
- **Expected:** old password fails, new password works.

## 6. Manager member lifecycle

- **Action:** create a disposable subaccount, block it, reset password, delete it.
- **Target:** local tenant.
- **Max:** 1 user.
- **Steps:** Manager → Members → add "audit-test@example.invalid" → capture generated password (redacted) → block → unblock → delete.
- **Save:** screenshots of each state; DB row count before/after.
- **Expected:** state changes persist and audit log records them.

## 7. Desktop / mobile smoke

- **Action:** launch Electron build and Expo app against local backend.
- **Target:** this machine / one emulator.
- **Max:** 1 launch each.
- **Steps:** login, open tasks, open a file, toggle theme.
- **Save:** screenshots + crash logs.
- **Expected:** same behavior as web console.
