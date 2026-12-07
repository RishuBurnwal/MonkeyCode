# Control WebSocket interface implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate call/call-response from task-bound stream WS to independent, long-lived control WS so that file operations are still available after the task ends.

**Architecture:** Added `GET /api/v1/users/tasks/control?taskId=<uuid>` endpoint, independent of stream WS. The Control handler is hung on the existing `TaskHandler` and uses errgroup to manage the two coroutines of ping + readMessages. `ControlConn` connection pool supports multi-tab concurrency for the same taskID.

**Tech Stack:** Go 1.25, coder/websocket, golang.org/x/sync/errgroup, GoYoko/web, samber/do (DI)**Spec:** `docs/superpowers/specs/2026-03-30-control-websocket-design.md`

---

### Task 1: Add ControlConn connection pool

**Files:**
- Modify: `pkg/ws/ws.go` (add under TaskConn at the end of the file)

- [ ] **Step 1: Add ControlConn type at the end of `pkg/ws/ws.go`**

At the end of the file add:```go
// ControlConn controls the WebSocket connection pool and supports multiple concurrent connections with the same taskID
typeControlConn struct {
	conns map[string][]*WebsocketManager
	mu sync.RWMutex
}

// NewControlConn creates a control connection pool
func NewControlConn() *ControlConn {
	return &ControlConn{
		conns: make(map[string][]*WebsocketManager),
	}
}//Add add connection
func (cc *ControlConn) Add(id string, conn *WebsocketManager) {
	cc.mu.Lock()
	defer cc.mu.Unlock()
	cc.conns[id] = append(cc.conns[id], conn)
}//Remove removes a specific connection
func (cc *ControlConn) Remove(id string, conn *WebsocketManager) {
	cc.mu.Lock()
	defer cc.mu.Unlock()
	conns := cc.conns[id]
	for i, c := range conns {
		if c == conn {
			cc.conns[id] = append(conns[:i], conns[i+1:]...)
			break
		}
	}
	if len(cc.conns[id]) == 0 {
		delete(cc.conns, id)
	}
}

// Get gets all connections with the specified taskID
func (cc *ControlConn) Get(id string) ([]*WebsocketManager, bool) {
	cc.mu.RLock()
	defer cc.mu.RUnlock()
	conns, ok := cc.conns[id]
	return conns, ok
}```- [ ] **Step 2: Verify that the compilation passed**

Run: `go build ./pkg/ws/...`
Expected: Compilation successful, no errors- [ ] **Step 3: Commit**```bash
git add pkg/ws/ws.go
git commit -m "feat(ws): add ControlConn connection pool for multi-tab support"```---

### Task 2: DI register ControlConn

**Files:**
- Modify: `pkg/register.go` (added below TaskConn registration)

- [ ] **Step 1: Add ControlConn registration after TaskConn registration of `pkg/register.go`**

Search for the `do.Provide` block where `ws.NewTaskConn()` is located and add after it:```go
	// WebSocket ControlConn
	do.Provide(i, func(i *do.Injector) (*ws.ControlConn, error) {
		return ws.NewControlConn(), nil
	})
```- [ ] **Step 2: Verify that the compilation passed**

Run: `go build ./pkg/...`
Expected: Compilation successful

- [ ] **Step 3: Commit**```bash
git add pkg/register.go
git commit -m "feat(register): add ControlConn DI registration"
```---

### Task 3: Added TaskControlReq

**Files:**
- Modify: `domain/task.go` (added after TaskStreamReq)

- [ ] **Step 1: Add `TaskControlReq`** after the `TaskStreamReq` definition of `domain/task.go`Search for the closing curly brace of the `TaskStreamReq` struct and add after it:```go

// TaskControlReq controls WebSocket requests
type TaskControlReq struct {
	ID uuid.UUID `json:"id" query:"taskId" validate:"required"`
}
```- [ ] **Step 2: Verify that the compilation passed**

Run: `go build ./domain/...`
Expected: Compilation successful

- [ ] **Step 3: Commit**```bash
git add domain/task.go
git commit -m "feat(domain): add TaskControlReq for control WebSocket endpoint"
```---

### Task 4: Implement Control Handler and inject it into TaskHandler

This task combines TaskHandler modification and handler creation to ensure that compilation always passes.

**Files:**
- Modify: `biz/task/handler/v1/task.go` (struct field, DI, routing registration)
- Create: `biz/task/handler/v1/task_control.go`

- [ ] **Step 1: Create `task_control.go` file**```go
package v1import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/GoYoko/web"
	"golang.org/x/sync/errgroup"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
	"github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
	"github.com/chaitin/MonkeyCode/backend/pkg/ws"
)// Control controls the WebSocket interface
//
// @Summary Control WebSocket
// @Description Long-life WebSocket connection, used for synchronous requests such as file operations.
// @Description The life cycle is bound to the user session (maintained while the page is open) and will not be disconnected when the task execution ends.
// @Description supported message types:
// @Description - call: synchronous request (repo_file_changes, repo_file_list, repo_read_file, repo_file_diff, restart)
// @Description - call-response: synchronous request response
// @Description - ping: heartbeat
// @Tags [User] task management
// @Accept json
// @Produce json
// @Security MonkeyCodeAIAuth
// @Param taskId query string true "Task ID"
// @Success 200 {object} web.Resp{} "Success"
// @Failure 500 {object} web.Resp "Server internal error"
// @Router /api/v1/users/tasks/control [get]
func (h *TaskHandler) Control(c *web.Context, req domain.TaskControlReq) error {
	user := middleware.GetUser(c)
	task, _, err := h.usecase.Info(c.Request().Context(), user, req.ID)
	if err != nil {
		return err
	}logger := h.logger.With("task_id", task.ID, "fn", "task.control")

	wsConn, err := ws.Accept(c.Response().Writer, c.Request())
	if err != nil {
		logger.ErrorContext(c.Request().Context(), "failed to upgrade to websocket", "error", err)
		return err
	}
	defer wsConn.Close()

	taskID := task.ID.String()

	h.controlConns.Add(taskID, wsConn)
	defer h.controlConns.Remove(taskID, wsConn)

	ctx, cancel := context.WithCancelCause(c.Request().Context())
	defer cancel(fmt.Errorf("control close"))

	g, gctx := errgroup.WithContext(ctx)

	g.Go(func() error {
		h.controlPing(gctx, wsConn, taskID)
		return fmt.Errorf("ping stopped")
	})

	g.Go(func() error {
		return h.controlReadMessages(gctx, wsConn, logger, task)
	})

	_ = g.Wait()
	return nil
}// controlPing controls connection heartbeat
func (h *TaskHandler) controlPing(ctx context.Context, wsConn *ws.WebsocketManager, taskID string) {
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if err := wsConn.WriteJSON(domain.TaskStream{
				Type: consts.TaskStreamTypePing,
			}); err != nil {
				h.logger.With("error", err, "task_id", taskID).Warn("failed to ping ws control")
				return
			}
		}
	}
}

// controlReadMessages reads control connection messages and processes call requests
func (h *TaskHandler) controlReadMessages(ctx context.Context, wsConn *ws.WebsocketManager, logger *slog.Logger, task *domain.Task) error {
	for {
		select {
		case <-ctx.Done():
			returnctx.Err()
		default:
		}

		d, err := wsConn.ReadMessage()
		if err != nil {
			return err
		}var m domain.TaskStream
		if err := json.Unmarshal(d, &m); err != nil {
			logger.With("error", err, "data", string(d)).WarnContext(ctx, "failed to unmarshal control message")
			continue
		}

		if m.Type != consts.TaskStreamTypeCall {
			continue
		}

		h.handleControlCall(ctx, wsConn, logger, task, m)
	}
}

// handleControlCall handles the synchronous call of the control connection
func (h *TaskHandler) handleControlCall(ctx context.Context, wsConn *ws.WebsocketManager, logger *slog.Logger, task *domain.Task, m domain.TaskStream) {
	taskID := task.ID.String()if m.Kind == "restart" {
		var req taskflow.RestartTaskReq
		if err := json.Unmarshal(m.Data, &req); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to unmarshal restart task")
			return
		}
		req.ID = task.ID
		if err := h.taskflow.TaskManager().Restart(ctx, req); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to restart task")
		}
		return
	}

	var result any
	var err error

	switch m.Kind {
	case "repo_file_diff":
		var req taskflow.RepoFileDiffReq
		if err := json.Unmarshal(m.Data, &req); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to unmarshal request")
			return
		}
		req.TaskId = taskID
		result, err = h.taskflow.TaskManager().FileDiff(ctx, req)case "repo_file_list":
		var req taskflow.RepoListFilesReq
		if err := json.Unmarshal(m.Data, &req); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to unmarshal request")
			return
		}
		req.TaskId = taskID
		result, err = h.taskflow.TaskManager().ListFiles(ctx, req)

	case "repo_read_file":
		var req taskflow.RepoReadFileReq
		if err := json.Unmarshal(m.Data, &req); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to unmarshal request")
			return
		}
		req.TaskId = taskID
		result, err = h.taskflow.TaskManager().ReadFile(ctx, req)

	case "repo_file_changes":
		var req taskflow.RepoFileChangesReq
		if err := json.Unmarshal(m.Data, &req); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to unmarshal request")
			return
		}
		req.TaskId = taskID
		result, err = h.taskflow.TaskManager().FileChanges(ctx, req)

	default:
		return
	}if err != nil {
		logger.With("error", err, "kind", m.Kind).WarnContext(ctx, "control sync call failed")
		errData, _ := json.Marshal(map[string]string{"error": err.Error()})
		_ = wsConn.WriteJSON(domain.TaskStream{
			Type: consts.TaskStreamTypeCallResponse,
			Data: errData,
			Kind: m.Kind,
			Timestamp: time.Now().UnixMilli(),
		})
		return
	}

	b, err := json.Marshal(result)
	if err != nil {
		logger.With("error", err, "kind", m.Kind).WarnContext(ctx, "failed to marshal response")
		return
	}if err := wsConn.WriteJSON(domain.TaskStream{
		Type: consts.TaskStreamTypeCallResponse,
		Data: b,
		Timestamp: time.Now().UnixMilli(),
		Kind: m.Kind,
	}); err != nil {
		logger.With("error", err, "kind", m.Kind).WarnContext(ctx, "failed to write response to websocket")
	}
}
```- [ ] **Step 2: Add the controlConns field in the TaskHandler struct of `task.go`**

Search for `taskConns *ws.TaskConn` and add below it:```go
	controlConns *ws.ControlConn
```- [ ] **Step 3: Inject ControlConn into the NewTaskHandler of `task.go`**

Search for `tc := do.MustInvoke[*ws.TaskConn](i)` and add below it:```go
	cc := do.MustInvoke[*ws.ControlConn](i)
```Search for `taskConns: tc,` and add below it:```go
		controlConns:cc,
```- [ ] **Step 4: Add the `/control` endpoint to the route registration of `task.go`**Search for `v1.GET("/rounds", web.BindHandler(h.TaskRounds))` and add below it:```go
	v1.GET("/control", web.BindHandler(h.Control))
```- [ ] **Step 5: Verify that the compilation passed**

Run: `go build ./biz/task/handler/...`
Expected: Compilation successful

- [ ] **Step 6: Commit**```bash
git add biz/task/handler/v1/task.go biz/task/handler/v1/task_control.go
git commit -m "feat(task): add Control WebSocket handler with call/call-response support"
```---

### Task 5: Remove call processing from Stream Handler

**Files:**
- Modify: `biz/task/handler/v1/task.go`

- [ ] **Step 1: Delete the call branch in `handleClientMessage()`**

Search for the `handleClientMessage` function and delete the following two lines:```go
	case consts.TaskStreamTypeCall:
		h.handleSyncCall(ctx, wsConn, logger, task, m)
```- [ ] **Step 2: Delete `handleSyncCall()` function**Search for `func (h *TaskHandler) handleSyncCall` and remove the entire function (from the function signature to the last closing curly brace). This function has been migrated to `handleControlCall` in `task_control.go`.

- [ ] **Step 3: Update the Swagger annotation for the Stream endpoint**

Search the Swagger comment block above the `Stream` function for the `@Description` line for `call` and `call-response` and either remove it or note that it has been migrated to the `/control` endpoint.

- [ ] **Step 4: Verify that the compilation passed**

Run: `go build ./biz/task/handler/...`
Expected: Compilation successful

- [ ] **Step 5: Commit**```bash
git add biz/task/handler/v1/task.go
git commit -m "refactor(task): remove call handling from stream handler (moved to control WS)"
```---

### Task 6: Verification and compilation check

**Files:** No new changes- [ ] **Step 1: Completely compile the entire project**

Run: `go build ./...`
Expected: Compilation successful, no errors

- [ ] **Step 2: Run existing tests**

Run: `go test ./... -count=1 -short`
Expected: All tests passed (or known failures unrelated to this change)

- [ ] **Step 3: Check Swagger documentation generation (if any)**

Run: `swag init` (if the project uses swag)
Expected: New `/control` endpoint appears in generated documentation

- [ ] **Step 4: Commit (if there are swagger file changes)**```bash
git add docs/
git commit -m "docs: update swagger for control WebSocket endpoint"
```