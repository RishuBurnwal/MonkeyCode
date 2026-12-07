# Task Concurrency Limit Design

## Problem

MonkeyCode currently has no mechanism to prevent users from creating multiple tasks at the same time. The UNIQUE constraint of `task.user_id` in the ent schema is a definition error and is not unique in the actual database table. The restriction that each user can only run one task at the same time needs to be implemented at the business layer.

## Requirements

- Each user can only have one active task (pending or processing status) at the same time
- When the user already has an active task, refuse to create a new task and return a clear error code
- Does not affect tasks with completed or failed status

## Design

### Approach: Ent Hook on Task Create

Use ent hook to intercept before the Create mutation of Task to check whether the user has an active task.Reasons to choose ent hook over other solutions:
- More lightweight than ent policy and does not require `go generate` to regenerate code
- The project already has a precedent for using ent hook (SoftDeleteMixin2)
- Interception at the mutation level, all code paths that create Tasks will pass through
- The hook is executed within the transaction (repo.Create is already in the transaction), and works with PostgreSQL advisory lock to ensure concurrency safety

### Components

#### 1. Error Code

Added in `errcode/errcode.go`:```go
ErrTaskConcurrencyLimit = web.NewErr(http.StatusOK, 10811, "err-task-concurrency-limit")
```Error code 10811, following the existing 10810 (ErrTaskCannotDelete).

#### 2. Ent HookCreate `pkg/entx/task_hook.go` and define hook function:```go
func TaskConcurrencyHook(next ent.Mutator) ent.Mutator {
    return hook.TaskFunc(func(ctx context.Context, m *db.TaskMutation) (db.Value, error) {
        if !m.Op().Is(db.OpCreate) {
            return next.Mutate(ctx, m)
        }
        userID, ok := m.UserID()
        if !ok {
            return next.Mutate(ctx, m)
        }
        // Advisory lock prevents concurrent creation of race conditions
        _, err := m.Client().ExecContext(ctx,
            "SELECT pg_advisory_xact_lock(hashtext($1))", userID.String())
        if err != nil {
            return nil, fmt.Errorf("acquire task concurrency lock: %w", err)
        }
        count, err := m.Client().Task.Query().
            Where(
                task.UserIDEQ(userID),
                task.StatusIn(consts.TaskStatusPending, consts.TaskStatusProcessing),
            ).
            Count(ctx)if err != nil {
            return nil, fmt.Errorf("check task concurrency: %w", err)
        }
        if count > 0 {
            return nil, errcode.ErrTaskConcurrencyLimit
        }
        return next.Mutate(ctx, m)
    })
}
```#### 3. Hook RegistrationRegister hook at ent client initialization:```go
client.Task.Use(entx.TaskConcurrencyHook)
```### Data Flow

```HTTP POST /api/v1/users/tasks
  → handler.Create()
    → usecase.Create()
      → repo.Create() [Open transaction]
        → tx.Task.Create().Save(ctx)
          → [ent hook trigger]
            → Query the number of pending/processing tasks for user_id
            → count > 0 → return ErrTaskConcurrencyLimit
            → count == 0 → continue creating
```### Edge Cases- **user_id not set**: skip the check and let subsequent database constraints handle it
- **Query failed**: wrapped error is returned, creation is not allowed (fail-closed)
- **Concurrent requests**: Use `pg_advisory_xact_lock(hashtext(user_id))` to add advisory lock to the user within the transaction to ensure that concurrent creation requests of the same user are serialized and avoid race conditions under READ COMMITTED### Ent Schema CleanupRemove the `.Unique()` markup from the `user_id` field definition (line 39) in `ent/schema/task.go` to make the schema consistent with the actual database. Note: `.Unique()` in the edge definition (line 55) represents the M2O relationship cardinality (each task has only one user) and must be retained.

## Files to Modify| File | Change |
|------|--------|
| `errcode/errcode.go` | Added `ErrTaskConcurrencyLimit` error code |
| `errcode/locale.en.toml` | Added `err-task-concurrency-limit` English prompt |
| `errcode/locale.zh.toml` | Added `err-task-concurrency-limit` Chinese prompt |
| `pkg/entx/task_hook.go` | New, implement `TaskConcurrencyHook` (including advisory lock) |
| `pkg/store/entdb.go` | Register hook `client.Task.Use(...)` in `NewEntDBV2` |
| `ent/schema/task.go` | Remove `.Unique()` defined by `user_id` field (keep on edge) |

## Testing

- The task is created successfully (when there are no active tasks)
- The creation task is rejected (when there are pending tasks)
- The creation task is rejected (when there is a processing task)
- New tasks can be created after the old tasks have finished/errored
- Only one of the concurrent creation requests succeeds