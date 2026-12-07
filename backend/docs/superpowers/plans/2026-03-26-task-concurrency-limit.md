# Task concurrency limit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Limit each user to only run one task (pending or processing state) at the same time, and intercept it before Task Create mutation through ent hook.

**Architecture:** Implement `TaskConcurrencyHook` in `pkg/entx/task_hook.go`, use PostgreSQL advisory lock to prevent concurrency race conditions, and register hooks in `NewEntDBV2` of `pkg/store/entdb.go`. At the same time, error codes and i18n entries are added, and the wrong UNIQUE mark of `user_id` in ent schema is corrected.

**Tech Stack:** Go, ent ORM, PostgreSQL advisory lock

**Spec:** `docs/superpowers/specs/2026-03-26-task-concurrency-limit-design.md`

---### Task 1: Add error code and i18n entry

**Files:**
- Modify: `errcode/errcode.go:104` (added after `ErrTaskCannotDelete`)
- Modify: `errcode/locale.en.toml:175` (added after `[err-task-cannot-delete]` entry)
- Modify: `errcode/locale.zh.toml:182` (added after `[err-task-cannot-delete]` entry)

- [ ] **Step 1: Add error code in `errcode/errcode.go`**

Add below `ErrTaskCannotDelete`:```go
	ErrTaskConcurrencyLimit = web.NewErr(http.StatusOK, 10811, "err-task-concurrency-limit")
```- [ ] **Step 2: Add English prompt in `errcode/locale.en.toml`**

After the `[err-task-cannot-delete]` entry add:```toml
[err-task-concurrency-limit]
other = "You already have a running task, please wait for it to finish before creating a new one"
```- [ ] **Step 3: Add Chinese prompt in `errcode/locale.zh.toml`**After the `[err-task-cannot-delete]` entry add:```toml
[err-task-concurrency-limit]
other = "You already have a running task, please wait until it is completed before creating a new task"
```- [ ] **Step 4: Verify compilation**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./errcode/...`
Expected: Compilation successful, no errors

- [ ] **Step 5: Commit**```bash
git add errcode/errcode.go errcode/locale.en.toml errcode/locale.zh.toml
git commit -m "feat(task): add ErrTaskConcurrencyLimit error code (10811)"
```---

### Task 2: Implement TaskConcurrencyHook

**Files:**
- Create: `pkg/entx/task_hook.go`

- [ ] **Step 1: Create `pkg/entx/task_hook.go`**```go
package entximport (
	"context"
	"fmt" "entgo.io/ent" "github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/db/hook"
	"github.com/chaitin/MonkeyCode/backend/db/task"
	"github.com/chaitin/MonkeyCode/backend/errcode"
)// TaskConcurrencyHook prevents a user from creating more than one active task
// (pending or processing). Uses pg_advisory_xact_lock to serialize concurrent
// create requests for the same user within a transaction.
func TaskConcurrencyHook(next ent.Mutator) ent.Mutator {
	return hook.TaskFunc(func(ctx context.Context, m *db.TaskMutation) (db.Value, error) {
		if !m.Op().Is(db.OpCreate) {
			return next.Mutate(ctx, m)
		}
		userID, ok := m.UserID()
		if !ok {
			return next.Mutate(ctx, m)
		}
		// Advisory lock serializes concurrently created for the same user.
		_, err := m.Client().ExecContext(ctx,
			"SELECT pg_advisory_xact_lock(hashtext($1))", userID.String())
		if err != nil {
			return nil, fmt.Errorf("acquire task concurrency lock: %w", err)
		}
		count, err := m.Client().Task.Query().
			Where(
				task.UserIDEQ(userID),task.StatusIn(consts.TaskStatusPending, consts.TaskStatusProcessing),
			).
			Count(ctx)
		if err != nil {
			return nil, fmt.Errorf("check task concurrency: %w", err)
		}
		if count > 0 {
			return nil, errcode.ErrTaskConcurrencyLimit
		}
		return next.Mutate(ctx, m)
	})
}
```- [ ] **Step 2: Verify compilation**Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./pkg/entx/...`
Expected: Compilation successful, no errors

- [ ] **Step 3: Commit**```bash
git add pkg/entx/task_hook.go
git commit -m "feat(task): implement TaskConcurrencyHook with advisory lock"
```---

### Task 3: Register Hook to ent client

**Files:**
- Modify: `pkg/store/entdb.go:41-46` (register hook after `db.NewClient(...)` and before return)

- [ ] **Step 1: Register hook in `NewEntDBV2` of `pkg/store/entdb.go`**

Insert after `c := db.NewClient(...)` at line 41 and before `if cfg.Debug` at line 42:```go
	c.Task.Use(entx.TaskConcurrencyHook)
```Also add in import:```go
	"github.com/chaitin/MonkeyCode/backend/pkg/entx"
```- [ ] **Step 2: Verify compilation**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./pkg/store/...`
Expected: Compilation successful, no errors- [ ] **Step 3: Commit**```bash
git add pkg/store/entdb.go
git commit -m "feat(task): register TaskConcurrencyHook on ent client"
```---

### Task 4: Fix incorrect UNIQUE tag for user_id in ent schema

**Files:**
- Modify: `ent/schema/task.go:39`

- [ ] **Step 1: Remove `.Unique()`** on `user_id` field definition

Change line 39:```go
		field.UUID("user_id", uuid.UUID{}).Unique(),
```Change to:```go
		field.UUID("user_id", uuid.UUID{}),
```Note: `.Unique()` in the edge definition on line 55 must be retained (indicating the M2O relationship cardinality).

- [ ] **Step 2: Verify compilation**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./ent/...`
Expected: Compilation successful, no errors

- [ ] **Step 3: Commit**```bash
git add ent/schema/task.go
git commit -m "fix(schema): remove incorrect Unique() on task.user_id field"
```---### Task 5: Full compilation verification

- [ ] **Step 1: Compile in full**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./...`
Expected: Compilation successful, no errors

- [ ] **Step 2: If there is a compilation error, fix it and recompile and amend the corresponding commit**