# Task Stream real-time stream transformation design

## Background

The current stream interfaces (`mode=new` and `mode=attach`) both read task log data from loki. The data in loki is aggregated by aggregator (merging consecutive chunks of the same type), which results in delay and loss of original granularity.

Requirements:
- `mode=new`: Live data streaming using taskflow (raw unaggregated TaskChunk), no longer reading from loki
- `mode=attach`: read history from loki + real-time stream splicing (when the task is running)## Architecture Overview```
Agent (gRPC)
    ↓
taskflow taskRecv
    ├─ TaskLiveStream.Broadcast(chunk) ← New: original chunk real-time broadcast
    ├─ aggregator.OnTaskRunning() ← unchanged: write loki after aggregation
    └─ EventReport (task-ended, etc.) ← unchangedMonkeyCode backend (stream handler)
    ├─ mode=new: Subscribe to TaskLiveStream real-time stream
    └─ mode=attach: loki history → flush aggregator → subscribe to TaskLiveStream
```## Detailed design

### 1. taskflow side

#### 1.1 Create new TaskLiveStream

Add an independent Stream in `connector.go`, specifically for real-time TaskChunk broadcast:```go
// connector.go
type Connector struct {
    // ...existing fields
    TaskLiveStream *stream.Stream[struct{}, *types.TaskChunk] // New
    taskAggregators sync.Map // map[string]*RoundAggregator
}//Initialized in NewConnector:
TaskLiveStream: stream.NewStream[struct{}, *types.TaskChunk]("task-live"),
//Set a large enough subscription buffer to avoid losing messages during high-frequency chunks
c.TaskLiveStream.SetSubBuffer(256)
```The key of `TaskLiveStream` is `taskID` (i.e. `token.SessionID`), which is consistent with the registration/logout life cycle of `TaskStream`.

#### 1.2 Broadcast original chunk in taskRecvIn `taskRecv` of `task.go`, when the following event is received, the original chunk is first broadcast and then the original logic is executed:```go
case *agent.TaskRequest_TaskStarted:
    chunk := &types.TaskChunk{
        Event: "task-started",
        Kind: "acp_event",
        Timestamp: time.Now().UnixNano(),
    }
    a.connector.TaskLiveStream.Broadcast(token.SessionID, chunk)
    aggregator.OnTaskStarted(c.GetCtx())case *agent.TaskRequest_TaskRunning:
    chunk := &types.TaskChunk{
        Data: msg.TaskRunning.GetPayload(),
        Event: "task-running",
        Kind: msg.TaskRunning.Kind,
        Timestamp: time.Now().UnixNano(),
    }
    a.connector.TaskLiveStream.Broadcast(token.SessionID, chunk)
    aggregator.OnTaskRunning(c.GetCtx(), msg.TaskRunning.GetPayload(), msg.TaskRunning.Kind)

case *agent.TaskRequest_TaskEnded:
    chunk := &types.TaskChunk{
        Data: []byte(msg.TaskEnded.Payload),
        Event: "task-ended",
        Kind: msg.TaskEnded.GetKind(),
        Timestamp: time.Now().UnixNano(),
    }
    a.connector.TaskLiveStream.Broadcast(token.SessionID, chunk)
    // ...the original loki writing and EventReport logic remain unchangedcase *agent.TaskRequest_TaskError:
    chunk := &types.TaskChunk{
        Data: []byte(msg.TaskError.Payload),
        Event: "task-error",
        Kind: msg.TaskError.Kind,
        Timestamp: time.Now().UnixNano(),
    }
    a.connector.TaskLiveStream.Broadcast(token.SessionID, chunk)
    // ...the original logic remains unchanged
```#### 1.3 New WebSocket interface `/internal/ws/task-live`

Add a new handler in `server.go` for MonkeyCode to subscribe to the real-time stream:Request parameters:
- `id`: taskID (required)
- `flush`: Whether to trigger aggregator flush before subscribing (optional, default false)Process:
1. If `flush=true`, trigger the aggregator flush of the corresponding task
2. Call `TaskLiveStream.Subscribe(taskID)` to obtain Sub channel
3. Read `*TaskChunk` from channel, serialize it to JSON and write it to WebSocket
4. When the connection is closed `UnSubscribe````go
func (s *ServerHandler) TaskLive(c *web.Context, req TaskLiveReq) error {
    conn, err := websocket.Accept(c.Response(), c.Request(), &websocket.AcceptOptions{})
    if err != nil {
        return err
    }
    defer conn.CloseNow()
    ctx := c.Request().Context()

    if req.Flush {
        s.connector.FlushTaskAggregator(ctx, req.ID)
    }

sub, err := s.connector.TaskLiveStream.Subscribe(req.ID)
    if err != nil {
        return err
    }
    defer s.connector.TaskLiveStream.UnSubscribe(req.ID, sub.ID)for {
        select {
        case <-ctx.Done():
            return nil
        case chunk, ok := <-sub.Ch:
            if !ok {
                return nil
            }
            b, _ := json.Marshal(chunk)
            if err := conn.Write(ctx, websocket.MessageText, b); err != nil {
                return err
            }
        }
    }
}
```#### 1.4 Aggregator flush mechanism

It is necessary to enable the external triggering of the aggregator flush of the specified task. Solution:

Maintain a mapping of `taskID → *RoundAggregator` in the connector:```go
// connector.go
type Connector struct {
    // ...existing fields
    taskAggregators sync.Map // map[string]*RoundAggregator
}func (c *Connector) RegisterTaskAggregator(taskID string, agg *RoundAggregator) {
    c.taskAggregators.Store(taskID, agg)
}func (c *Connector) UnregisterTaskAggregator(taskID string) {
    c.taskAggregators.Delete(taskID)
}

func (c *Connector) FlushTaskAggregator(ctx context.Context, taskID string) {
    if v, ok := c.taskAggregators.Load(taskID); ok {
        v.(*RoundAggregator).Flush(ctx)
    }
}
```Register/unregister aggregator in `taskRecv` of `task.go`:```go
aggregator := NewRoundAggregator(token.TaskID.String(), a.logger, a.loki)
a.connector.RegisterTaskAggregator(token.TaskID.String(), aggregator)
defer a.connector.UnregisterTaskAggregator(token.TaskID.String())
```RoundAggregator needs to export a `Flush()` method (currently `flush()` is lowercase):```go
func (ra *RoundAggregator) Flush(ctx context.Context) {
    if ra.buffer.Len() > 0 {
        ra.flush(ctx)
    }
}
```### 2. MonkeyCode side

#### 2.1 taskflow client adds TaskLive methodAdd new interfaces and implementations in `pkg/taskflow/`:```go
// client.go - Clienter interface added
type Client interface {
    // ... existing methods
    TaskLive(ctx context.Context, taskID string, flush bool, fn func(*TaskChunk) error) error
}
```Implementation: Connect to `/internal/ws/task-live` of taskflow, continuously read TaskChunk and call back.#### 2.2 stream handler transformation**mode=new transformation:**In `readClientMessages`, after receiving the first `user-input`, start `taskflow.TaskLive(taskID, false, ...)` to subscribe to the real-time stream, replacing the original `tailLogs`:```go
if !realtimeStarted && m.Type == consts.TaskStreamTypeUserInput {
    realtimeStarted = true
    go h.subscribeRealtimeStream(ctx, cancel, wsConn, logger, task.ID.String())
}
````subscribeRealtimeStream` calls `taskflow.TaskLive(ctx, taskID, false, fn)`, and in the callback, TaskChunk is converted to TaskStream and written to WebSocket.**mode=attach transformation:**```go
// 1. Subscribe to the real-time stream first (flush=true, trigger aggregator flush)
// After subscribing, real-time data begins to be buffered in the channel
// 2. Read history (aggregated data) from loki
// 3. If there is no task-ended in loki, start consuming the real-time streaming channel
```Key: Subscribe first and then read loki to ensure that the data after flushing is written to loki and the new data after subscription will not be lost.```go
func (h *TaskHandler) attachStream(ctx, cancel, wsConn, logger, task) {
    taskCreatedAt := time.Unix(task.CreatedAt, 0)
    tailStart := h.findTailStart(ctx, task.ID.String(), taskCreatedAt)
    hasMore := tailStart.After(taskCreatedAt)
    h.writeCursor(wsConn, tailStart, hasMore)// Step 1: Subscribe to the real-time stream first (flush=true)
    liveCh, cleanup, err := h.taskflow.TaskLiveSubscribe(ctx, task.ID.String(), true)
    if err != nil {// Downgrade: still use loki tail h.tailLogs(ctx, cancel, wsConn, logger, task.ID.String(), tailStart)
        return
    }
    defer cleanup()// Step 2: Read history from loki
    ended := h.replayLokiHistory(ctx, wsConn, logger, task.ID.String(), tailStart)
    if ended {
        return
    }// Step 3: Consume the real-time stream
    h.consumeLiveStream(ctx, cancel, wsConn, logger, liveCh)
}
```#### 2.3 Data format conversionConvert real-time streaming TaskChunk to front-end TaskStream:```go
domain.TaskStream{
    Type: consts.TaskStreamType(chunk.Event), // "task-running", "task-started" etc.
    Data: chunk.Data,
    Kind: chunk.Kind,
    Timestamp: chunk.Timestamp / 1e6, // nanosecond → millisecond
}
```Note: The event of the real-time stream is `"task-running"`, and the event after loki aggregation is `"message"`. The front end needs to be able to handle both event types, or unify when converting.## Data flow comparison### mode=new (after transformation)```
User input → MonkeyCode → taskflow (create task)
                ↓
MonkeyCode subscription /internal/ws/task-live?id=xxx&flush=false
                ↓
Agent execution → gRPC → taskflow taskRecv├─ Broadcast original chunk → WebSocket → MonkeyCode → Front-end
                └─ aggregator → loki (backend storage, does not affect real-time push)
```### mode=attach (after transformation)```
MonkeyCode subscription /internal/ws/task-live?id=xxx&flush=true
    ↓ (Trigger aggregator flush, real-time data starts buffering)
MonkeyCode reads history from loki (including the data just flushed)
    ↓ (if not task-ended)
MonkeyCode starts consuming real-time stream buffering
    ↓
Agent continues execution → real-time chunk → MonkeyCode → front end
```## Change list### taskflow project| Documentation | Changes |
|------|------|
| `types/task.go` | No modification required, reuse `TaskChunk` |
| `internal/connector/connector.go` | Added `TaskLiveStream` field, aggregator registration/flush method |
| `internal/agent/handler/grpc/task.go` | Add Broadcast to each event in taskRecv; register/unregister aggregator |
| `internal/agent/handler/grpc/aggregator.go` | Export `Flush()` method || `internal/server/handler/v1/server.go` | Added `/internal/ws/task-live` handler |### MonkeyCode Project

| Documentation | Changes |
|------|------|
| `pkg/taskflow/client.go` | Client interface adds `TaskLive` method |
| `pkg/taskflow/task.go` (or new file) | Implement TaskLive WebSocket client |
| `biz/task/handler/v1/task.go` | stream handler transformation: new mode uses real-time streaming, attach mode splicing |

## Downgrade strategy

If taskflow's `/internal/ws/task-live` connection fails (taskflow version is not supported, network problems, etc.), downgrade back to the original loki tail mode to ensure backward compatibility.

## Notes1. The SubBuffer of `TaskLiveStream` needs to be set large enough (256+ is recommended) to avoid Broadcast message loss during high-frequency chunks.
2. The order of attach mode must be: subscribe first → flush → read loki → consume real-time stream, otherwise the data between flush and read loki may be lost.
3. The event type of the real-time stream is `"task-running"`. After loki aggregation, it is `"message"`. The front end must be compatible or the back end must be converted uniformly.