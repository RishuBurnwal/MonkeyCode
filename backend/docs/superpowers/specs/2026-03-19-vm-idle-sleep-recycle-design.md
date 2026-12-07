# Development environment idle sleep and recycling design

## Overview

**Task-created VM**: Use automatic hibernation and recycling policy based on idle detection:
- 10 minutes of inactivity → hibernate development environment
- 7 days of inactivity → Recycle development environment (completely delete)
- 1 hour before recycling → Notify the user (presented in the task dimension)

**Manually created VM**: Keep the original TTL CountDown expiration logic (created via `/api/v1/hosts/{hostID}/vms`).

Distinguishing method: Determine whether the VM is created for a task through the `TaskVirtualMachine` association table.

## Idle definition

**Idle = TaskStream has no data interaction** (no user input, no task result output).

Only monitors TaskStream and does not include other streams such as TerminalStream and FileManagerStream.## Overall architecture```
┌─────────┐ TaskStream Message ┌──────────┐ EventReport ┌──────────────┐
│ Agent │ ◄──────────────────► │ TaskFlow │ ───────────────► │ MonkeyCode │
└─────────┘ └──────────┘ └──────┬────────┘
                                                                      │
                                  ┌───────────────────────────────────┘
                                  │
                                  ▼
                            ┌──────────┐
                            │ Redis │
                            │ │
                            │ DelayQueue x3: │
                            │ ├─ vm:idle:sleep (now + 10min) │
                            │ ├─ vm:idle:notify (now + 6d23h) │
                            │ └─ vm:idle:recycle (now + 7d) │└───────────┘
```## life cycle```
VM creation ──► Enqueue sleep(+10min) / notify(+6d23h) / recycle(+7d)
              │▼
         ┌─ Active events ──► Refresh the scores of the three queues
         │
         ├─ 10min no activity ──► sleep trigger ──► mark sleep state
         │ │
         │ User is active again ◄───┘ ──► Wake up + refresh three queues
         │
         ├─ 6d23h No activity ──► notify trigger ──► Send recycling warning notification (task dimension)
         │
         └─ 7d no activity ──► recycle trigger ──► delete environment and all resources
```## Detailed design### 1. Taskflow side changes

#### 1.1 TaskStream activity monitoring

In `internal/agent/handler/grpc/task.go`, every time TaskStream sends and receives a message, it directly calls EventReport to report:```go
connector.EventReport.ReportVMActivity(vmID, time.Now())
```Each message is reported independently, and taskflow and MonkeyCode communicate within the intranet, eliminating the need for batch aggregation.

#### 1.2 New data structure```go
// types/agent.go
typeVMActivity struct {
    VMID string `json:"vm_id"`
    LastActiveAt time.Time `json:"last_active_at"`
}
```#### 1.3 New methods in EventReport```go
// internal/connector/eventreport.go
func (e *EventReport) ReportVMActivity(activity *VMActivity) error
```#### 1.4 Remove taskflow side TTL logicThe TTL field in the existing `CreateVirtualMachineReq` is passed to the agent for managing the VM lifecycle. After removal:
- Taskflow no longer passes the TTL parameter when creating a VM, and the life cycle is uniformly managed by MonkeyCode side idle detection.
- taskflow `types.TTL` / `types.TTLKind` types are reserved but no longer used and can be cleaned up later.
- The `AgentTTL` field in the proto on the agent side remains compatible, and `TTLForever` is passed when creating

### 2. MonkeyCode side changes#### 2.1 VmIdleInfo data structure```go
// domain/host.go
type VmIdleInfo struct {
    UID uuid.UUID `json:"uid"`
    VmID string `json:"vm_id"`
    HostID string `json:"host_id"`
    EnvID string `json:"env_id"`
    TaskID string `json:"task_id"` // Associated task ID, used for notification
    Name string `json:"name"` //Task name, used for notification content
}
```**Key changes**: Since manually created VMs retain the original TTL logic and task-created VMs use the idle detection policy, they need to:
1. Add judgment in `RefreshIdleTimers`: only VMs associated with tasks through the `TaskVirtualMachine` association table will be added to the idle queue.
2. Judgment method: Query the `TaskVirtualMachine` table. If there is a record, it is the VM created by the task.#### 2.2 Add three new DelayQueue```go
typeHostUsecase struct {// ... existing fields (remove vmexpireQueue) vmSleepQueue *delayqueue.RedisDelayQueue[*domain.VmIdleInfo]
    vmNotifyQueue *delayqueue.RedisDelayQueue[*domain.VmIdleInfo]
    vmRecycleQueue *delayqueue.RedisDelayQueue[*domain.VmIdleInfo]
}
```Note the jobTTL configuration:
- `vmSleepQueue`: The default jobTTL (7 days) is enough
- `vmNotifyQueue`: `WithJobTTL(8 * 24 * time.Hour)`, ensuring the payload survives more than 6d23h delay
- `vmRecycleQueue`: `WithJobTTL(8 * 24 * time.Hour)`, ensure the payload survives more than 7d delay#### 2.3 Refresh timer (including debounce)In a high-frequency TaskStream message scenario, each message triggering `RefreshIdleTimers` will generate 6 Redis operations. With Redis key debouncing, the same VM is only refreshed once in 30 seconds:```go
func (h *HostUsecase) RefreshIdleTimers(ctx context.Context, vmID string, payload *domain.VmIdleInfo) {
    //Debounce: the same VM is refreshed only once within 30 seconds
    debounceKey := fmt.Sprintf("vm:idle:debounce:%s", vmID)
    if ok, _ := h.redis.SetNX(ctx, debounceKey, "1", 30*time.Second).Result(); !ok {
        return // Has been refreshed within 30 seconds
    } now := time.Now()
    h.vmSleepQueue.Enqueue(ctx, SLEEP_KEY, payload, now.Add(10*time.Minute), vmID)
    h.vmNotifyQueue.Enqueue(ctx, NOTIFY_KEY, payload, now.Add(7*24*time.Hour - 1*time.Hour), vmID)h.vmRecycleQueue.Enqueue(ctx, RECYCLE_KEY, payload, now.Add(7*24*time.Hour), vmID)
}
```Both sources of active events call `RefreshIdleTimers`:
1. taskflow EventReport reports VMActivity events
2. MonkeyCode receives user VM related requests (terminal connection, file operations, etc.)#### 2.3 Three consumers| Queue | Trigger timing | Behavior |
|------|---------|------|
| `vmSleepQueue` | 10 minutes of inactivity | Mark VM status as `sleeping` (subsequent docking agent sleeps gRPC interface) |
| `vmNotifyQueue` | No activity for 6 days and 23 hours | Send recycling warning notification (presented in the task dimension) |
| `vmRecycleQueue` | No activity for 7 days | Delete all resources such as VM and task status |

#### 2.6 VM State ExtensionThe new status `sleeping` needs to be defined simultaneously on both sides:```go
// MonkeyCode: pkg/taskflow/types.go (MonkeyCode’s taskflow client package)
const (
    VirtualMachineStatusSleeping VirtualMachineStatus = "sleeping"
)//taskflow: types/orchestrator.go
const (
    VirtualMachineStatusSleeping VirtualMachineStatus = "sleeping"
)
```#### 2.7 Wake-up process after sleep (Phase 2, currently only marking status)> Note: The sleep/wakeup gRPC interface on the agent side has not yet been implemented. At this stage, only status marking is done.
> Subsequent Phase 2 needs to define the proto interface (such as `SleepEnvironment` / `WakeEnvironment`)
> And implement routing to the agent of the corresponding VM on the taskflow side.```
User initiates VM request (such as connecting terminal)
  │
  ▼
MonkeyCode checks VM status
  │
  ├─ state = sleeping│ ├─ [Phase 2] Call agent wake-up interface
  │ ├─ [Current] Mark status is online
  │ └─ RefreshIdleTimers()
  │
  └─ status = online
       └─ RefreshIdleTimers()
```### 3. Remove the old TTL mechanism| Documentation | Changes |
|------|------|
| `HostUsecase.periodicEnqueueVm()` | Delete || `HostUsecase.vmexpireConsumer()` | Removed and replaced by three new consumers |
| `HostUsecase.CreateVM()` | Remove TTL logic and vmexpireQueue, replace with RefreshIdleTimers |
| `HostUsecase.UpdateVM()` | Remove vmexpireQueue update logic |
| `HostUsecase.DeleteVM()` | Remove vmexpireQueue cleanup and clean three new queues instead |
| `HostUsecase.FireExpiredVM()` | Delete |
| `HostUsecase.EnqueueAllCountDownVM()` | Delete |
| `vmexpireQueue` field | Delete |
| `CreateVirtualMachineReq.TTL` | Remove |### 4. Notification mechanism

- Notifications are presented in the task dimension, and users do not need to care about the development environment
- Example of notification content: "Your task XXX will be cleared in 1 hour due to inactivity for a long time"
- Sent via existing Notify module

### 5. Boundary cases| Scene | Processing |
|------|---------|
| The user becomes active after the notification is sent | The three queue scores are refreshed and recycle is not triggered |
| The user is not active after the notification is sent | recycle is triggered after 1 hour and is recycled normally |
| The VM has been hibernated and the user accesses it again | Wake up the VM + refresh the three queues |
| The VM has been hibernated and has no activity for 7 days | recycle is triggered and is recycled directly (no need to wake up first) |
| VM is manually deleted | Three queues are cleaned up in DeleteVM |
| taskflow restart | MonkeyCode side queue is persisted in Redis and is not affected |
| MonkeyCode restart | The consumer restarts and continues to consume the queue in Redis || MonkeyCode multi-instance deployment | DelayQueue's claimScript is a Redis Lua atomic operation. The same job will not be claimed repeatedly by multiple instances, and multiple instances are safe |
| Active events within the debounce window | Subsequent active events within the 30 second debounce window will not refresh the queue, maximum error is 30 seconds, ignored for 10 minute/7 day threshold |## Involved projects

- **MonkeyCode** (`/Users/yoko/chaitin/ai/MonkeyCode/backend`): server, DelayQueue consumption, status management, notification
- **taskflow** (`/Users/yoko/chaitin/ai/taskflow`): TaskStream activity monitoring, EventReport reporting