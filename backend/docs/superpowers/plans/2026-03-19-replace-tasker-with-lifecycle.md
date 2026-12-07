# Replace Tasker implementation plan with Lifecycle Manager

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Use Lifecycle Manager to replace Tasker in open source projects. CreateTaskReq is temporarily stored in Redis (expires in 10 minutes), and is read and created when the VM is ready.

**Architecture:** Lifecycle Manager only saves the state, CreateTaskReq temporarily saves Redis (key: `task:create_req:{id}`, TTL 10 minutes), and TaskCreateHook deletes it after reading it.

**Tech Stack:** Go 1.21+ generics, Redis, samber/do dependency injection

---

## File structure

### Completed (feat/lifecycle-refactor branch)| File | Status |
|------|------|
| `pkg/lifecycle/types.go` | ✅ |
| `pkg/lifecycle/manager.go` | ✅ |
| `pkg/lifecycle/task_types.go` | ✅ |
| `pkg/lifecycle/vm_types.go` | ✅ |
| `pkg/lifecycle/task_hooks.go` | ✅ |
| `pkg/lifecycle/vm_hooks.go` | ✅ |
| `pkg/lifecycle/*_test.go` | ✅ |
| `pkg/register.go` | ✅ |

### Files that need to be modified

| File | Modify content |
|------|---------|
| `biz/task/usecase/task.go` | Remove tasker and use lifecycle.Transition instead; save CreateTaskReq to Redis during Create |
| `pkg/lifecycle/task_create_hook.go` | New: Read CreateTaskReq from Redis and create taskflow task |
| `biz/host/handler/v1/internal.go` | Remove tasker field |

---

## Task breakdown

### Task 1: Remove tasker dependency in TaskUsecase

**Files:**
- Modify: `biz/task/usecase/task.go`

- [ ] **Step 1: Remove tasker field**Remove the tasker field and related imports in the TaskUsecase structure:```go
type TaskUsecase struct {
    // Delete: tasker *tasker.Tasker[*domain.TaskSession]
}
```- [ ] **Step 2: Remove tasker injection**Delete in NewTaskUsecase:```go
// Delete: tasker: do.MustInvoke[*tasker.Tasker[*domain.TaskSession]](i),
// Delete: go u.tasker.StartGroupConsumers(...)
```- [ ] **Step 3: Remove tasker.CreateTask call**In the Create method (around lines 376-394) delete:```go
// Delete this paragraph
if err := a.tasker.CreateTask(ctx, t.ID.String(), &domain.TaskSession{...}); err != nil {
    return nil, err
}
```- [ ] **Step 4: Add Redis temporary storage CreateTaskReq**In the Create method add:```go
// After creating the task, temporarily store CreateTaskReq (expires in 10 minutes)
createReq := &taskflow.CreateTaskReq{
    ID: t.ID,
    VMID: vm.ID,
    Text: req.Content,
    SystemPrompt: req.SystemPrompt,
    CodingAgent: coding,
    LLM: taskflow.LLM{
        ApiKey: m.APIKey,
        BaseURL: m.BaseURL,
        Model: m.Model,
    },
    Configs: configs,
    McpConfigs: mcps,
}
reqKey := fmt.Sprintf("task:create_req:%s", t.ID.String())if err := a.redis.Set(ctx, reqKey, createReq, 10*time.Minute).Err(); err != nil {
    return nil, err
}
```- [ ] **Step 5: Compilation Verification**```bashcd /Users/yoko/chaitin/ai/MonkeyCode/backend
go build ./biz/task/...
# Expected: PASS
```- [ ] **Step 6: Submit**```bash
git add biz/task/usecase/task.go
git commit -m "refactor(task): replace tasker with lifecycle, store CreateTaskReq in Redis with 10min TTL"
```---### Task 2: Create TaskCreateHook**Files:**
- Create: `pkg/lifecycle/task_create_hook.go`

- [ ] **Step 1: Create TaskCreateHook**

Create new `pkg/lifecycle/task_create_hook.go`:```go
package lifecycle

import (
    "context"
    "encoding/json"
    "fmt"
    "log/slog"
    "time"

    "github.com/google/uuid"
    "github.com/redis/go-redis/v9"

    "github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
)

// TaskCreateHook reads CreateTaskReq from Redis during TaskStateRunning and creates taskflow tasks
type TaskCreateHook struct {
    redis *redis.Client
    taskflow taskflow.Clienter
    logger *slog.Logger
}// NewTaskCreateHook creates TaskCreateHook
func NewTaskCreateHook(redis *redis.Client, taskflow taskflow.Clienter, logger *slog.Logger) *TaskCreateHook {
    return &TaskCreateHook{
        redis: redis,
        taskflow: taskflow,
        logger: logger.With("hook", "task-create-hook"),
    }
}func (h *TaskCreateHook) Name() string { return "task-create-hook" }
func (h *TaskCreateHook) Priority() int { return 80 } // Between VMTaskHook(100) and TaskNotifyHook(50)
func (h *TaskCreateHook) Async() bool { return false } // Synchronous executionfunc (h *TaskCreateHook) OnStateChange(ctx context.Context, taskID uuid.UUID, from, to TaskState, metadata TaskMetadata) error {
    // Only create taskflow tasks when entering the Running state for the first time
    if to != TaskStateRunning {
        return nil
    }// Read CreateTaskReq from Redis
    reqKey := fmt.Sprintf("task:create_req:%s", taskID.String())
    val, err := h.redis.Get(ctx, reqKey).Result()
    if err == redis.Nil {
        h.logger.WarnContext(ctx, "CreateTaskReq not found in Redis (may be expired)", "task_id", taskID)
        return nil
    }
    if err != nil {
        return fmt.Errorf("failed to get CreateTaskReq from Redis: %w", err)
    }

    // Delete key (delete after use)
    h.redis.Del(ctx, reqKey)//Deserialize
    var createReq taskflow.CreateTaskReq
    if err := json.Unmarshal([]byte(val), &createReq); err != nil {
        return fmt.Errorf("failed to unmarshal CreateTaskReq: %w", err)
    } h.logger.InfoContext(ctx, "creating taskflow task", "task_id", taskID)
    return h.taskflow.TaskManager().Create(ctx, createReq)
}
```- [ ] **Step 2: Compilation Verification**```bash
go build ./pkg/lifecycle/...
# Expected: PASS
```- [ ] **Step 3: Submit**```bash
git add pkg/lifecycle/task_create_hook.go
git commit -m "feat(lifecycle): add TaskCreateHook to read CreateTaskReq from Redis and create taskflow task"
```---

### Task 3: Register TaskCreateHook in TaskUsecase

**Files:**
- Modify: `biz/task/usecase/task.go`

- [ ] **Step 1: Register TaskCreateHook**Add in NewTaskUsecase:```go
//Register Task Hooks
u.taskLifecycle.Register(
    lifecycle.NewTaskNotifyHook(u.notifyDispatcher, u.logger),
    lifecycle.NewTaskCreateHook(u.redis, u.taskflow, u.logger), // New
)
```- [ ] **Step 2: Compilation Verification**```bash
go build ./...
# Expected: PASS
```- [ ] **Step 3: Submit**```bash
git add biz/task/usecase/task.go
git commit -m "refactor(task): register TaskCreateHook in TaskUsecase"
```---

### Task 4: Remove tasker dependency in InternalHostHandler

**Files:**
- Modify: `biz/host/handler/v1/internal.go`- [ ] **Step 1: Remove tasker field**Remove the tasker field in the InternalHostHandler structure:```go
type InternalHostHandler struct {
    // Delete: tasker *tasker.Tasker[*domain.TaskSession]
}
```- [ ] **Step 2: Remove tasker injection**Delete in NewInternalHostHandler:```go
// Delete: tasker: do.MustInvoke[*tasker.Tasker[*domain.TaskSession]](i),
```- [ ] **Step 3: Compilation Verification**```bash
go build ./biz/host/...
# Expected: PASS
```- [ ] **Step 4: Submit**```bash
git add biz/host/handler/v1/internal.go
git commit -m "refactor(host): remove tasker dependency from InternalHostHandler"
```---

### Task 5: Test verification

**Files:**
- Create: `pkg/lifecycle/task_create_hook_test.go`

- [ ] **Step 1: Create unit tests**

Create new `pkg/lifecycle/task_create_hook_test.go`:```go
package lifecycleimport (
    "context"
    "encoding/json"
    "fmt"
    "testing"
    "time" "github.com/google/uuid"
    "github.com/redis/go-redis/v9"
    "github.com/stretchr/testify/assert"

    "github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
)func TestTaskCreateHook_OnStateChange(t *testing.T) {
    rdb := redis.NewClient(&redis.Options{Addr: "localhost:6379"})
    defer rdb.Close()
    rdb.FlushAll(context.Background())

    taskID := uuid.New()
    ctx := context.Background()

    // Prepare CreateTaskReq to save in Redis
    createReq := &taskflow.CreateTaskReq{
        ID: taskID,
        VMID: "vm-test-1",
        Text: "test task",
    }
    reqKey := fmt.Sprintf("task:create_req:%s", taskID.String())
    data, _ := json.Marshal(createReq)
    rdb.Set(ctx, reqKey, string(data), 10*time.Minute)//Create Hook (using mock taskflow)
    mockTaskflow := &mockTaskflowClient{}
    hook := NewTaskCreateHook(rdb, mockTaskflow, nil)//Trigger Running state
    err := hook.OnStateChange(ctx, taskID, TaskStatePending, TaskStateRunning, TaskMetadata{})
    assert.NoError(t, err)
    assert.True(t, mockTaskflow.called)
    assert.Equal(t, createReq.ID, mockTaskflow.lastReq.ID)

    //Verify that key has been deleted
    _, err = rdb.Get(ctx, reqKey).Result()
    assert.Equal(t, redis.Nil, err)
}

type mockTaskflowClient struct {
    called bool
    lastReq taskflow.CreateTaskReq
}

func (m *mockTaskflowClient) TaskManager() taskflow.TaskManager {
    return &mockTaskManager{m: m}
}type mockTaskManager struct {
    m *mockTaskflowClient
}func (m *mockTaskManager) Create(ctx context.Context, req taskflow.CreateTaskReq) error {
    m.m.called = true
    m.m.lastReq = req
    return nil
}
```- [ ] **Step 2: Run the test**```bash
go test ./pkg/lifecycle/... -v -run TestTaskCreateHook
# Expected: PASS
```- [ ] **Step 3: Submit**```bash
git add pkg/lifecycle/task_create_hook_test.go
git commit -m "test(lifecycle): add unit test for TaskCreateHook"
```---

### Task 6: Clean up useless tasker code (optional)

**Files:**
- Delete: `pkg/tasker/tasker.go` (only if it is confirmed that internal projects are no longer dependent)- [ ] **Step 1: Check dependencies**```bash
grep -r "tasker\." --include="*.go" . | grep -v "_test.go" | grep -v "pkg/tasker/"
# Expected: No output or only internal projects related
```- [ ] **Step 2: If there are no dependencies, delete the file**```bash
rm pkg/tasker/tasker.go
git add -A
git commit -m "chore: remove unused tasker package"
```---

## Verification list- [ ] All unit tests passed: `go test ./pkg/lifecycle/... -v`
- [ ] All integration tests passed: `go test ./pkg/lifecycle/... -run Integration -v`
- [ ] The entire project is compiled and passed: `go build ./...`
- [ ] Redis temporary storage is normal: check the existence of `task:create_req:{id}` key after manually creating the task
- [ ] Hook delete key normally: check that key has been deleted after VM is ready---## Complete process```
1. TaskUsecase.Create()
   ├─ Create task record (database)
   ├─ Create VM (taskflow)
   ├─ Store CreateTaskReq to Redis (expires in 10 minutes)
   │ key: task:create_req:{taskID}
   ├─ taskLifecycle.Transition() → TaskStatePending
   └─ vmLifecycle.Transition() → VMStateRunning2. VM ready (InternalHandler.VmReady or VM condition check)
   └─ taskLifecycle.Transition() → TaskStateRunning
       ├─ VMTaskHook: Update task status to Processing
       ├─ TaskCreateHook: Read CreateTaskReq from Redis, create taskflow task, delete key
       └─ TaskNotifyHook: Send TaskStarted notification
```---

**Plan complete.**

Execution method selection:
1. **Subagent-Driven (recommended)** - Each Task is executed independently by subagent
2. **Inline Execution** - Batch execution of the current session

Which one to choose?