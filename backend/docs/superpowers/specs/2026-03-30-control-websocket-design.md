#Control WebSocket interface design

## Background

The life cycle of the current stream interface (`GET /api/v1/users/tasks/stream`) is bound to task execution: the connection is disconnected after the task ends. But `call` / `call-response` (synchronous requests such as file browsing, diff viewing, etc.) need to be still available after the task ends.

Requirement: Migrate `call` / `call-response` from the stream interface to an independent, long-term persistence WebSocket control interface.

## Design Decisions| Decision Point | Choice | Reason |
|--------|------|------|
| Migration motivation | Stream life cycle issues | File operation capabilities are still required after the task ends |
| Control the connection life cycle | User session level | Keep the page open, refresh and reconnect |
| call routing target | still routed to taskflow (via taskID) | backend processing logic unchanged |
| Relationship with stream | Completely independent | Two connections manage their own life cycles |
| Endpoint parameters | Connect with taskId | `GET /api/v1/users/tasks/control?taskId=<uuid>` |
| Architecture plan | Independent Handler (Plan A) | Completely decoupled, no shared state is introduced |## Architecture Overview```
Frontend
    ├─ stream WS ──→ StreamHandler (during task execution, disconnected after task-ended)
    └─ control WS ─→ ControlHandler (retained during the page and will not be disconnected after the task ends)
                          │
                          ├─ Read call message → HTTP taskflow → Write call-response
                          └─ ping heartbeat
```The two connections are completely independent:
- The stream still operates according to the original logic (TaskLive subscription, task-ended disconnection)
- control does not subscribe to TaskLive and does not perceive task rounds

## Detailed design### 1. Endpoint```
GET /api/v1/users/tasks/control?taskId=<uuid>
```- Authentication: Reuse existing JWT middleware
- Parameter: `taskId` required
- Route registration location: `Register()` method of `biz/task/handler/v1/task.go`, the same level as `/stream` and `/rounds`### 2. Request parametersAdd `TaskControlReq` and do not reuse `TaskStreamReq` (the latter has irrelevant `Mode` fields):```go
// domain/task.go
type TaskControlReq struct {
    ID uuid.UUID `json:"id" query:"taskId" validate:"required"`
}
```### 3. Message protocol

Reuse the existing `domain.TaskStream` structure without introducing new data types:```go
type TaskStream struct {
    Type consts.TaskStreamType `json:"type"`
    Data []byte `json:"data"`
    Kind string `json:"kind"`
    Timestamp int64 `json:"timestamp"`
}
```**Upstream (front-end → server):**| Type | Kind | Description |
|------|------|------|
| `call` | `repo_file_changes` | Query the changed file list |
| `call` | `repo_file_list` | List directory files |
| `call` | `repo_read_file` | Read file content |
| `call` | `repo_file_diff` | Get file diff |
| `call` | `restart` | Restart task (**No call-response returned**) |

**Downstream (server → frontend):**

| Type | Kind | Description |
|------|------|------|
| `call-response` | `repo_*` series | Synchronous request response (except `restart`) |
| `call-response` (error) | Same as above | Return error message when taskflow call fails |
| `ping` | — | Heartbeat |

**Note**: `restart` is a special fire-and-forget call that does not return `call-response`. This is behavior inherited from existing stream handlers.### 4. File organization```
biz/task/handler/v1/
├── task.go // Existing, remove call processing
├── task_control.go // Newly added, Control() handler
```The new file `task_control.go` is hung on the existing `TaskHandler` struct, reusing `h.taskflow`, `h.logger` and other dependencies.### 5. Control Handler implementation```go
func (h *TaskHandler) Control(c *web.Context, req domain.TaskControlReq) error {
    // 1. Get the current user
    // 2. Verify task ownership (call h.usecase.Info())
    // ↑ must be completed before ws.Accept(), failure will directly return HTTP error
    // 3. ws.Accept() upgrade connection
    // 4. Register to the ControlConn connection pool
    // 5. Use errgroup.WithContext to start the coroutine group:
    // a. ping() — heartbeat keep-alive
    // b. readMessages() — read call → HTTP call taskflow → write back call-response// Any coroutine returns error → errgroup cancel context → another coroutine exits
    // 6. Wait for errgroup.Wait() → Remove from the connection pool → Close the connection
}```**Key Point**: Task ownership verification must be performed before `ws.Accept()`. Upgrading first and then verifying will cause illegal connections to occupy resources. This is consistent with existing stream handlers.#### 5.1 readMessagesFrom stream handler's `handleSyncCall()` **migration** (move, not copy), the logic is adjusted as follows:```
Loop to read front-end messages →
  Resolves as TaskStream
  if Type != "call" → ignore
  if Kind == "restart" → Call taskflow.TaskManager().Restart(), no response
  else → call the corresponding taskflow HTTP interface according to Kind:
    "repo_file_diff" → h.taskflow.TaskManager().FileDiff()
    "repo_file_list" → h.taskflow.TaskManager().ListFiles()
    "repo_read_file" → h.taskflow.TaskManager().ReadFile()"repo_file_changes" → h.taskflow.TaskManager().FileChanges()
  → Success: Serialize the result and write it back to call-response
  → Failure: write back error call-response (see error handling below)
```#### 5.2 Error handlingIn existing stream handlers, taskflow calls are silently discarded on failure (log only). On long-lived control connections, this can cause the front end to wait indefinitely.Improvement: When taskflow call fails, an error `call-response` is returned:```go
if err != nil {
    logger.With("error", err, "kind", m.Kind).WarnContext(ctx, "sync call failed")
    errData, _ := json.Marshal(map[string]string{"error": err.Error()})
    wsConn.WriteJSON(domain.TaskStream{
        Type: consts.TaskStreamTypeCallResponse,
        Data: errData,
        Kind: m.Kind,
        Timestamp: time.Now().UnixMilli(),
    })
    return
}
```#### 5.3 pingReuse the existing `ping()` logic and send `TaskStreamTypePing` messages regularly to maintain the connection.

### 6. Connection management

Added `ControlConn` to `pkg/ws/ws.go`.

Since users may open the same task in multiple browser tabs, ControlConn needs to support multiple concurrent connections with the same taskID, using slices instead of single values:```go
typeControlConn struct {
    conns map[string][]*WebsocketManager // key: taskID
    mu sync.RWMutex
}func NewControlConn() *ControlConn { ... }
func (cc *ControlConn) Add(id string, conn *WebsocketManager) { ... } // append to slice
func (cc *ControlConn) Remove(id string, conn *WebsocketManager) { ... } // Remove a specific connection from the slice
func (cc *ControlConn) Get(id string) ([]*WebsocketManager, bool) { ... } // Return all connections
```The `ControlConn` instance is injected via DI into `TaskHandler`, alongside the existing `TaskConn`.### 7. Changes to Stream Handler**Removed** `TaskStreamTypeCall` branch in `handleClientMessage()`:```go
// Delete the following two lines:
case consts.TaskStreamTypeCall:
    h.handleSyncCall(ctx, wsConn, logger, task, m)
```The `handleSyncCall()` function is **deleted** from `task.go` and migrated to `task_control.go` (error response logic is added at the same time).The other logic of the stream handler (TaskLive subscription, mode=new/attach, user-input/user-stop, etc.) remains completely unchanged.## Change list| Documentation | Changes |
|------|------|
| `biz/task/handler/v1/task_control.go` | **New**: `Control()` handler, `readMessages()`, `handleSyncCall()` (including error response) |
| `biz/task/handler/v1/task.go` | `Register()` adds `/control` route; `handleClientMessage()` removes call branch; **delete** `handleSyncCall()` function |
| `pkg/ws/ws.go` | Added `ControlConn` type (supports multiple connections) |
| `pkg/register.go` | Added DI registration for `ControlConn` (`do.Provide`) |
| `domain/task.go` | Added `TaskControlReq` structure |
| `consts/task.go` | No changes (reuse `TaskStreamTypeCall`, `TaskStreamTypeCallResponse`) |## Connection life cycle comparison```
Timeline: ───────────────────────────────────────→The user opens the task page
          │
          ├─ control WS Create ─────────────────── Control WS Keep ──→ The user leaves the page and disconnects
          │
          ├─User initiated task
          │ ├─ stream WS established ── task executing ── task-ended ── stream WS disconnected
          │ │
          │ └─ (control WS is not affected, call is still available)
          │
          ├─ The user initiates the task again
          │ ├─ stream WS established ── task executing ── task-ended ── stream WS disconnected
          │ │
          │ └─ (control WS remains)
```## Future expansionWhen the `file-change` event is implemented on the Agent side, add the `subscribeLoop()` coroutine in the control handler:```
subscribeLoop:
  for {Subscribe taskflow TaskLive(taskID)for chunk := range chunks {
          if chunk.Event == "file-change" → write to control connection
          else → skip
      }
      // TaskLive disconnects without exiting, waits and then resubscribes
      select {
      case <-ctx.Done(): return
      case <-time.After (reconnection interval): continue
      }
  }
```This is outside the scope of this implementation.