# Task stopping and VM recycling implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** During the Stop/Delete task, recycle the VM and clean up the Redis data through the lifecycle mechanism. If it fails, it will be downgraded to the delay queue and try again.

**Architecture:** Added `VMStateRecycled` status and `VMRecycleHook`. Stop/Delete triggers the VM lifecycle transition to `recycled`, and the hook is responsible for deleting the VM, cleaning up the delay queue and Redis keys, and marking the DB. When deletion of VM fails, `vmRecycleQueue` is put in and the existing consumer retries.

**Tech Stack:** Go, Ent ORM, Redis, samber/do DI**Spec:** `backend/docs/superpowers/specs/2026-03-26-task-stop-recycle-design.md`

---

## File Map

| Documentation | Operations | Responsibilities |
|------|------|------|
| `backend/pkg/lifecycle/types.go` | Modify | Add `VMStateRecycled` constant, update `VMTransitions()` |
| `backend/pkg/lifecycle/vmrecyclehook.go` | New | VM recycling hook: delete VM, clean queue/Redis, mark DB, failed downgrade |
| `backend/pkg/register.go` | Modify | Register `VMRecycleHook` to VM lifecycle manager |
| `backend/biz/task/usecase/task.go` | Modification | `Stop()` adds VM recycling, `Delete()` removes restrictions and recycles VM |

---

### Task 1: Add VMStateRecycled state and transition rules

**Files:**
- Modify: `backend/pkg/lifecycle/types.go:40-46` (constants) and `backend/pkg/lifecycle/manager.go:180-188` (VMTransitions)

- [ ] **Step 1: Add `VMStateRecycled` constant in `types.go`**Add below `VMStateSucceeded`:```go
VMStateRecycled VMState = "recycled"```- [ ] **Step 2: Update `VMTransitions()` in `manager.go`**

Replace the entire function body with:```go
func VMTransitions() map[VMState][]VMState {
	return map[VMState][]VMState{
		"": {VMStatePending, VMStateCreating, VMStateRecycled},
		VMStatePending: {VMStateCreating, VMStateFailed, VMStateRecycled},
		VMStateCreating: {VMStateRunning, VMStateFailed, VMStateRecycled},
		VMStateRunning: {VMStateSucceeded, VMStateFailed, VMStateRecycled},
		VMStateFailed: {VMStateRunning, VMStateRecycled},
		VMStateSucceeded: {VMStateRecycled},
	}
}
```- [ ] **Step 3: Compilation Verification**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./...`
Expected: Compilation passed, no errors- [ ] **Step 4: Commit**```bash
git add backend/pkg/lifecycle/types.go backend/pkg/lifecycle/manager.go
git commit -m "feat: add VMStateRecycled and update VM transition rules"
```---

### Task 2: Implement VMRecycleHook

**Files:**
- Create: `backend/pkg/lifecycle/vmrecyclehook.go`

**Reference files:**
- `backend/pkg/lifecycle/vmnotifyhook.go` — hook structure template
- `backend/pkg/lifecycle/taskhook.go` — complex hook example
- `backend/biz/host/usecase/host.go:610-630` — Cleanup logic in DeleteVM
- `backend/domain/host.go:45-53` — HostRepo interface (GetVirtualMachine, UpdateVirtualMachine)
- `backend/pkg/delayqueue/vmidlequeue.go` — VMRecycleQueue type definition
- `backend/biz/host/usecase/host.go:81-84` — delay queue key constant

- [ ] **Step 1: Create `vmrecyclehook.go`**```go
package lifecycle

import (
	"context"
	"fmt"
	"log/slog"
	"time""github.com/redis/go-redis/v9"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/delayqueue"
	"github.com/chaitin/MonkeyCode/backend/pkg/entx"
	"github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
)

const (
	vmSleepQueueKey = "vm:idle:sleep"
	vmNotifyQueueKey = "vm:idle:notify"
	vmRecycleQueueKey = "vm:idle:recycle"
	vmExpireQueueKey = "vm:expire"
)

// VMRecycleHook VM recycling Hook, responsible for deleting VM, cleaning queue and Redis keys, and marking DB
typeVMRecycleHook struct {
	taskflow taskflow.Clienter
	redis *redis.Client
	hostRepo domain.HostRepo
	vmSleepQueue *delayqueue.VMSleepQueue
	vmNotifyQueue *delayqueue.VMNotifyQueue
	vmRecycleQueue *delayqueue.VMRecycleQueue
	vmExpireQueue *delayqueue.VMExpireQueue
	logger *slog.Logger
}// NewVMRecycleHook creates VM recycling Hook
func NewVMRecycleHook(i *do.Injector) *VMRecycleHook {
	return &VMRecycleHook{
		taskflow: do.MustInvoke[taskflow.Clienter](i),
		redis: do.MustInvoke[*redis.Client](i),
		hostRepo: do.MustInvoke[domain.HostRepo](i),
		vmSleepQueue: do.MustInvoke[*delayqueue.VMSleepQueue](i),
		vmNotifyQueue: do.MustInvoke[*delayqueue.VMNotifyQueue](i),
		vmRecycleQueue: do.MustInvoke[*delayqueue.VMRecycleQueue](i),
		vmExpireQueue: do.MustInvoke[*delayqueue.VMExpireQueue](i),
		logger: do.MustInvoke[*slog.Logger](i).With("hook", "vm-recycle-hook"),
	}
}

func (h *VMRecycleHook) Name() string { return "vm-recycle-hook" }
func (h *VMRecycleHook) Priority() int { return 100 }
func (h *VMRecycleHook) Async() bool { return false }func (h *VMRecycleHook) OnStateChange(ctx context.Context, vmID string, from, to VMState, metadata VMMetadata) error {
	if to != VMStateRecycled {
		return nil
	}

	logger := h.logger.With("vm_id", vmID, "task_id", metadata.TaskID)
	logger.InfoContext(ctx, "recycling VM")

	// 1. Query VM complete information
	ctx = entx.SkipSoftDelete(ctx)
	vm, err := h.hostRepo.GetVirtualMachine(ctx, vmID)
	if err != nil {
		logger.ErrorContext(ctx, "failed to get VM info", "error", err)
		return nil // skip if VM does not exist
	}

	if vm.IsRecycled {
		logger.InfoContext(ctx, "VM already recycled, skipping")
		return nil
	}// 2. Delete VM
	if err := h.taskflow.VirtualMachiner().Delete(ctx, &taskflow.DeleteVirtualMachineReq{
		UserID: metadata.UserID.String(),
		HostID: vm.HostID,
		ID: vm.EnvironmentID,
	}); err != nil {
		logger.ErrorContext(ctx, "failed to delete VM, falling back to recycle queue", "error", err)
		h.enqueueRetry(ctx, vm, metadata)
		return nil
	}

	// 3-6. Cleanup operation (only log if failed)
	h.cleanup(ctx, logger, vm, metadata)

	return nil
}// enqueueRetry puts the VM into vmRecycleQueue for retry
func (h *VMRecycleHook) enqueueRetry(ctx context.Context, vm *db.VirtualMachine, metadata VMMetadata) {
	taskID := ""
	if metadata.TaskID != nil {
		taskID = metadata.TaskID.String()
	}
	payload := &domain.VmIdleInfo{
		UID: metadata.UserID,
		VmID: vm.ID,
		HostID: vm.HostID,
		EnvID: vm.EnvironmentID,
		TaskID: taskID,
	}
	if _, err := h.vmRecycleQueue.Enqueue(ctx, vmRecycleQueueKey, payload, time.Now(), vm.ID); err != nil {
		h.logger.ErrorContext(ctx, "failed to enqueue VM for retry", "vm_id", vm.ID, "error", err)
	}
}// cleanup cleans delay queue, Redis key, mark DB
func (h *VMRecycleHook) cleanup(ctx context.Context, logger *slog.Logger, vm *db.VirtualMachine, metadata VMMetadata) {
	// 3. Clean up delay queue entries
	_ = h.vmSleepQueue.Remove(ctx, vmSleepQueueKey, vm.ID)
	_ = h.vmNotifyQueue.Remove(ctx, vmNotifyQueueKey, vm.ID)
	_ = h.vmRecycleQueue.Remove(ctx, vmRecycleQueueKey, vm.ID)
	_ = h.vmExpireQueue.Remove(ctx, vmExpireQueueKey, vm.ID)

	// 4. Clean up task-related Redis keys
	if metadata.TaskID != nil {
		taskIDStr := metadata.TaskID.String()
		if err := h.redis.Del(ctx,
			fmt.Sprintf("task:create_req:%s", taskIDStr),
			fmt.Sprintf("mcai:task:%s:last_input", taskIDStr),
		).Err(); err != nil {
			logger.WarnContext(ctx, "failed to clean task redis keys", "error", err)
		}
	}// 5. DB flag is_recycled = true
	if err := h.hostRepo.UpdateVirtualMachine(ctx, vm.ID, func(vmuo *db.VirtualMachineUpdateOne) error {
		vmuo.SetIsRecycled(true)
		return nil
	}); err != nil {
		logger.WarnContext(ctx, "failed to mark VM as recycled", "error", err)
	}

	// 6. Clean up lifecycle Redis keys (executed last)
	lifecycleKey := fmt.Sprintf("lifecycle:%s", vm.ID)
	if err := h.redis.Del(ctx, lifecycleKey).Err(); err != nil {
		logger.WarnContext(ctx, "failed to clean lifecycle key", "error", err)
	}

	logger.InfoContext(ctx, "VM recycled successfully")
}
```- [ ] **Step 2: Compilation Verification**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./...`
Expected: Compile passed

- [ ] **Step 3: Commit**```bash
git add backend/pkg/lifecycle/vmrecyclehook.go
git commit -m "feat: add VMRecycleHook for VM cleanup on recycled state"
```---

### Task 3: Register VMRecycleHook**Files:**
- Modify: `backend/pkg/register.go:200-214`

- [ ] **Step 1: Register VMRecycleHook in VM lifecycle manager**

Register the hook of VM lifecycle in `register.go`:```go
		lc.Register(
			lifecycle.NewVMNotifyHook(i),
		)
```Replace with:```go
		lc.Register(
			lifecycle.NewVMNotifyHook(i),
			lifecycle.NewVMRecycleHook(i),
		)
```- [ ] **Step 2: Compilation Verification**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./...`
Expected: Compile passed

- [ ] **Step 3: Commit**```bash
git add backend/pkg/register.go
git commit -m "feat: register VMRecycleHook in VM lifecycle manager"
```---

### Task 4: Transform Stop and Delete

**Files:**
- Modify: `backend/biz/task/usecase/task.go:175-193` (Stop) and `backend/biz/task/usecase/task.go:504-532` (Delete)

**Reference files:**
- `backend/pkg/lifecycle/types.go` — VMStateRecycled, VMMetadata- [ ] **Step 1: Transform `Stop()` — Add VM recycling**

Convert `task.go` to `Stop` method:```go
func (a *TaskUsecase) Stop(ctx context.Context, user *domain.User, id uuid.UUID) error {
	t, err := a.repo.Info(ctx, user, id)
	if err != nil {
		return err
	}
	tk := cvt.From(t, &domain.Task{})
	return a.repo.Stop(ctx, user, id, func(t *db.Task) error {
		return a.taskflow.TaskManager().Stop(ctx, taskflow.TaskReq{
			VirtualMachine: &taskflow.VirtualMachine{
				ID: tk.VirtualMachine.ID,
				HostID: tk.VirtualMachine.Host.ID,
				EnvironmentID: tk.VirtualMachine.EnvironmentID,
			},
			Task: &taskflow.Task{
				ID: id,
			},
		})
	})
}
```Replace with:```go
func (a *TaskUsecase) Stop(ctx context.Context, user *domain.User, id uuid.UUID) error {
	t, err := a.repo.Info(ctx, user, id)
	if err != nil {
		return err
	}
	tk := cvt.From(t, &domain.Task{})if err := a.repo.Stop(ctx, user, id, func(t *db.Task) error {
		return a.taskflow.TaskManager().Stop(ctx, taskflow.TaskReq{
			VirtualMachine: &taskflow.VirtualMachine{
				ID: tk.VirtualMachine.ID,
				HostID: tk.VirtualMachine.Host.ID,
				EnvironmentID: tk.VirtualMachine.EnvironmentID,
			},
			Task: &taskflow.Task{
				ID: id,
			},
		})
	}); err != nil {
		return err
	}

	//Recycle VM through lifecycle
	if vm := tk.VirtualMachine; vm != nil {
		if err := a.vmLifecycle.Transition(ctx, vm.ID, lifecycle.VMStateRecycled, lifecycle.VMMetadata{
			VMID: vm.ID,
			TaskID: &id,
			UserID: user.ID,
		}); err != nil {
			a.logger.WarnContext(ctx, "vm recycle transition failed", "error", err, "vm_id", vm.ID)
		}
	}return nil
}
```Note: You need to confirm in the import at the top of the file that the `lifecycle` package has been imported (`"github.com/chaitin/MonkeyCode/backend/pkg/lifecycle"`), and the current file has been imported.

- [ ] **Step 2: Transform `Delete()` — remove restrictions and recycle VM**

Convert `task.go` to `Delete` method:```go
func (a *TaskUsecase) Delete(ctx context.Context, user *domain.User, id uuid.UUID) error {
	t, err := a.repo.Info(ctx, user, id)
	if err != nil {
		if db.IsNotFound(err) {
			return errcode.ErrNotFound
		}
		return err
	}

	// Deletion is not allowed during operation
	if t.Status == consts.TaskStatusPending || t.Status == consts.TaskStatusProcessing {
		return errcode.ErrTaskCannotDelete
	}// VM is not allowed to be deleted online
	if vms := t.Edges.Vms; len(vms) > 0 {
		resp, err := a.taskflow.VirtualMachiner().IsOnline(ctx, &taskflow.IsOnlineReq[string]{
			IDs: []string{vms[0].ID},
		})
		if err != nil {
			return err
		}
		if resp.OnlineMap[vms[0].ID] {
			return errcode.ErrTaskCannotDelete
		}
	}

	return a.repo.Delete(ctx, user, id)
}
```Replace with:```go
func (a *TaskUsecase) Delete(ctx context.Context, user *domain.User, id uuid.UUID) error {
	t, err := a.repo.Info(ctx, user, id)
	if err != nil {
		if db.IsNotFound(err) {
			return errcode.ErrNotFound
		}
		return err
	}// Recycle the VM (if there is one and it is not recycled)
	if vms := t.Edges.Vms; len(vms) > 0 {
		vm := vms[0]
		if !vm.IsRecycled {
			if err := a.vmLifecycle.Transition(ctx, vm.ID, lifecycle.VMStateRecycled, lifecycle.VMMetadata{
				VMID: vm.ID,
				TaskID: &id,
				UserID: user.ID,
			}); err != nil {
				a.logger.WarnContext(ctx, "vm recycle transition failed on delete", "error", err, "vm_id", vm.ID)
			}
		}
	}

	return a.repo.Delete(ctx, user, id)
}
```- [ ] **Step 3: Compilation Verification**

Run: `cd /Users/yoko/chaitin/ai/MonkeyCode/backend && go build ./...`
Expected: Compile passed

- [ ] **Step 4: Commit**```bash
git add backend/biz/task/usecase/task.go
git commit -m "feat: recycle VM on task stop and delete via lifecycle"
```