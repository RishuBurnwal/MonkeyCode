# VM idle sleep and recycling implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the existing TTL expiration mechanism with an automatic sleep (10 minutes) and recycle (7 days) policy based on idle detection.

**Architecture:** taskflow monitors TaskStream activities and reports to MonkeyCode through EventReport HTTP callback; MonkeyCode uses three Redis DelayQueue (sleep/notify/recycle) to manage idle timers and refresh the scores of all queues when the user is active.

**Tech Stack:** Go, Redis DelayQueue (ZSet), gRPC, HTTP callbacks

**Spec:** `docs/superpowers/specs/2026-03-19-vm-idle-sleep-recycle-design.md`

---

## File structure### MonkeyCode (`/Users/yoko/chaitin/ai/MonkeyCode/backend`)

| Operations | Documentation | Responsibilities |
|------|------|------|
| Create | `pkg/delayqueue/vmidlequeue.go` | Factory functions for three idle queues |
| Modification | `domain/host.go:60-66` | Added VmIdleInfo, updated HostUsecase interface |
| Modification | `biz/host/usecase/host.go` | Remove old TTL logic, add RefreshIdleTimers and three consumers |
| Modify | `biz/host/handler/v1/host.go` | Call RefreshIdleTimers in VM handler |
| Modify | `biz/host/handler/v1/internal.go` | Add VMActivity callback endpoint |
| Modify | `biz/host/register.go` | Update route registration |
| Modify | `pkg/taskflow/types.go:47-69` | Add sleeping status |

### taskflow (`/Users/yoko/chaitin/ai/taskflow`)| Operations | Documentation | Responsibilities |
|------|------|------|
| Modify | `types/task.go` | Add VMActivity structure |
| Modification | `internal/connector/eventreport.go` | Added ReportVMActivity method |
| Modify | `internal/agent/handler/grpc/task.go` | TaskStream message is reported when active |

---

## Task 1: Define data structure and interface (MonkeyCode)

**Files:**
- Modify: `domain/host.go`
- Modify: `pkg/taskflow/types.go`

- [ ] **Step 1: Add VmIdleInfo structure**In `domain/host.go`, add next to the `VmExpireInfo` definition:```go
// VmIdleInfo idle queue payload
type VmIdleInfo struct {
	UID uuid.UUID `json:"uid"`
	VmID string `json:"vm_id"`
	HostID string `json:"host_id"`
	EnvID string `json:"env_id"`
}```> Note: The task information (TaskID, Name) required for notification is not carried in the payload. When triggered by the notify consumer, it is obtained from the DB query `vm.Edges.Tasks` to avoid information inconsistency caused by payload expiration.

- [ ] **Step 2: Add sleeping status constant**

Added in the status constant area of `pkg/taskflow/types.go`:```go
const VirtualMachineStatusSleeping VirtualMachineStatus = "sleeping"```- [ ] **Step 3: Update HostUsecase interface**

In the `HostUsecase` interface of `domain/host.go`:
- Added `RefreshIdleTimers(ctx context.Context, vmID string, payload *VmIdleInfo) error`
- Note: The deletion of `FireExpiredVM` and `EnqueueAllCountDownVM` is postponed to Task 9 to avoid intermediate compilation errors.

- [ ] **Step 4: Commit**```bash
git add domain/host.go pkg/taskflow/types.go
git commit -m "feat(idle): define VmIdleInfo struct and sleeping status"
```---

## Task 2: Create idle queue infrastructure (MonkeyCode)

**Files:**
- Create: `pkg/delayqueue/vmidlequeue.go`

- [ ] **Step 1: Create vmidlequeue.go**

Referring to the existing `vmexpirequeue.go` pattern, create factory functions for three queues:```go
package delayqueue

import (
	"log/slog"
	"time"

	"github.com/redis/go-redis/v9"

	"github.com/chaitin/MonkeyCode/backend/domain"
)// VMSleepQueue 10 minutes idle sleep queue
type VMSleepQueue struct {
	*RedisDelayQueue[*domain.VmIdleInfo]
}

// VMNotifyQueue recycles the early warning notification queue
typeVMNotifyQueue struct {
	*RedisDelayQueue[*domain.VmIdleInfo]
}

// VMRecycleQueue 7-day idle recycling queue
typeVMRecycleQueue struct {
	*RedisDelayQueue[*domain.VmIdleInfo]
}

func NewVMSleepQueue(rdb *redis.Client, logger *slog.Logger) *VMSleepQueue {
	return &VMSleepQueue{NewRedisDelayQueue[*domain.VmIdleInfo](rdb, logger,
		WithPrefix[*domain.VmIdleInfo]("mcai:vmsleep"),
		WithPollInterval[*domain.VmIdleInfo](5*time.Second),
		WithRequeueDelay[*domain.VmIdleInfo](1*time.Minute),
	)}
}func NewVMNotifyQueue(rdb *redis.Client, logger *slog.Logger) *VMNotifyQueue {
	return &VMNotifyQueue{NewRedisDelayQueue[*domain.VmIdleInfo](rdb, logger,
		WithPrefix[*domain.VmIdleInfo]("mcai:vmnotify"),
		WithPollInterval[*domain.VmIdleInfo](30*time.Second),
		WithRequeueDelay[*domain.VmIdleInfo](1*time.Minute),
		WithJobTTL[*domain.VmIdleInfo](8*24*time.Hour),
	)}
}func NewVMRecycleQueue(rdb *redis.Client, logger *slog.Logger) *VMRecycleQueue {
	return &VMRecycleQueue{NewRedisDelayQueue[*domain.VmIdleInfo](rdb, logger,
		WithPrefix[*domain.VmIdleInfo]("mcai:vmrecycle"),
		WithPollInterval[*domain.VmIdleInfo](30*time.Second),
		WithRequeueDelay[*domain.VmIdleInfo](1*time.Minute),
		WithJobTTL[*domain.VmIdleInfo](8*24*time.Hour),
	)}
}
```> Note: You must use a named wrapper structure (not the type alias `=`), otherwise samber/do will have a DI registration conflict because the underlying types of the three queues are the same.

- [ ] **Step 2: Commit**```bash
git add pkg/delayqueue/vmidlequeue.go
git commit -m "feat(idle): add idle queue factory functions"
```---

## Task 3: Implement RefreshIdleTimers and three consumers (MonkeyCode)

**Files:**
- Modify: `biz/host/usecase/host.go`

- [ ] **Step 1: Replace the HostUsecase field**In the `HostUsecase` structure:
- Remove `vmexpireQueue *delayqueue.VMExpireQueue` (line 39)
- Added three new queue fields:```go
vmSleepQueue *delayqueue.VMSleepQueue
vmNotifyQueue *delayqueue.VMNotifyQueue
vmRecycleQueue *delayqueue.VMRecycleQueue
```- [ ] **Step 2: Update NewHostUsecase constructor**Replace the injection of `vmexpireQueue` with three new queues and replace the goroutine startup:```go
func NewHostUsecase(i *do.Injector) (domain.HostUsecase, error) {
	h := &HostUsecase{
		cfg: do.MustInvoke[*config.Config](i),
		redis: do.MustInvoke[*redis.Client](i),
		taskflow: do.MustInvoke[taskflow.Clienter](i),
		logger: do.MustInvoke[*slog.Logger](i).With("module", "HostUsecase"),
		repo: do.MustInvoke[domain.HostRepo](i),
		userRepo: do.MustInvoke[domain.UserRepo](i),
		vmSleepQueue: do.MustInvoke[*delayqueue.VMSleepQueue](i),
		vmNotifyQueue: do.MustInvoke[*delayqueue.VMNotifyQueue](i),
		vmRecycleQueue: do.MustInvoke[*delayqueue.VMRecycleQueue](i),
	}

	if pc, err := do.Invoke[domain.PrivilegeChecker](i); err == nil {
		h.privilegeChecker = pc
	}go h.vmSleepConsumer()
	go h.vmNotifyConsumer()
	go h.vmRecycleConsumer()
	return h, nil
}
```- [ ] **Step 3: Implement RefreshIdleTimers (including debounce)**```go
const (
	VM_SLEEP_QUEUE_KEY = "vm:idle:sleep"
	VM_NOTIFY_QUEUE_KEY = "vm:idle:notify"
	VM_RECYCLE_QUEUE_KEY = "vm:idle:recycle"
)

func (h *HostUsecase) RefreshIdleTimers(ctx context.Context, vmID string, payload *domain.VmIdleInfo) error {
	debounceKey := fmt.Sprintf("vm:idle:debounce:%s", vmID)
	if ok, _ := h.redis.SetNX(ctx, debounceKey, "1", 30*time.Second).Result(); !ok {
		return nil
	}now := time.Now()
	if _, err := h.vmSleepQueue.Enqueue(ctx, VM_SLEEP_QUEUE_KEY, payload, now.Add(10*time.Minute), vmID); err != nil {
		h.logger.ErrorContext(ctx, "failed to enqueue sleep", "error", err, "vmID", vmID)
	}
	if _, err := h.vmNotifyQueue.Enqueue(ctx, VM_NOTIFY_QUEUE_KEY, payload, now.Add(7*24*time.Hour-1*time.Hour), vmID); err != nil {
		h.logger.ErrorContext(ctx, "failed to enqueue notify", "error", err, "vmID", vmID)
	}
	if _, err := h.vmRecycleQueue.Enqueue(ctx, VM_RECYCLE_QUEUE_KEY, payload, now.Add(7*24*time.Hour), vmID); err != nil {
		h.logger.ErrorContext(ctx, "failed to enqueue recycle", "error", err, "vmID", vmID)
	}
	return nil
}
```- [ ] **Step 4: Implement vmSleepConsumer**```go
func (h *HostUsecase) vmSleepConsumer() {
	logger := h.logger.With("fn", "vmSleepConsumer")
	for {
		err := h.vmSleepQueue.StartConsumer(context.Background(), VM_SLEEP_QUEUE_KEY,func(ctx context.Context, job *delayqueue.Job[*domain.VmIdleInfo]) error {
				logger.InfoContext(ctx, "vm idle sleep triggered", "vmID", job.Payload.VmID)
				// Phase 1: Only mark the status as sleeping
				// Phase 2: Call agent gRPC sleep interface
				if err := h.repo.UpdateVirtualMachine(ctx, job.Payload.VmID, func(vmuo *db.VirtualMachineUpdateOne) error {
					vmuo.SetStatus(string(taskflow.VirtualMachineStatusSleeping))
					return nil
				}); err != nil {
					logger.ErrorContext(ctx, "failed to mark vm sleeping", "error", err)
					return err
				}
				return nil
			})
		logger.Warn("sleep consumer error, retrying...", "error", err)
		time.Sleep(10 * time.Second)
	}
}
```- [ ] **Step 5: Implement vmNotifyConsumer**```go
func (h *HostUsecase) vmNotifyConsumer() {
	logger := h.logger.With("fn", "vmNotifyConsumer")
	for {
		err := h.vmNotifyQueue.StartConsumer(context.Background(), VM_NOTIFY_QUEUE_KEY,func(ctx context.Context, job *delayqueue.Job[*domain.VmIdleInfo]) error {
				logger.InfoContext(ctx, "vm recycle notify triggered", "vmID", job.Payload.VmID)
				//Send recycling warning through Notify module (task dimension)
				// TODO: Connect to existing Notify module
				return nil
			})
		logger.Warn("notify consumer error, retrying...", "error", err)
		time.Sleep(10 * time.Second)
	}
}
```- [ ] **Step 6: Implement vmRecycleConsumer**```go
func (h *HostUsecase) vmRecycleConsumer() {
	logger := h.logger.With("fn", "vmRecycleConsumer")
	for {
		err := h.vmRecycleQueue.StartConsumer(context.Background(), VM_RECYCLE_QUEUE_KEY,
			func(ctx context.Context, job *delayqueue.Job[*domain.VmIdleInfo]) error {
				innerLogger := logger.With("job", job)
				innerLogger.InfoContext(ctx, "vm recycle triggered")ctx = entx.SkipSoftDelete(ctx)
				vm, err := h.repo.GetVirtualMachine(ctx, job.Payload.VmID)
				if err != nil {
					innerLogger.ErrorContext(ctx, "failed to get vm", "error", err)
					return nil
				}

				if err := h.taskflow.VirtualMachiner().Delete(ctx, &taskflow.DeleteVirtualMachineReq{
					UserID: vm.UserID.String(),
					HostID: vm.HostID,
					ID: vm.EnvironmentID,
				}); err != nil {
					innerLogger.ErrorContext(ctx, "failed to delete vm", "error", err)
				}

				if err := h.repo.UpdateVirtualMachine(ctx, vm.ID, func(vmuo *db.VirtualMachineUpdateOne) error {
					vmuo.SetIsRecycled(true)
					return nil
				}); err != nil {
					innerLogger.ErrorContext(ctx, "failed to update vm", "error", err)
					return err
				}
				return nil
			})
		logger.Warn("recycle consumer error, retrying...", "error", err)
		time.Sleep(10 * time.Second)
	}
}
```- [ ] **Step 7: Commit**```bash
git add biz/host/usecase/host.go
git commit -m "feat(idle): implement RefreshIdleTimers and idle consumers"
```---

## Task 4: Taskflow side VMActivity reporting (taskflow)

**Files:**
- Modify: `types/task.go`
- Modify: `internal/connector/eventreport.go`

- [ ] **Step 1: Add VMActivity structure**

Added in `types/task.go`:```go
typeVMActivity struct {
	VMID string `json:"vm_id"`
	LastActiveAt int64 `json:"last_active_at"` // Unix timestamp
}
```- [ ] **Step 2: Added ReportVMActivity method to EventReport**In `internal/connector/eventreport.go`, refer to the existing `ReportHostInfo` mode addition (using hard-coded paths, consistent with other methods):```go
func (e *EventReport) ReportVMActivity(activity *types.VMActivity) error {
	_, err := request.Post[any](e.client, context.Background(), "/internal/vm/activity", activity)
	return err
}
```No need to add a new config field.

- [ ] **Step 3: Commit**```bash
git add types/task.go internal/connector/eventreport.go
git commit -m "feat(idle): add VMActivity reporting in taskflow"
```---

## Task 5: TaskStream activity monitoring (taskflow)

**Files:**
- Modify: `internal/agent/handler/grpc/task.go`

- [ ] **Step 1: Report activity in TaskStream recv callback**In the `Task()` method of `task.go`, the recv callback calls EventReport after processing the message:```go
//In the recv handler, report every time a message is received
go func() {
	if err := t.connector.EventReport.ReportVMActivity(&types.VMActivity{
		VMID: token.Token,
		LastActiveAt: time.Now().Unix(),
	}); err != nil {
		logger.Warn("failed to report vm activity", "error", err)
	}
}()
```- [ ] **Step 2: Also report activity in the send callback**

Also add reporting logic in the send handler (task output is also considered active).

- [ ] **Step 3: Commit**```bash
git add internal/agent/handler/grpc/task.go
git commit -m "feat(idle): report VM activity on TaskStream messages"
```---

## Task 6: MonkeyCode receives VMActivity callback

**Files:**
- Modify: `biz/host/handler/v1/internal.go`

- [ ] **Step 1: InternalHostHandler adds hostUsecase field**Added to the `InternalHostHandler` structure:```go
type InternalHostHandler struct {
	// ... existing fields
	hostUsecase domain.HostUsecase
}
```Inject in `NewInternalHostHandler`:```go
hostUsecase: do.MustInvoke[domain.HostUsecase](i),
```- [ ] **Step 2: Add VMActivity handler (using web.BindHandler mode)**

Define the request structure and handler, consistent with the existing `ReportHostInfo` and other methods:```go
typeVMActivityReq struct {
	VMID string `json:"vm_id"`
	LastActiveAt int64 `json:"last_active_at"`
}

func (h *InternalHostHandler) VMActivity(c *web.Context, req VMActivityReq) error {
	vm, err := h.repo.GetVirtualMachine(c.Request().Context(), req.VMID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "vm activity: vm not found", "vmID", req.VMID, "error", err)
		return err
	}payload := &domain.VmIdleInfo{
		UID: vm.UserID,
		VmID: vm.ID,
		HostID: vm.HostID,
		EnvID: vm.EnvironmentID,
	}
	return h.hostUsecase.RefreshIdleTimers(c.Request().Context(), req.VMID, payload)
}
```- [ ] **Step 3: Register route (inside NewInternalHostHandler)**

Added in the routing registration area (line 55-64) of `NewInternalHostHandler`:```go
g.POST("/vm/activity", web.BindHandler(h.VMActivity))
```- [ ] **Step 4: Commit**```bash
git add biz/host/handler/v1/internal.go
git commit -m "feat(idle): add VMActivity callback endpoint"
```---

## Task 7: Call RefreshIdleTimers (MonkeyCode) in VM Handler

**Files:**
- Modify: `biz/host/handler/v1/host.go`

- [ ] **Step 1: Refresh on terminal connection**

In the `ConnectVMTerminal` handler, RefreshIdleTimers is called after the connection is successful.

- [ ] **Step 2: Refresh during other VM operations**

Add RefreshIdleTimers calls in the following handlers:
- `TerminalList` - View terminal list
- `ApplyPort` - Application port
- `GetPorts` - Get port list

- [ ] **Step 3: Sleep wake-up logic**Check the VM status in `ConnectVMTerminal` and `VMInfo`. If it is sleeping, mark it as online and refresh:```go
// Check the VM status, if it is sleeping, wake it up
if vm.Status == string(taskflow.VirtualMachineStatusSleeping) {
	_ = h.repo.UpdateVirtualMachine(ctx, vm.ID, func(vmuo *db.VirtualMachineUpdateOne) error {
		vmuo.SetStatus(string(taskflow.VirtualMachineStatusOnline))
		return nil
	})
}
h.hostUsecase.RefreshIdleTimers(ctx, vm.ID, payload)
```- [ ] **Step 4: Commit**```bash
git add biz/host/handler/v1/host.go
git commit -m "feat(idle): refresh idle timers on VM interactions"
```---

## Task 8: CreateVM/DeleteVM docking idle queue (MonkeyCode)

**Files:**
- Modify: `biz/host/usecase/host.go`

- [ ] **Step 1: Enter the idle queue in CreateVM**

In the `CreateVM()` method, after the VM is successfully created, the original vmexpireQueue enqueue logic is replaced:```go
//Replace the original TTL enqueuing logic
h.RefreshIdleTimers(ctx, tfvm.ID, &domain.VmIdleInfo{
	UID: user.ID,
	VmID: tfvm.ID,
	HostID: req.HostID,
	EnvID: tfvm.EnvironmentID,
})
```Also remove the `req.Life` related TTL logic and `TTLCountDown`/`TTLForever` judgment. When creating, pass `TTLForever` to taskflow.

- [ ] **Step 2: Clean up three queues in DeleteVM**In the `DeleteVM()` method, replace `vmexpireQueue.Remove` with:```go
_ = h.vmSleepQueue.Remove(ctx, VM_SLEEP_QUEUE_KEY, vm.ID)
_ = h.vmNotifyQueue.Remove(ctx, VM_NOTIFY_QUEUE_KEY, vm.ID)
_ = h.vmRecycleQueue.Remove(ctx, VM_RECYCLE_QUEUE_KEY, vm.ID)
```- [ ] **Step 3: Commit**```bash
git add biz/host/usecase/host.go
git commit -m "feat(idle): wire idle queues into CreateVM/DeleteVM"
```---

## Task 9: Remove the old TTL mechanism (MonkeyCode)

**Files:**
- Modify: `biz/host/usecase/host.go`
- Modify: `biz/host/handler/v1/host.go`
- Modify: `domain/host.go`

- [ ] **Step 1: Delete old method**

Removed from `biz/host/usecase/host.go`:
- `periodicEnqueueVm()` (lines 64-88)
- `vmexpireConsumer()` (lines 90-128)
- `FireExpiredVM()` (lines 544-591)
- `EnqueueAllCountDownVM()` (lines 593-620)

- [ ] **Step 2: Clean up the TTL logic in UpdateVM**

Remove vmexpireQueue related code from `UpdateVM()`.

- [ ] **Step 3: Remove HTTP endpoint**

Remove the `/internal/vm/fire` endpoint (line 45) and its handler `fireExpiredVM` from `biz/host/handler/v1/host.go`.

- [ ] **Step 4: Clean up domain interface**Removed from `domain/host.go`:
- `FireExpiredVM(ctx context.Context, fire bool) ([]FireExpiredVMItem, error)` interface method
- `EnqueueAllCountDownVM(ctx context.Context) ([]string, error)` interface method
- `FireExpiredVMItem` type definition

> Note: Interface removal is deferred to this Task to avoid compilation errors between Task 1 to Task 9.

- [ ] **Step 5: Commit**```bash
git add biz/host/usecase/host.go biz/host/handler/v1/host.go domain/host.go
git commit -m "refactor(idle): remove legacy TTL expiration mechanism"
```---

## Task 10: DI registration update (MonkeyCode)

**Files:**
- Modify: `pkg/register.go:101-106`

- [ ] **Step 1: Replace VMExpireQueue registration with three new queues**In `pkg/register.go`, replace the VMExpireQueue registration for lines 101-106 with:```go
// VM Idle Sleep Queue
do.Provide(i, func(i *do.Injector) (*delayqueue.VMSleepQueue, error) {
	r := do.MustInvoke[*redis.Client](i)
	l := do.MustInvoke[*slog.Logger](i)
	return delayqueue.NewVMSleepQueue(r, l), nil
})

// VM Idle Notify Queue
do.Provide(i, func(i *do.Injector) (*delayqueue.VMNotifyQueue, error) {
	r := do.MustInvoke[*redis.Client](i)
	l := do.MustInvoke[*slog.Logger](i)
	return delayqueue.NewVMNotifyQueue(r, l), nil
})

// VM Idle Recycle Queue
do.Provide(i, func(i *do.Injector) (*delayqueue.VMRecycleQueue, error) {
	r := do.MustInvoke[*redis.Client](i)
	l := do.MustInvoke[*slog.Logger](i)
	return delayqueue.NewVMRecycleQueue(r, l), nil
})
```- [ ] **Step 2: Commit**```bash
git add pkg/register.go
git commit -m "feat(idle): update DI registration for idle queues"
```