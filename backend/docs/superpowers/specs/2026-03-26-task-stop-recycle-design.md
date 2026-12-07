# Task stopping and VM recycling design

## Background

Currently `Stop` only stops task execution and marks `finished` without reclaiming VM resources. `Delete` requires the VM to be offline before it can be deleted and cannot be actively recycled. It is necessary to recycle the VM and clean the Redis data through the lifecycle mechanism when stopping/deleting the task.

## Design

### 1. Add VM status `recycled`

`backend/pkg/lifecycle/types.go`:```go
VMStateRecycled VMState = "recycled"
````VMTransitions()` adds a new conversion rule, all states (including the initial empty state) can be converted to `recycled`:```go
"":               {VMStatePending, VMStateCreating, VMStateRecycled},
VMStatePending:   {VMStateCreating, VMStateFailed, VMStateRecycled},
VMStateCreating:  {VMStateRunning, VMStateFailed, VMStateRecycled},
VMStateRunning:   {VMStateSucceeded, VMStateFailed, VMStateRecycled},
VMStateFailed:    {VMStateRunning, VMStateRecycled},
VMStateSucceeded: {VMStateRecycled},
```### 2. Add VMRecycleHook

`backend/pkg/lifecycle/vmrecyclehook.go`:

- Monitor `→ VMStateRecycled` conversion
- Synchronous execution, priority 100 (higher than notification hook)
- Responsibilities (performed in order):
  1. Query the complete information of the VM (HostID, EnvironmentID, etc.) from the DB for subsequent operations and downgrading into the queue.
  2. Call `taskflow.VirtualMachiner().Delete()` to delete the VM
  3. Clean up 4 delay queue entries (sleep/notify/recycle/expire)
  4. Clean up task-related Redis keys: `task:create_req:{taskID}`, `mcai:task:{taskID}:last_input`
  5. DB mark `is_recycled = true`
  6. Clean up the lifecycle Redis key `lifecycle:{vmID}` (execute last, make sure is_recycled is persisted)
- Failed downgrade: When step 2 fails, put the VM information (including HostID, EnvID) into `vmRecycleQueue` (runAt=now, payload is `*domain.VmIdleInfo`), and the existing `vmRecycleConsumer` will take over and try again (up to 5 times, with an interval of 5s). Steps 3-6 are clean-up operations. Failure will only be logged and not blocked.

Dependency injection:
-`taskflow.Clienter`
-`*redis.Client`
- `domain.HostRepo` (for querying VM information and marking `is_recycled`)
- `*delayqueue.VMRecycleQueue` (relegated to the team)
- 4 delay queue instances (cleaning entries)
-`*slog.Logger`

### 3. Stop transformation

`backend/biz/task/usecase/task.go` `Stop()`:```go
func (a *TaskUsecase) Stop(ctx context.Context, user *domain.User, id uuid.UUID) error {
    t, err := a.repo.Info(ctx, user, id)
    if err != nil {
        return err
    }
    tk := cvt.From(t, &domain.Task{})

// 1. Stop task execution + update status to finished (remain unchanged)
    if err := a.repo.Stop(ctx, user, id, func(t *db.Task) error {
        return a.taskflow.TaskManager().Stop(ctx, taskflow.TaskReq{
            VirtualMachine: &taskflow.VirtualMachine{
                ID: tk.VirtualMachine.ID,
                HostID: tk.VirtualMachine.Host.ID,
                EnvironmentID: tk.VirtualMachine.EnvironmentID,
            },
            Task: &taskflow.Task{ID: id},
        })
    }); err != nil {
        return err
    }

    // 2. Recycle VM through lifecycle
    if vm := tk.VirtualMachine; vm != nil {
        _ = a.vmLifecycle.Transition(ctx, vm.ID, lifecycle.VMStateRecycled, lifecycle.VMMetadata{
            VMID: vm.ID,
            TaskID: &id,
            UserID: user.ID,
        })
    }return nil
}
```If the VM recycling fails, Stop returns without blocking (error is ignored), and the hook is internally downgraded to the delay queue to try again.

### 4. Delete transformation

`backend/biz/task/usecase/task.go` `Delete()`:```go
func (a *TaskUsecase) Delete(ctx context.Context, user *domain.User, id uuid.UUID) error {
    t, err := a.repo.Info(ctx, user, id)
    if err != nil {
        if db.IsNotFound(err) {
            return errcode.ErrNotFound
        }
        return err
    }

    // Recycle the VM (if there is one and it is not recycled)
    if vms := t.Edges.Vms; len(vms) > 0 {
        vm := vms[0]
        if !vm.IsRecycled {
            _ = a.vmLifecycle.Transition(ctx, vm.ID, lifecycle.VMStateRecycled, lifecycle.VMMetadata{
                VMID: vm.ID,
                TaskID: &id,
                UserID: user.ID,
            })
        }
    }    return a.repo.Delete(ctx, user, id)
}
```Remove the restrictions of "Deletion is not allowed while running" and "Deletion is not allowed when VM is online".

### 5. Register Hook

VM lifecycle manager registration `VMRecycleHook` in `backend/pkg/register.go`:```go
lc.Register(
    lifecycle.NewVMNotifyHook(i),
    lifecycle.NewVMRecycleHook(i),
)
```## Involved files

| Documentation | Changes |
|------|------|
| `backend/pkg/lifecycle/types.go` | Add `VMStateRecycled`, update `VMTransitions()` |
| `backend/pkg/lifecycle/vmrecyclehook.go` | New file |
| `backend/biz/task/usecase/task.go` | Modification of `Stop()` and `Delete()` |
| `backend/pkg/register.go` | Register `VMRecycleHook` |