#LifecyclePackage

A generic lifecycle management framework that supports custom state types and metadata.

## Architecture description```
┌─────────────────────────────────────────────
│ Manager[I, S, M] │
│ - Transition(ctx, id, to, metadata) │
│ - GetState(ctx, id) │
│ - Register(hooks...) │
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
└───────────────────────────────────────────┘```### Core components| Components | Description |
|------|------|
| `Manager[I, S, M]` | Generic life cycle manager, `I` is the ID type (comparable), `S` is the status type (based on string), `M` is the metadata type |
| `Hook[I, S, M]` | Life cycle hook interface, supports synchronous/asynchronous execution |
| `State` | State type constraints (`~string`, supports string and its derived types) |

### Design features- **Completely generic**: Supports any `comparable` ID type (`string`/`uuid.UUID`/`int`, etc.), any `string`-based status type, and any metadata type
- **Hook Chain**: Supports multiple Hooks to be executed in order of priority (the larger the priority number, the first to execute)
- **Asynchronous support**: Hook can be configured for asynchronous execution without blocking state transitions
- **Redis Persistence**: State and metadata storage uses Redis Hash structure
- **State transition verification**: Built-in state transition rule verification to prevent illegal state jumps

---

## Usage example

### 1. Define status type and metadata```go
package lifecycle

//Task status
type TaskState stringconst (
    TaskStatePending TaskState = "pending"
    TaskStateRunning TaskState = "running"
    TaskStateFailed TaskState = "failed"
    TaskStateSucceeded TaskState = "succeeded"
)//Task metadata
type TaskMetadata struct {
    TaskID uuid.UUID `json:"task_id"`
    UserID string `json:"user_id"`
}```### 2. Create Manager and register Hooks```go
import "github.com/chaitin/MonkeyCode/backend/pkg/lifecycle"

// Create Manager (Task uses uuid.UUID as ID)
taskMgr := lifecycle.NewManager[uuid.UUID, TaskState, TaskMetadata](
    redisClient,
    lifecycle.WithTransitions[uuid.UUID, TaskState, TaskMetadata](lifecycle.TaskTransitions()),
    lifecycle.WithLogger(logger),
)

// Register Hooks (automatically sorted by priority)
taskMgr.Register(
    lifecycle.NewTaskNotifyHook(notifyDispatcher, logger),
    lifecycle.NewTaskCreateHook(redisClient, taskflowClient, logger),
)```### 3. State transition```go
ctx := context.Background()

//Execution state transition: pending -> running
meta := TaskMetadata{
    TaskID: taskID,
    UserID: "user-456",
}
err := taskMgr.Transition(ctx, taskID, TaskStateRunning, meta)
if err != nil {
    return err
}
// Hooks are automatically triggered (by priority: TaskCreateHook -> TaskNotifyHook)
```### 4. Get the current status```go
state, err := taskMgr.GetState(ctx, taskID)
if err != nil {
    return err
}
```---

## Hook interface definition```go
type Hook[I comparable, S State, M any] interface {
    // Name returns Hook name
    Name() string

    // Priority returns the priority (the larger the number, the higher the priority, execute first)
    Priority() int

    // Async returns whether to execute asynchronously
    Async() bool

    //OnStateChange state change callback
    OnStateChange(ctx context.Context, id I, from, to S, metadata M) error
}
```### Hook implementation example```go
type TaskNotifyHook struct {
    notify *dispatcher.Dispatcher
    logger *slog.Logger
}func (h *TaskNotifyHook) Name() string { return "task-notify-hook" }
func (h *TaskNotifyHook) Priority() int { return 50 }
func (h *TaskNotifyHook) Async() bool { return true }

func (h *TaskNotifyHook) OnStateChange(ctx context.Context, taskID uuid.UUID, from, to TaskState, meta TaskMetadata) error {
    //Send notification logic
    event := &NotifyEvent{
        EventType: consts.NotifyEventTaskCompleted,
        Payload: map[string]any{"status": to, "task_id": taskID},
    }
    return h.notify.Publish(ctx, event)
}
```---

## State transition rules

### Default state transition rules

#### Task state transition| Current state (from) | Allowed transitions to (to) | Description |
|------------------|-----------------------|---------------|
| (empty) | pending, running | initial creation |
| pending | running, failed | pending status |
| running | succeeded, failed | executing status |
| failed | running | If failed, you can try again |
| succeeded | (none) | final state |

#### VM state transition

| Current state (from) | Allowed transitions to (to) | Description |
|------------------|----------------------------|---------------|
| (empty) | pending, creating | initial creation |
| pending | creating, failed | pending status |
| creating | running, failed | Creating status |
| running | succeeded, failed | running status |
| failed | running | If failed, you can try again |
| succeeded | (none) | final state |### State transition flow chart```
Task life cycle:
    (empty)
       │
       ├─────────────┐
       ▼ ▼
   pending running
       │ │
       │ ├─────────────┐
       ▼ ▼ ▼
    running succeeded failed
       │ │
       ├─────────────┐ │
       ▼ ▼ │
   succeeded failed ──────────┘

VM life cycle:
    (empty)
       │
       ├─────────────┐
       ▼ ▼
   pending creating
       │ │
       │ ├─────────────┐
       ▼ ▼ ▼
    creating running failed
       │ │ │
       │ ├──────────────┤
       ▼ ▼ │
   succeeded failed ───────────┘
```### Custom state transitionUse the `WithTransitions` option to customize state transition rules:```go
// Order status example
type OrderState string

const (
    OrderStatePending OrderState = "pending"
    OrderStatePaid OrderState = "paid"
    OrderStateShipped OrderState = "shipped"
    OrderStateDelivered OrderState = "delivered"
)

customTransitions := map[OrderState][]OrderState{
    OrderStatePending: {OrderStatePaid},
    OrderStatePaid: {OrderStateShipped, OrderStateRefunded},
    OrderStateShipped: {OrderStateDelivered},
    OrderStateDelivered: {},
}

mgr := lifecycle.NewManager[string, OrderState, OrderMetadata](
    redisClient,
    lifecycle.WithTransitions(customTransitions),
)
```---

## Built-in Hook

### Task related Hooks| Hook | Description | Priority | Execution Mode |
|------|------|--------|---------|
| `TaskNotifyHook` | Send notification when task status changes | 50 | Asynchronous |
| `TaskCreateHook` | Read from Redis during TaskStateRunning CreateTaskReq Create taskflow task | 80 | Synchronization |

### VM related Hooks

| Hook | Description | Priority | Execution Mode |
|------|------|--------|---------|
| `VMTaskHook` | Update associated task status when VM status changes | 100 | Synchronization |
| `VMNotifyHook` | Send notification when VM status changes | 50 | Asynchronous |

### Hook execution sequence example

When the VM status changes to `Running`:```
1. VMTaskHook (Priority=100, sync)
   └─→ Update task status to Processing

2. TaskCreateHook (Priority=80, sync)
   └─→ Read CreateTaskReq from Redis and create taskflow task

3. VMNotifyHook (Priority=50, async)
   └─→ Send VMReady notification
```---## Typical usage scenario: Task + VM life cycle management

### Complete process```
1. TaskUsecase.Create()
   ├─ Create task record (database)
   ├─ Create VM (taskflow)
   ├─ Store CreateTaskReq to Redis (expires according to task.create_req_ttl_seconds configuration, default 10 minutes)
   │ key: task:create_req:{taskID}
   ├─ taskMgr.Transition(taskID, TaskStatePending, meta)
   └─ vmMgr.Transition(vmID, VMStatePending, meta)

2. VM ready (InternalHandler.VmReady)
   └─ vmMgr.Transition(vmID, VMStateRunning, meta)
       ├─ VMTaskHook: Update task status to Processing
       ├─ TaskCreateHook: Read CreateTaskReq from Redis → Create taskflow task → Delete key
       └─ VMNotifyHook: Send VMReady notification3. Task completed
   └─ taskMgr.Transition(taskID, TaskStateSucceeded, meta)
       └─ TaskNotifyHook: Send TaskCompleted notification
```### Code Example```go
//Create task
func (a *TaskUsecase) Create(ctx context.Context, user *domain.User, req domain.CreateTaskReq, token string) (*domain.ProjectTask, error) {
    // 1. Create task record
    pt, err := a.repo.Create(ctx, user, req, token, func(...) {
        // 2. Create VM
        vm := a.taskflow.VirtualMachiner().Create(...)

        // 3. Temporarily store CreateTaskReq (expires according to task.create_req_ttl_seconds configuration)
        reqKey := fmt.Sprintf("task:create_req:%s", task.ID)
        a.redis.Set(ctx, reqKey, createReq, createReqTTL(a.cfg))

        // 4. Initialization state (Transition will automatically trigger Hook)
        taskMeta := lifecycle.TaskMetadata{TaskID: t.ID, UserID: user.ID.String()}
        a.taskLifecycle.Transition(ctx, t.ID, lifecycle.TaskStatePending, taskMeta)vmMeta := lifecycle.VMMetadata{VMID: vm.ID, TaskID: t.ID.String(), UserID: user.ID.String()}
        a.vmLifecycle.Transition(ctx, vm.ID, lifecycle.VMStatePending, vmMeta)

        return vm, nil
    })

    return pt,nil
}

// VM ready callback
func (h *InternalHandler) VmReady(vmID string) error {
    // Convert VM state and automatically trigger Hook chain
    meta := lifecycle.VMMetadata{...}
    return h.vmLifecycle.Transition(ctx, vmID, lifecycle.VMStateRunning, meta)
}
```---

## API Reference

### Manager method| Method | Signature | Description |
|------|------|------|
| `NewManager` | `func NewManager[I comparable, S State, M any](redis *redis.Client, opts ...Opt) *Manager[I, S, M]` | Create life cycle manager |
| `Transition` | `func (m *Manager) Transition(ctx context.Context, id I, to S, metadata M) error` | Execute state transition (trigger Hook chain) |
| `GetState` | `func (m *Manager) GetState(ctx context.Context, id I) (S, error)` | Get current status |
| `Register` | `func (m *Manager[I, S, M]) Register(hooks ...Hook[I, S, M])` | Register Hook (automatically sorted by priority) |

### Configuration options

| Options | Signature | Description |
|------|------|------|
| `WithLogger` | `func WithLogger[I, S, M](logger *slog.Logger) Opt[I, S, M]` | Set up logger |
| `WithTransitions` | `func WithTransitions[I, S, M](transitions map[S][]S) Opt[I, S, M]` | Set state transition rules |### Built-in utility functions

| Function | Signature | Description |
|------|------|------|
| `TaskTransitions` | `func TaskTransitions() map[TaskState][]TaskState` | Get Task default state transition rules |
| `VMTransitions` | `func VMTransitions() map[VMState][]VMState` | Get VM default state transition rules |

---

## Redis storage structure```
Key: lifecycle:{id}
Type: Hash
Fields:
  - state: current state (string)
  - from_state: previous state (string)
  - updated_at: update timestamp (milliseconds)

Example:
lifecycle:task-uuid-123
  state: "running"
  from_state: "pending"
  updated_at: 1710891245678
```**Note**: Metadata is currently not stored persistently and is passed in by the caller through the `Transition` method for use by Hook.

---

## Type definition

### TaskState```go
type TaskState stringconst (
    TaskStatePending TaskState = "pending"
    TaskStateRunning TaskState = "running"
    TaskStateFailed TaskState = "failed"
    TaskStateSucceeded TaskState = "succeeded"
)
```### VMState```go
typeVMState string

const (
    VMStatePending VMState = "pending"
    VMStateCreating VMState = "creating"
    VMStateRunning VMState = "running"
    VMStateFailed VMState = "failed"
    VMStateSucceeded VMState = "succeeded"
)
```### TaskMetadata```go
type TaskMetadata struct {
    TaskID uuid.UUID `json:"task_id"`
    UserID string `json:"user_id"`
}
```### VMMetadata```go
type VMMetadata struct {
    VMID string `json:"vm_id"`
    TaskID string `json:"task_id"`
    UserID string `json:"user_id"`
}
```---

## Test

Run unit tests:```bash
go test ./pkg/lifecycle/... -v
```Run integration tests:```bash
go test ./pkg/lifecycle/... -v -run Integration
```Run a specific Hook test:```bash
go test ./pkg/lifecycle/... -v -run TestTaskCreateHook
```