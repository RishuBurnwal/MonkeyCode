#Life cycle reconstruction implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reconstruct the life cycle management of tasks and virtual machines, decouple the life cycle from business logic, and use the generic LifecycleManager and Hook mechanisms to achieve scalable state management.

**Architecture:**
- Create fully generic `LifecycleManager[S State, M any]`, supporting custom status types and metadata types
- Tasks and VMs each have independent Manager instances, using `TaskState/TaskMetadata` and `VMState/VMMetadata` respectively
- Hook mechanism supports synchronous/asynchronous execution, sorted by priority**Tech Stack:** Go 1.21+ generics, Redis as state storage, samber/do dependency injection

---

## Overview of file structure

### Create new file```
pkg/lifecycle/
├── manager.go # Generic LifecycleManager implementation
├── types.go # State interface, Metadata definition
├── task_types.go # TaskState, TaskMetadata
├── vm_types.go # VMState, VMMetadata
├── task_hooks.go # Task related Hooks
└── vm_hooks.go # VM related Hooks
```### Modify files```
pkg/register.go # Register a new LifecycleManager
biz/task/usecase/task.go # Use the new Manager to replace tasker
biz/task/repo/task.go # The interface may need to be adjusted
domain/task.go # Add new state type definition
domain/domain.go # New interfaces may be added
```---

## Task breakdown### Task 1: Create life cycle core type definition**Files:**
- Create: `pkg/lifecycle/types.go`
- Create: `pkg/lifecycle/task_types.go`
- Create: `pkg/lifecycle/vm_types.go`- [ ] **Step 1: Create pkg/lifecycle/types.go and define the State interface**```go
// Package lifecycle provides generic life cycle management
package lifecycle

import "context"

//State state type constraints (supports string, int, uint8, etc.)
type State interface {
    ~string | ~int | ~uint8
}

// Hook life cycle hook interface
type Hook[S State, M any] interface {
    // Name returns Hook name
    Name() string
    // Priority returns the priority (the larger the number, the higher the priority, execute first)
    Priority() int
    // Async returns whether to execute asynchronously
    Async() bool
    //OnStateChange state change callback
    OnStateChange(ctx context.Context, id string, from, to S, metadata M) error
}
```- [ ] **Step 2: Create pkg/lifecycle/task_types.go**```go
package lifecycle// TaskState task status
type TaskState stringconst (
    TaskStatePending TaskState = "pending"
    TaskStateRunning TaskState = "running"
    TaskStateSucceeded TaskState = "succeeded"
    TaskStateFailed TaskState = "failed"
)//TaskMetadata task metadata
type TaskMetadata struct {
    TaskID string `json:"task_id"`
    UserID string `json:"user_id"`
    Project string `json:"project,omitempty"`
}
```- [ ] **Step 3: Create pkg/lifecycle/vm_types.go**```go
package lifecycle

// VMState virtual machine state
typeVMState stringconst (
    VMStatePending VMState = "pending"
    VMStateCreating VMState = "creating"
    VMStateRunning VMState = "running"
    VMStateSucceeded VMState = "succeeded"
    VMStateFailed VMState = "failed"
)//VMMetadata virtual machine metadata
type VMMetadata struct {
    VMID string `json:"vm_id"`
    TaskID string `json:"task_id"`
    UserID string `json:"user_id"`
    Region string `json:"region,omitempty"`
}
```- [ ] **Step 4: Submit**```bash
git add pkg/lifecycle/types.go pkg/lifecycle/task_types.go pkg/lifecycle/vm_types.go
git commit -m "feat(lifecycle): add type definitions for generic lifecycle manager"
```---

### Task 2: Implement generic LifecycleManager

**Files:**
- Create: `pkg/lifecycle/manager.go`
- Test: `pkg/lifecycle/manager_test.go`

- [ ] **Step 1: Write manager test case**```go
// pkg/lifecycle/manager_test.go
package lifecycleimport (
    "context"
    "testing"
    "github.com/redis/go-redis/v9"
    "github.com/stretchr/testify/assert"
)

func TestManager_Transition(t *testing.T) {
    rdb := redis.NewClient(&redis.Options{Addr: "localhost:6379"})
    defer rdb.Close() mgr := NewManager[TaskState, TaskMetadata](rdb)

    ctx := context.Background()
    meta := TaskMetadata{TaskID: "task-1", UserID: "user-1"}

    // Transition: pending -> running
    err := mgr.Transition(ctx, "task-1", TaskStateRunning, meta)
    assert.NoError(t, err)

    state, err := mgr.GetState(ctx, "task-1")
    assert.NoError(t, err)
    assert.Equal(t, TaskStateRunning, state)
}

func TestManager_InvalidTransition(t *testing.T) {
    rdb := redis.NewClient(&redis.Options{Addr: "localhost:6379"})
    defer rdb.Close()mgr := NewManager[TaskState, TaskMetadata](rdb)
    ctx := context.Background()
    meta := TaskMetadata{TaskID: "task-1", UserID: "user-1"}

    // Transition: pending -> succeeded (invalid)
    err := mgr.Transition(ctx, "task-1", TaskStateSucceeded, meta)
    assert.Error(t, err)
    assert.Contains(t, err.Error(), "invalid transition")
}

func TestManager_HookExecution(t *testing.T) {
    rdb := redis.NewClient(&redis.Options{Addr: "localhost:6379"})
    defer rdb.Close()

    mgr := NewManager[TaskState, TaskMetadata](rdb)

    var executed bool
    hook := &mockHook[TaskState, TaskMetadata]{
        onStateChange: func(ctx context.Context, id string, from, to TaskState, meta TaskMetadata) error {
            executed = true
            return nil
        },
    }
    mgr.Register(hook)ctx := context.Background()
    meta := TaskMetadata{TaskID: "task-1", UserID: "user-1"}
    err := mgr.Transition(ctx, "task-1", TaskStateRunning, meta)
    assert.NoError(t, err)
    assert.True(t, executed)
}

type mockHook[S State, M any] struct {
    onStateChange func(ctx context.Context, id string, from, to S, meta M) error
}func (h *mockHook[S, M]) Name() string { return "mock-hook" }
func (h *mockHook[S, M]) Priority() int { return 0 }
func (h *mockHook[S, M]) Async() bool { return false }
func (h *mockHook[S, M]) OnStateChange(ctx context.Context, id string, from, to S, meta M) error {
    return h.onStateChange(ctx, id, from, to, meta)
}
```- [ ] **Step 2: Running test verification failed**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go test ./pkg/lifecycle/... -v
# Expected: FAIL - package does not exist
```- [ ] **Step 3: Create pkg/lifecycle/manager.go to implement core logic**```go
package lifecycle

import (
    "context"
    "fmt"
    "log/slog"
    "sort"
    "sync"
    "time"

    "github.com/redis/go-redis/v9"
)// Manager generic life cycle manager
type Manager[S State, M any] struct {
    redis *redis.Client
    hooks []Hook[S, M]
    logger *slog.Logger
    mu sync.RWMutex
}// Opt configuration options
type Opt[S State, M any] func(*Manager[S, M])

//WithLogger sets the logger
func WithLogger[S State, M any](logger *slog.Logger) Opt[S, M] {
    return func(m *Manager[S, M]) {
        m.logger = logger
    }
}

// NewManager creates a life cycle manager
func NewManager[S State, M any](redis *redis.Client, opts ...Opt[S, M]) *Manager[S, M] {
    m := &Manager[S, M]{
        redis: redis,
        hooks: make([]Hook[S, M], 0),
        logger: slog.Default(),
    }
    for _, opt := range opts {
        opt(m)
    }
    return m
}// Register Register Hook (sorted by priority)
func (m *Manager[S, M]) Register(hooks ...Hook[S, M]) {
    m.mu.Lock()
    defer m.mu.Unlock()
    m.hooks = append(m.hooks, hooks...)
    sort.Slice(m.hooks, func(i, j int) bool {
        return m.hooks[i].Priority() > m.hooks[j].Priority()
    })
}// Transition state transition
func (m *Manager[S, M]) Transition(ctx context.Context, id string, to S, metadata M) error {
    key := m.stateKey(id)

    // 1. Get the current status
    fromRaw, _ := m.redis.HGet(ctx, key, "state").Result()
    from := S(fromRaw)
    if from == "" {
        from = m.defaultState()
    }

    // 2. Verify the legality of state transition
    if !m.isValidTransition(from, to) {
        return fmt.Errorf("invalid transition: %s -> %s", from, to)
    }// 3. Update status
    now := time.Now()
    if err := m.redis.HSet(ctx, key, map[string]any{
        "state": fmt.Sprintf("%v", to),
        "from_state": fmt.Sprintf("%v", from),
        "updated_at": now.UnixMilli(),
    }).Err(); err != nil {
        return err
    }

    // 4. Trigger Hook chain
    m.mu.RLock()
    hooks := m.hooks
    m.mu.RUnlock()for _, hook := range hooks {
        if hook.Async() {
            go m.execHook(ctx, hook, id, from, to, metadata)
        } else {
            if err := m.execHook(ctx, hook, id, from, to, metadata); err != nil {
                m.logger.Error("hook failed", "hook", hook.Name(), "error", err)
                return fmt.Errorf("hook %s failed: %w", hook.Name(), err)
            }
        }
    }

    m.logger.Info("state transitioned", "id", id, "from", from, "to", to)
    return nil
}// GetState gets the current state
func (m *Manager[S, M]) GetState(ctx context.Context, id string) (S, error) {
    state, err := m.redis.HGet(ctx, m.stateKey(id), "state").Result()
    if err != nil {
        var zero S
        return zero, err
    }
    return S(state), nil
}func (m *Manager[S, M]) execHook(ctx context.Context, hook Hook[S, M], id string, from, to S, metadata M) error {
    defer func() {
        if r := recover(); r != nil {
            m.logger.Error("hook panic", "hook", hook.Name(), "recover", r)
        }
    }()
    return hook.OnStateChange(ctx, id, from, to, metadata)
}

func (m *Manager[S, M]) stateKey(id string) string {
    return fmt.Sprintf("lifecycle:%s", id)
}

func (m *Manager[S, M]) defaultState() S {
    var zero S
    return zero
}// isValidTransition verifies the legality of state transition
var allowedTransitions = map[string]map[string]bool{
    "": {"pending": true, "running": true}, // Empty status can be transferred to pending or running
    "pending": {"running": true, "failed": true},
    "running": {"succeeded": true, "failed": true},
    "failed": {"running": true}, // You can try again after failure
    "succeeded": {},
}func (m *Manager[S, M]) isValidTransition(from, to S) bool {
    fromStr := fmt.Sprintf("%v", from)
    toStr := fmt.Sprintf("%v", to)
    nexts := allowedTransitions[fromStr]
    return nexts != nil && nexts[toStr]
}
```- [ ] **Step 4: Run the test to verify it passed**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go test ./pkg/lifecycle/... -v
# Expected: PASS
```- [ ] **Step 5: Submit**```bash
git add pkg/lifecycle/manager.go pkg/lifecycle/manager_test.gogit commit -m "feat(lifecycle): implement generic lifecycle manager with Hook support"
```---### Task 3: Implement VM life cycle Hooks

**Files:**
- Create: `pkg/lifecycle/vm_hooks.go`
- Test: `pkg/lifecycle/vm_hooks_test.go`

- [ ] **Step 1: Create VMTaskHook to update task status**```go
// pkg/lifecycle/vm_hooks.go
package lifecycle

import (
    "context"
    "log/slog"

"github.com/chaitin/MonkeyCode/backend/consts"
    "github.com/chaitin/MonkeyCode/backend/domain"
)

//Update associated task status when VMTaskHook VM status changes
type VMTaskHook struct {
    taskRepo domain.TaskRepo
    logger *slog.Logger
}

// NewVMTaskHook creates VM task Hook
func NewVMTaskHook(taskRepo domain.TaskRepo, logger *slog.Logger) *VMTaskHook {
    return &VMTaskHook{
        taskRepo: taskRepo,
        logger: logger.With("hook", "vm-task-hook"),
    }
}func (h *VMTaskHook) Name() string { return "vm-task-hook" }
func (h *VMTaskHook) Priority() int { return 100 } // high priority
func (h *VMTaskHook) Async() bool { return false } // Synchronous execution to ensure that task status is updated correctly

func (h *VMTaskHook) OnStateChange(ctx context.Context, id string, from, to VMState, metadata VMMetadata) error {
    if metadata.TaskID == "" {
        return nil
    }var targetStatus consts.TaskStatus
    switch to {
    case VMStateRunning:
        targetStatus = consts.TaskStatusProcessing
    case VMStateFailed:
        targetStatus = consts.TaskStatusError
    case VMStateSucceeded:
        targetStatus = consts.TaskStatusFinished
    default:
        return nil
    }h.logger.InfoContext(ctx, "updating task status", "task_id", metadata.TaskID, "status", targetStatus)
    return h.taskRepo.UpdateStatus(ctx, metadata.TaskID, targetStatus)
}
```- [ ] **Step 2: Create VMNotifyHook to send notification**```go
// pkg/lifecycle/vm_hooks.go (append)

// VMNotifyHook sends notification when VM status changes
typeVMNotifyHook struct {
    notify *dispatcher.Dispatcher
    logger *slog.Logger
}// NewVMNotifyHook creates VM notification Hook
func NewVMNotifyHook(notify *dispatcher.Dispatcher, logger *slog.Logger) *VMNotifyHook {
    return &VMNotifyHook{
        notify: notify,
        logger: logger.With("hook", "vm-notify-hook"),
    }
}func (h *VMNotifyHook) Name() string { return "vm-notify-hook" }
func (h *VMNotifyHook) Priority() int { return 50 }
func (h *VMNotifyHook) Async() bool { return true } // Asynchronous execution, no blocking state transition

func (h *VMNotifyHook) OnStateChange(ctx context.Context, vmID string, from, to VMState, metadata VMMetadata) error {
    var eventType string
    switch to {
    case VMStateRunning:
        eventType = domain.NotifyEventVMReady
    case VMStateFailed:
        eventType = domain.NotifyEventVMFailed
    case VMStateSucceeded:
        eventType = domain.NotifyEventVMCompleted
    default:
        return nil
    } event := &domain.NotifyEvent{
        EventType: eventType,
        SubjectUserID: metadata.UserID,
        RefID: vmID,
        Payload: domain.NotifyEventPayload{
            VMID: vmID,
            Status: string(to),
        },
    }h.logger.InfoContext(ctx, "publishing notify event", "event", eventType, "vm_id", vmID)
    return h.notify.Publish(ctx, event)
}
```- [ ] **Step 3: Write VM Hooks test**```go
// pkg/lifecycle/vm_hooks_test.go
package lifecycle

import (
    "context"
    "testing"
    "github.com/stretchr/assert"
    "github.com/chaitin/MonkeyCode/backend/domain"
)

func TestVMTaskHook_OnStateChange(t *testing.T) {
    mockRepo := &mockTaskRepo{}
    hook := NewVMTaskHook(mockRepo, nil)

    ctx := context.Background()
    meta := VMMetadata{TaskID: "task-1", UserID: "user-1"}

// VM Running -> Task status should be Processing
    err := hook.OnStateChange(ctx, "vm-1", VMStatePending, VMStateRunning, meta)
    assert.NoError(t, err)
    assert.Equal(t, consts.TaskStatusProcessing, mockRepo.lastStatus)// VM Failed -> Task status should be Error
    err = hook.OnStateChange(ctx, "vm-1", VMStateRunning, VMStateFailed, meta)
    assert.NoError(t, err)
    assert.Equal(t, consts.TaskStatusError, mockRepo.lastStatus)
}

type mockTaskRepo struct {
    lastStatus consts.TaskStatus
}func (m *mockTaskRepo) UpdateStatus(ctx context.Context, taskID string, status consts.TaskStatus) error {
    m.lastStatus = status
    return nil
}
```- [ ] **Step 4: Run test verification**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go test ./pkg/lifecycle/... -v -run TestVM
# Expected: PASS
```- [ ] **Step 5: Submit**```bash
git add pkg/lifecycle/vm_hooks.go pkg/lifecycle/vm_hooks_test.go
git commit -m "feat(lifecycle): add VM hooks for task status update and notifications"
```---

### Task 4: Implement Task life cycle Hooks**Files:**
- Create: `pkg/lifecycle/task_hooks.go`
- Test: `pkg/lifecycle/task_hooks_test.go`

- [ ] **Step 1: Create TaskNotifyHook**```go
// pkg/lifecycle/task_hooks.go
package lifecycle

import (
    "context"
    "log/slog"

    "github.com/chaitin/MonkeyCode/backend/domain"
    "github.com/chaitin/MonkeyCode/backend/pkg/notify/dispatcher"
)

// TaskNotifyHook sends notification when task status changes
type TaskNotifyHook struct {
    notify *dispatcher.Dispatcher
    logger *slog.Logger
}

// NewTaskNotifyHook creates a task notification Hook
func NewTaskNotifyHook(notify *dispatcher.Dispatcher, logger *slog.Logger) *TaskNotifyHook {
    return &TaskNotifyHook{
        notify: notify,
        logger: logger.With("hook", "task-notify-hook"),
    }
}func (h *TaskNotifyHook) Name() string { return "task-notify-hook" }
func (h *TaskNotifyHook) Priority() int { return 50 }
func (h *TaskNotifyHook) Async() bool { return true }func (h *TaskNotifyHook) OnStateChange(ctx context.Context, taskID string, from, to TaskState, metadata TaskMetadata) error {
    var eventType string
    switch to {
    case TaskStatePending:
        eventType = domain.NotifyEventTaskCreated
    case TaskStateRunning:
        eventType = domain.NotifyEventTaskStarted
    case TaskStateSucceeded:
        eventType = domain.NotifyEventTaskCompleted
    case TaskStateFailed:
        eventType = domain.NotifyEventTaskFailed
    default:
        return nil
    }event := &domain.NotifyEvent{
        EventType: eventType,
        SubjectUserID: metadata.UserID,
        RefID: taskID,
        Payload: domain.NotifyEventPayload{
            TaskID: taskID,
            Status: string(to),
        },
    }

h.logger.InfoContext(ctx, "publishing notify event", "event", eventType, "task_id", taskID)
    return h.notify.Publish(ctx, event)
}
```- [ ] **Step 2: Write Task Hooks test**```go
// pkg/lifecycle/task_hooks_test.go
package lifecycle

import (
    "context"
    "testing"
    "github.com/stretchr/assert"
)

func TestTaskNotifyHook_OnStateChange(t *testing.T) {
    mockNotify := &mockDispatcher{}
    hook := NewTaskNotifyHook(mockNotify, nil)

    ctx := context.Background()
    meta := TaskMetadata{TaskID: "task-1", UserID: "user-1"}// Task Pending -> TaskCreated notification
    err := hook.OnStateChange(ctx, "task-1", "", TaskStatePending, meta)
    assert.NoError(t, err)
    assert.Contains(t, mockNotify.events, domain.NotifyEventTaskCreated)// Task Running -> TaskStarted notification
    err = hook.OnStateChange(ctx, "task-1", TaskStatePending, TaskStateRunning, meta)
    assert.NoError(t, err)
    assert.Contains(t, mockNotify.events, domain.NotifyEventTaskStarted)
}

type mockDispatcher struct {
    events[]string
}func (m *mockDispatcher) Publish(ctx context.Context, event *domain.NotifyEvent) error {
    m.events = append(m.events, event.EventType)
    return nil
}
```- [ ] **Step 3: Run test verification**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go test ./pkg/lifecycle/... -v -run TestTask
# Expected: PASS
```- [ ] **Step 4: Submit**```bash
git add pkg/lifecycle/task_hooks.go pkg/lifecycle/task_hooks_test.go
git commit -m "feat(lifecycle): add Task hooks for notifications"
```---

### Task 5: Register LifecycleManager to DI container

**Files:**
- Modify: `pkg/register.go`- [ ] **Step 1: Modify pkg/register.go to add life cycle manager registration**Add in the `RegisterInfra` function (after the `// Tasker` comment):```go
// Lifecycle Manager (generic version)
do.Provide(i, func(i *do.Injector) (*lifecycle.Manager[lifecycle.TaskState, lifecycle.TaskMetadata], error) {
    r := do.MustInvoke[*redis.Client](i)
    l := do.MustInvoke[*slog.Logger](i)
    return lifecycle.NewManager[lifecycle.TaskState, lifecycle.TaskMetadata](r, lifecycle.WithLogger(l)), nil
})do.Provide(i, func(i *do.Injector) (*lifecycle.Manager[lifecycle.VMState, lifecycle.VMMetadata], error) {
    r := do.MustInvoke[*redis.Client](i)
    l := do.MustInvoke[*slog.Logger](i)
    return lifecycle.NewManager[lifecycle.VMState, lifecycle.VMMetadata](r, lifecycle.WithLogger(l)), nil
})
```- [ ] **Step 2: Add necessary import**```go
import (
    // ... existing imports
    "github.com/chaitin/MonkeyCode/backend/pkg/lifecycle"
)```- [ ] **Step 3: Verify that the compilation passed**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go build ./...
# Expected: PASS
```- [ ] **Step 4: Submit**```bash
git add pkg/register.go
git commit -m "feat: register lifecycle managers in DI container"
```---### Task 6: Refactor TaskUsecase to use the new architecture

**Files:**
- Modify: `biz/task/usecase/task.go`

- [ ] **Step 1: Update TaskUsecase structure**```go
// biz/task/usecase/task.go

type TaskUsecase struct {
    cfg *config.Config
    repo domain.TaskRepo
    modelRepo domain.ModelRepo
    logger *slog.Logger
    taskflow taskflow.Clienter
    loki *loki.Client
    redis *redis.Client
    notifyDispatcher *dispatcher.Dispatcher
    taskHook domain.TaskHook// New: Lifecycle Manager
    taskLifecycle *lifecycle.Manager[lifecycle.TaskState, lifecycle.TaskMetadata]
    vmLifecycle *lifecycle.Manager[lifecycle.VMState, lifecycle.VMMetadata]
}
```- [ ] **Step 2: Update NewTaskUsecase to inject Manager**```go
func NewTaskUsecase(i *do.Injector) (domain.TaskUsecase, error) {
    u := &TaskUsecase{
        cfg: do.MustInvoke[*config.Config](i),
        repo: do.MustInvoke[domain.TaskRepo](i),
        modelRepo: do.MustInvoke[domain.ModelRepo](i),
        logger: do.MustInvoke[*slog.Logger](i).With("module", "usecase.TaskUsecase"),
        taskflow: do.MustInvoke[taskflow.Clienter](i),
        loki: do.MustInvoke[*loki.Client](i),
        redis: do.MustInvoke[*redis.Client](i),
        notifyDispatcher: do.MustInvoke[*dispatcher.Dispatcher](i),//AddtaskLifecycle: do.MustInvoke[*lifecycle.Manager[lifecycle.TaskState, lifecycle.TaskMetadata]](i),
        vmLifecycle: do.MustInvoke[*lifecycle.Manager[lifecycle.VMState, lifecycle.VMMetadata]](i),
    }//Register VM Hooks
    u.vmLifecycle.Register(
        lifecycle.NewVMTaskHook(u.repo, u.logger),
        lifecycle.NewVMNotifyHook(u.notifyDispatcher, u.logger),
    )

    //Register Task Hooks
    u.taskLifecycle.Register(
        lifecycle.NewTaskNotifyHook(u.notifyDispatcher, u.logger),
    )// Remove old tasker callback registration
    // u.tasker.On(tasker.PhaseCreated, u.onCreated)
    // ...return u, nil
}
```- [ ] **Step 3: Refactor the Create method**```go
func (a *TaskUsecase) Create(ctx context.Context, user *domain.User, req domain.CreateTaskReq, token string) (*domain.ProjectTask, error) {
    // 1. Check Host online status
    r, err := a.taskflow.Host().IsOnline(ctx, &taskflow.IsOnlineReq[string]{
        IDs: []string{req.HostID},
    })
    if err != nil {
        return nil, errcode.ErrHostOffline.Wrap(err)
    }
    if !r.OnlineMap[req.HostID] {
        return nil, errcode.ErrHostOffline
    }

    req.Now = time.Now()// 2. Get the system prompt word
    if a.taskHook != nil && req.SystemPrompt == "" {
        if prompt, err := a.taskHook.GetSystemPrompt(ctx, req.Type, req.SubType); err == nil && prompt != "" {
            req.SystemPrompt = prompt
        }
    }var res *db.ProjectTask
    err = entx.WithTx2(ctx, a.db, func(tx *db.Tx) error {
        // ...Existing logic: Get Host, Model, Image

        // 3. Create task (status: pending)
        tk, err := tx.Task.Create().
            SetID(id).
            SetKind(req.Type).
            SetSubType(req.SubType).
            SetContent(req.Content).
            SetUserID(u.ID).
            SetStatus(consts.TaskStatusPending). //Initial status
            Save(ctx)
        if err != nil {
            return err
        }// 4. Create VM
        vm, err := a.taskflow.VirtualMachiner().Create(ctx, &taskflow.CreateVirtualMachineReq{
            // ... existing parameters
        })
        if err != nil {
            return err
        }
        if vm == nil {
            return fmt.Errorf("vm is nil")
        }// 5. Convert task status to Running (trigger Task Hooks)
        taskMeta := lifecycle.TaskMetadata{
            TaskID: tk.ID.String(),
            UserID: user.ID.String(),
            Project: req.Extra.ProjectID.String(),
        }
        if err := a.taskLifecycle.Transition(ctx, tk.ID.String(), lifecycle.TaskStateRunning, taskMeta); err != nil {
            a.logger.WarnContext(ctx, "task lifecycle transition failed", "error", err)
        }// 6. Convert VM status to Running (trigger VM Hooks, automatically update task status)
        vmMeta := lifecycle.VMMetadata{
            VMID: vm.ID,
            TaskID: tk.ID.String(),
            UserID: user.ID.String(),
        }
        if err := a.vmLifecycle.Transition(ctx, vm.ID, lifecycle.VMStateRunning, vmMeta); err != nil {
            a.logger.WarnContext(ctx, "vm lifecycle transition failed", "error", err)
        }// 7. Create MCP configuration and start Tasker (keep existing logic)
        mcps := []taskflow.McpServerConfig{...}
        if err := a.tasker.CreateTask(ctx, t.ID.String(), &domain.TaskSession{...}); err != nil {
            return err
        }

        return nil
    })

    if err != nil {
        a.logger.With("error", err, "req", req).ErrorContext(ctx, "failed to create task")
        return nil, err
    }result := cvt.From(res, &domain.ProjectTask{})

    // 8. Notify TaskHook
    if a.taskHook != nil {
        if err := a.taskHook.OnTaskCreated(ctx, result); err != nil {
            a.logger.WarnContext(ctx, "taskHook.OnTaskCreated failed", "error", err)
        }
    }

    return result, nil
}
```- [ ] **Step 4: Remove old callback method**

Remove the following methods (since Hook takes over these responsibilities):
-`onCreated`
-`onStarted`
-`onRunning`
-`onFinished`
-`onFailed`- [ ] **Step 5: Verify that the compilation passed**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go build ./...
# Expected: PASS
```- [ ] **Step 6: Submit**```bash
git add biz/task/usecase/task.go
git commit -m "refactor(task): use lifecycle manager instead of tasker callbacks"
```---

### Task 7: Clean up old code**Files:**
- Modify: `biz/task/usecase/task.go`
- Modify: `pkg/register.go`
- Delete: (optional) `pkg/tasker/tasker.go` - if confirmation is no longer needed- [ ] **Step 1: Remove Tasker registration in pkg/register.go**```go
// Delete or comment out:
// do.Provide(i, func(i *do.Injector) (*tasker.Tasker[*domain.TaskSession], error) {
// r := do.MustInvoke[*redis.Client](i)
// l := do.MustInvoke[*slog.Logger](i)
// return tasker.NewTasker(r, tasker.WithLogger[*domain.TaskSession](l)), nil
// })
```- [ ] **Step 2: Verify that no other modules depend on Tasker**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
grep -r "tasker\.Tasker" --include="*.go" .
# Expected: There may still be references only in biz/task/usecase/task.go
```- [ ] **Step 3: Remove the reference to tasker in TaskUsecase**```go
// Delete the following in the TaskUsecase structure:
// tasker *tasker.Tasker[*domain.TaskSession]
```- [ ] **Step 4: Submit**```bash
git add pkg/register.go biz/task/usecase/task.go
git commit -m "chore: remove deprecated tasker dependency"
```---### Task 8: Integration testing**Files:**- Create: `pkg/lifecycle/integration_test.go`- [ ] **Step 1: Write integration tests**```go
// pkg/lifecycle/integration_test.go
package lifecycle

import (
    "context"
    "testing"
    "github.com/redis/go-redis/v9"
    "github.com/stretchr/testify/assert"
)

// TestIntegration_VMToTaskStatus tests VM status changes to automatically update task status
func TestIntegration_VMToTaskStatus(t *testing.T) {
    rdb := redis.NewClient(&redis.Options{Addr: "localhost:6379"})
    defer rdb.Close()
    rdb.FlushAll(context.Background())

    //Create VM Manager (with VMTaskHook)
    taskRepo := &mockTaskRepo{}
    mgr := NewManager[VMState, VMMetadata](rdb)
    mgr.Register(&VMTaskHook{taskRepo: taskRepo})

    ctx := context.Background()
    meta := VMMetadata{TaskID: "task-1", UserID: "user-1"}// VM: pending -> running
    err := mgr.Transition(ctx, "vm-1", VMStateRunning, meta)
    assert.NoError(t, err)// Verify: task status is updated to Processing
    assert.Equal(t, consts.TaskStatusProcessing, taskRepo.lastStatus)

    // VM: running -> succeeded
    err = mgr.Transition(ctx, "vm-1", VMStateSucceeded, meta)
    assert.NoError(t, err)

    // Verify: task status is updated to Finished
    assert.Equal(t, consts.TaskStatusFinished, taskRepo.lastStatus)
}

// TestIntegration_TaskNotifications sends notifications for test task status changes
func TestIntegration_TaskNotifications(t *testing.T) {
    rdb := redis.NewClient(&redis.Options{Addr: "localhost:6379"})
    defer rdb.Close()
    rdb.FlushAll(context.Background())

    notify := &mockDispatcher{}
    mgr := NewManager[TaskState, TaskMetadata](rdb)
    mgr.Register(&TaskNotifyHook{notify: notify})ctx := context.Background()
    meta := TaskMetadata{TaskID: "task-1", UserID: "user-1"}// Task: (empty) -> pending
    err := mgr.Transition(ctx, "task-1", TaskStatePending, meta)
    assert.NoError(t, err)

    // Verification: TaskCreated notification sent
    assert.Contains(t, notify.events, domain.NotifyEventTaskCreated)
}
```- [ ] **Step 2: Run integration tests**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go test ./pkg/lifecycle/... -v -run Integration
# Expected: PASS
```- [ ] **Step 3: Submit**```bash
git add pkg/lifecycle/integration_test.go
git commit -m "test(lifecycle): add integration tests for hooks"
```---

### Task 9: Update documentation and validation

**Files:**
- Create: `pkg/lifecycle/README.md`

- [ ] **Step 1: Create README document**```markdown
#LifecyclePackage

A generic lifecycle management framework that supports custom state types and metadata.## Architecture```┌─────────────────────────────────────────┐
│ LifecycleManager[S, M] │
│ - Register(hooks...) │
│ - Transition(ctx, id, to, metadata) │
│ - GetState(ctx, id) │
└──────────────────────────────────────────┘
           │
           │ trigger
           ▼
┌─────────────────────────────────────────────
│ Hook Pipeline │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ │
│ │ Hook 1 │→│ Hook 2 │→│ Hook 3 │ │
│ │ (sync) │ │ (async) │ │ (async) │ │
│ └─────────┘ └─────────┘ └─────────┘ │
└───────────────────────────────────────────┘```

## Usage example

### Define status type```go
type OrderState string
const (
    OrderStatePending OrderState = "pending"
    OrderStatePaid OrderState = "paid"
    OrderStateShipped OrderState = "shipped"
    OrderStateDelivered OrderState = "delivered"
)type OrderMetadata struct {
    OrderID string
    UserID string
    Amount float64
}
```### Create Manager and register Hooks```go
mgr := lifecycle.NewManager[OrderState, OrderMetadata](redis)mgr.Register(
    &OrderNotifyHook{notify: dispatcher},
    &OrderAuditHook{audit: auditor},
)
```### State transition```go
meta := OrderMetadata{OrderID: "123", UserID: "user-1", Amount: 99.99}
err := mgr.Transition(ctx, "order-123", OrderStatePaid, meta)
//Hooks are automatically triggered
```## Hook interface```go
type Hook[S State, M any] interface {
    Name() string
    Priority() int // The larger the number, the higher the priority
    Async() bool // Whether to execute asynchronously
    OnStateChange(ctx context.Context, id string, from, to S, metadata M) error
}
```## State transition rules| Current status | Allow transition to |
|---------|-------------------|
| (empty) | pending, running |
| pending | running, failed |
| running | succeeded, failed |
| failed | running (retry) |
| succeeded | (final state) |```- [ ] **Step 2: Verify that all tests pass**```bash
cd /Users/yoko/chaitin/ai/MonkeyCode/backend
go test ./pkg/lifecycle/... ./biz/task/... -v
# Expected: All tests PASS
```- [ ] **Step 3: Complete functional verification**```bash
# Start the service and create tasks, verify:
# 1. The status is correct after the task is created
# 2. After the VM is successfully created, the task status is automatically updated.
# 3. The notification is sent correctly
```- [ ] **Step 4: Submit**```bash
git add pkg/lifecycle/README.md
git commit -m "docs(lifecycle): add README documentation"
```---

## SummaryAfter completing all the above tasks, you will have:1. ✅ **Generic LifecycleManager** - supports any state type and metadata
2. ✅ **VM life cycle management** - independent Manager and Hooks
3. ✅ **Task life cycle management** - independent Manager and Hooks
4. ✅ **Decoupled business logic** - TaskUsecase is no longer directly coupled to tasker callbacks
5. ✅ **Complete Test Coverage** - Unit Testing + Integration Testing
6. ✅ **Complete documentation** - README and usage examples

---

## Risk points| Risks | Mitigation Measures |
|------|---------|
| State transition failure leads to business interruption | Hook failure records log but does not roll back the state |
| Redis connection issues | Ensure Redis high availability and add a retry mechanism |
| Asynchronous Hook is lost | Consider adding Hook execution log table persistence |
| Conflict with existing tasker | Gradual migration, run in parallel first and then remove old code |

---

**Plan complete.** Two execution options:

1. **Subagent-Driven (recommended)** - Each Task is executed by an independent subagent, and review checkpoint is performed between Tasks
2. **Inline Execution** - batch execution using executing-plans in the current session

Which way to choose?