package v1

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"strconv"
	"strings"
	"time"

	"github.com/GoYoko/web"
	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/biz/task/service"
	vmidle "github.com/chaitin/MonkeyCode/backend/biz/vmidle/usecase"
	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
	"github.com/chaitin/MonkeyCode/backend/pkg/asr"
	"github.com/chaitin/MonkeyCode/backend/pkg/nls"
	"github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
	"github.com/chaitin/MonkeyCode/backend/pkg/tasklog"
	"github.com/chaitin/MonkeyCode/backend/pkg/ws"
)

var errTurnEnded = errors.New("turn ended")

type TaskHandler struct {
	cfg           *config.Config
	usecase       domain.TaskUsecase
	userusecase   domain.UserUsecase
	pubhost       domain.PublicHostUsecase
	logger        *slog.Logger
	taskflow      taskflow.Clienter
	tasklog       *tasklog.Gateway
	nls           *nls.NLS
	asr           asr.Transcriber
	taskConns     *ws.TaskConn
	controlConns  *ws.ControlConn
	taskSummary   *service.TaskSummaryService
	taskActivity  service.TaskActivityRefresher
	idleRefresher vmidle.VMIdleRefresher
	activeRepo    domain.UserActiveRepo
}

func NewTaskHandler(i *do.Injector) (*TaskHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	cfg := do.MustInvoke[*config.Config](i)
	uc := do.MustInvoke[domain.TaskUsecase](i)
	uuc := do.MustInvoke[domain.UserUsecase](i)
	logger := do.MustInvoke[*slog.Logger](i)
	tf := do.MustInvoke[taskflow.Clienter](i)
	gw := do.MustInvoke[*tasklog.Gateway](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)
	tc := do.MustInvoke[*ws.TaskConn](i)
	cc := do.MustInvoke[*ws.ControlConn](i)
	ts := do.MustInvoke[*service.TaskSummaryService](i)
	ta := do.MustInvoke[service.TaskActivityRefresher](i)
	ir := do.MustInvoke[vmidle.VMIdleRefresher](i)

	// Optional deps
	var pubhost domain.PublicHostUsecase
	if ph, err := do.Invoke[domain.PublicHostUsecase](i); err == nil {
		pubhost = ph
	}

	var nlsSvc *nls.NLS
	if n, err := do.Invoke[*nls.NLS](i); err == nil {
		nlsSvc = n
	}

	var asrSvc asr.Transcriber
	if a, err := do.Invoke[asr.Transcriber](i); err == nil {
		asrSvc = a
	}

	activeRepo := do.MustInvoke[domain.UserActiveRepo](i)

	h := &TaskHandler{
		cfg:           cfg,
		usecase:       uc,
		userusecase:   uuc,
		pubhost:       pubhost,
		logger:        logger.With("handler", "task.handler"),
		taskflow:      tf,
		tasklog:       gw,
		nls:           nlsSvc,
		asr:           asrSvc,
		taskConns:     tc,
		controlConns:  cc,
		taskSummary:   ts,
		taskActivity:  ta,
		idleRefresher: ir,
		activeRepo:    activeRepo,
	}

	v1 := w.Group("/api/v1/users/tasks")

	v1.GET("/public-stream", web.BindHandler(h.PublicStream), auth.Check())

	v1.Use(auth.Auth(), targetActive.TargetActive())

	v1.GET("", web.BindHandler(h.List, web.WithPage()))
	v1.GET("/:id", web.BindHandler(h.Info))
	v1.GET("/stream", web.BindHandler(h.Stream))
	v1.GET("/control", web.BindHandler(h.Control))
	v1.GET("/rounds", web.BindHandler(h.TaskTurns))
	v1.GET("/user-inputs", web.BindHandler(h.TaskUserInputs))
	v1.POST("", web.BindHandler(h.Create))
	v1.PUT("/stop", web.BindHandler(h.Stop))
	v1.DELETE("/:id", web.BindHandler(h.Delete))
	v1.PUT("/:id", web.BindHandler(h.Update))
	v1.POST("/speech-to-text", web.BaseHandler(h.SpeechToText))
	v1.GET("/speech-to-text-stream", web.BaseHandler(h.SpeechToTextStream))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/{id} [delete]
func (h *TaskHandler) Delete(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Delete(c.Request().Context(), user, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/{id} [put]
func (h *TaskHandler) Update(c *web.Context, req domain.UpdateTaskReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Update(c.Request().Context(), user, req); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/stop [put]
func (h *TaskHandler) Stop(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Stop(c.Request().Context(), user, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks [get]
func (h *TaskHandler) List(c *web.Context, req domain.TaskListReq) error {
	req.Pagination = c.Page()
	if req.Pagination == nil {
		req.Pagination = &web.Pagination{Page: 1, Size: 20}
	}
	if req.Page <= 0 {
		req.Page = 1
	}
	if req.Size <= 0 {
		req.Size = 20
	}
	user := middleware.GetUser(c)
	resp, err := h.usecase.List(c.Request().Context(), user, req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/{id} [get]
func (h *TaskHandler) Info(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	t, _, err := h.usecase.Info(c.Request().Context(), user, req.ID)
	if err != nil {
		return err
	}
	return c.Success(t)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks [post]
func (h *TaskHandler) Create(c *web.Context, req domain.CreateTaskReq) error {
	user := middleware.GetUser(c)


	if req.HostID == consts.PUBLIC_HOST_ID {
		if req.Resource.Life > 3*60*60 {
			return errcode.ErrPublicHostBeyondLimit
		}
		if h.pubhost == nil {
			return errcode.ErrBadRequest.Wrap(fmt.Errorf("public host not available"))
		}
		host, err := h.pubhost.PickHost(c.Request().Context())
		if err != nil {
			return err
		}
		req.HostID = host.ID
		req.UsePublicHost = true
		h.logger.With("host", host).DebugContext(c.Request().Context(), "pick public host")
	}

	if err := req.Validate(); err != nil {
		return errcode.ErrBadRequest.Wrap(err)
	}

	task, err := h.usecase.Create(c.Request().Context(), user, req)
	if err != nil {
		return err
	}

	go func() {
		if err := h.taskSummary.EnqueueSummary(context.Background(), task.ID.String(), time.Unix(task.CreatedAt, 0)); err != nil {
			h.logger.Error("failed to enqueue task summary", "task_id", task.ID, "error", err)
		}
	}()

	return c.Success(task)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/public-stream [get]
func (h *TaskHandler) PublicStream(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	task, err := h.usecase.GetPublic(c.Request().Context(), user, req.ID)
	if err != nil {
		h.logger.With("req", req).ErrorContext(c.Request().Context(), "failed to get public task")
		return err
	}

	return h.stream(c, user, task, false, "attach")
}

//
//	@Description	```json
//	@Description	{ "type": "string", "data": "string", "kind": "string", "timestamp": 0 }
//	@Description	```
//	@Description	```json
//	@Description	{ "type": "user-input", "data": "{\"content\":\"57un57ut5aSE55CG6L+Z5Liq6Zeu6aKY\",\"attachments\":[{\"url\":\"https://example-bucket.oss-cn-hangzhou.aliyuncs.com/temp/a.txt\",\"filename\":\"a.txt\"}]}" }
//	@Description	```
//	@Description	```json
//	@Description	```
//	@Description	```json
//	@Description	{ "type": "user-input", "data": "{\"content\":\"57un57ut5aSE55CG6L+Z5Liq6Zeu6aKY\",\"attachments\":[]}", "timestamp": 0 }
//	@Description	```
//	@Description
//	@Description	```json
//	@Description	{ "type": "cursor", "data": { "cursor": "<nextCursor>", "has_more": true }, "timestamp": 0 }
//	@Description	```
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/stream [get]
func (h *TaskHandler) Stream(c *web.Context, req domain.TaskStreamReq) error {
	user := middleware.GetUser(c)
	task, owner, err := h.usecase.Info(c.Request().Context(), user, req.ID)
	if err != nil {
		return err
	}

	if req.Mode == "" {
		req.Mode = "new"
	}
	return h.stream(c, user, task, owner, req.Mode)
}

func (h *TaskHandler) stream(c *web.Context, user *domain.User, task *domain.Task, writable bool, mode string) error {
	logger := h.logger.With("task_id", task.ID, "fn", "task.stream")

	wsConn, err := ws.Accept(c.Response().Writer, c.Request())
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to upgrade to websocket", "error", err)
		return err
	}
	defer wsConn.Close()

	ctx, cancel := context.WithCancelCause(c.Request().Context())
	defer cancel(fmt.Errorf("stream close"))

	go h.ping(ctx, cancel, wsConn, task.ID.String())

	h.taskConns.Add(task.ID.String(), wsConn)
	defer h.taskConns.Remove(task.ID.String())

	if task.VirtualMachine == nil || task.VirtualMachine.Host == nil {
		logger.DebugContext(ctx, "no virtual machine or host for task")
		h.writeError(wsConn, fmt.Errorf("no virtual machine or host for task"))
		return nil
	}

	if mode != "new" {
		go func() {
			if err := h.attachStream(ctx, cancel, wsConn, logger, task); err != nil {
				h.writeError(wsConn, fmt.Errorf("failed to attach stream"))
			}
		}()
	}

	streamStarted := mode != "new"
	return h.readClientMessages(ctx, wsConn, logger, user, task, writable, cancel, streamStarted)
}

func (h *TaskHandler) attachStream(ctx context.Context, cancel context.CancelCauseFunc, wsConn *ws.WebsocketManager, logger *slog.Logger, task *domain.Task) error {
	taskID := task.ID.String()
	taskCreatedAt := time.Unix(task.CreatedAt, 0)

	streamCh := make(chan *taskflow.TaskChunk, 100)
	go func() {
		_ = h.taskflow.TaskLive(ctx, taskID, true, func(chunk *taskflow.TaskChunk) error {
			select {
			case streamCh <- chunk:
			case <-ctx.Done():
				return ctx.Err()
			}
			return nil
		})
		close(streamCh)
	}()
	attachNow := time.Now().UTC()

	latestTurn, err := h.tasklog.QueryLatestTurn(ctx, task.ID, taskCreatedAt, attachNow, task.LogStore)
	if err != nil {
		return fmt.Errorf("query latest turn: %w", err)
	}
	h.writeCursor(wsConn, latestTurn.NextCursor, latestTurn.HasMore)
	latestTurn.Entries = h.withInitialUserInputFallback(task, latestTurn)

	ended, err := h.replayLatestTurnHistory(wsConn, latestTurn.Entries)
	if err != nil {
		return err
	}
	if ended {
		cancel(fmt.Errorf("attach ended task"))
		return nil
	}

	h.consumeLiveStream(ctx, cancel, wsConn, streamCh, attachNow.UnixNano())
	return nil
}

func buildTaskStreamsFromLogEntries(entries []tasklog.Entry, logger *slog.Logger) ([]domain.TaskStream, bool) {
	streams := make([]domain.TaskStream, 0, len(entries))
	ended := false

	for _, entry := range entries {
		streams = append(streams, domain.TaskStream{
			Type:      consts.TaskStreamType(entry.Event),
			Data:      normalizeTaskStreamData(entry.Event, []byte(entry.Data)),
			Kind:      entry.Kind,
			Seq:       msgSeqStart(entry.MsgSeq),
			Timestamp: entry.TS.UnixMilli(),
		})
		if entry.Event == "task-ended" {
			ended = true
		}
	}

	return streams, ended
}

func msgSeqStart(msgSeq string) uint64 {
	if msgSeq == "" {
		return 0
	}
	start, _, _ := strings.Cut(msgSeq, "-")
	seq, err := strconv.ParseUint(start, 10, 64)
	if err != nil {
		return 0
	}
	return seq
}

func (h *TaskHandler) withInitialUserInputFallback(task *domain.Task, latestTurn *tasklog.QueryLatestTurnResp) []tasklog.Entry {
	if task == nil || latestTurn == nil {
		return nil
	}
	if latestTurn.HasMore || hasUserInputEntry(latestTurn.Entries) {
		return latestTurn.Entries
	}
	if task.Content == "" {
		return latestTurn.Entries
	}
	entry := tasklog.Entry{
		TaskID: task.ID,
		TS:     time.Unix(task.CreatedAt, 0).UTC(),
		Event:  string(consts.TaskStreamTypeUserInput),
		Data:   string(normalizeUserInputData([]byte(task.Content))),
	}
	return append([]tasklog.Entry{entry}, latestTurn.Entries...)
}

func hasUserInputEntry(entries []tasklog.Entry) bool {
	for _, entry := range entries {
		if entry.Event == string(consts.TaskStreamTypeUserInput) {
			return true
		}
	}
	return false
}

type taskUserInputStoragePayload struct {
	Encoding    string                  `json:"encoding"`
	Content     string                  `json:"content"`
	Attachments []domain.TaskAttachment `json:"attachments"`
}

func parseUserInputData(data []byte) domain.ContinueTaskReq {
	var stored taskUserInputStoragePayload
	if err := json.Unmarshal(data, &stored); err == nil && stored.Encoding == "plaintext" {
		return domain.ContinueTaskReq{
			Content:     []byte(stored.Content),
			Attachments: stored.Attachments,
		}
	}

	var payload domain.TaskUserInputPayload
	if err := json.Unmarshal(data, &payload); err == nil && (len(payload.Content) > 0 || len(payload.Attachments) > 0) {
		return domain.ContinueTaskReq{
			Content:     payload.Content,
			Attachments: payload.Attachments,
		}
	}
	return domain.ContinueTaskReq{Content: data}
}

func normalizeUserInputData(data []byte) []byte {
	req := parseUserInputData(data)
	payload := domain.TaskUserInputPayload{
		Content:     req.Content,
		Attachments: req.Attachments,
	}
	if payload.Attachments == nil {
		payload.Attachments = []domain.TaskAttachment{}
	}
	out, _ := json.Marshal(payload)
	return out
}

func normalizeTaskStreamData(event string, data []byte) []byte {
	if event == string(consts.TaskStreamTypeUserInput) {
		return normalizeUserInputData(data)
	}
	return data
}

func (h *TaskHandler) replayLatestTurnHistory(wsConn *ws.WebsocketManager, entries []tasklog.Entry) (bool, error) {
	streams, ended := buildTaskStreamsFromLogEntries(entries, h.logger)
	for _, stream := range streams {
		if err := wsConn.WriteJSON(stream); err != nil {
			return false, err
		}
		if stream.Type == consts.TaskStreamType("task-ended") {
			return true, nil
		}
	}

	return ended, nil
}

func (h *TaskHandler) consumeLiveStream(ctx context.Context, cancel context.CancelCauseFunc, wsConn *ws.WebsocketManager, streamCh <-chan *taskflow.TaskChunk, historyEndNS int64) {
	for {
		select {
		case <-ctx.Done():
			return
		case chunk, ok := <-streamCh:
			if !ok {
				return
			}
			if historyEndNS > 0 && chunk.Timestamp <= historyEndNS {
				continue
			}
			if err := wsConn.WriteJSON(domain.TaskStream{
				Type:      consts.TaskStreamType(chunk.Event),
				Data:      normalizeTaskStreamData(chunk.Event, chunk.Data),
				Kind:      chunk.Kind,
				Seq:       chunk.Seq,
				Timestamp: chunk.Timestamp / 1e6,
			}); err != nil {
				return
			}
			if chunk.Event == "task-ended" {
				cancel(errTurnEnded)
				return
			}
		}
	}
}

func (h *TaskHandler) subscribeRealtimeStream(ctx context.Context, cancel context.CancelCauseFunc, wsConn *ws.WebsocketManager, logger *slog.Logger, taskID string) {
	err := h.taskflow.TaskLive(ctx, taskID, false, func(chunk *taskflow.TaskChunk) error {
		if err := wsConn.WriteJSON(domain.TaskStream{
			Type:      consts.TaskStreamType(chunk.Event),
			Data:      normalizeTaskStreamData(chunk.Event, chunk.Data),
			Kind:      chunk.Kind,
			Seq:       chunk.Seq,
			Timestamp: chunk.Timestamp / 1e6,
		}); err != nil {
			return fmt.Errorf("failed to write to websocket: %w", err)
		}

		if chunk.Event == "task-ended" {
			cancel(errTurnEnded)
			return errTurnEnded
		}
		return nil
	})

	if err != nil && !errors.Is(err, errTurnEnded) {
		logger.ErrorContext(ctx, "realtime stream failed", "error", err)
		h.writeError(wsConn, fmt.Errorf("failed to subscribe realtime stream: %w", err))
		cancel(fmt.Errorf("failed to subscribe realtime stream: %w", err))
	}
}

func (h *TaskHandler) readClientMessages(ctx context.Context, wsConn *ws.WebsocketManager, logger *slog.Logger, user *domain.User, task *domain.Task, writable bool, cancel context.CancelCauseFunc, streamStarted bool) error {
	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		default:
		}

		d, err := wsConn.ReadMessage()
		if err != nil {
			return err
		}
		logger.With("data", string(d)).DebugContext(ctx, "recv message")

		if !writable {
			continue
		}

		var m domain.TaskStream
		if err := json.Unmarshal(d, &m); err != nil {
			logger.With("error", err, "data", string(d)).WarnContext(ctx, "failed to unmarshal message")
			continue
		}

		if !streamStarted && m.Type == consts.TaskStreamTypeUserInput {
			streamStarted = true
			go h.subscribeRealtimeStream(ctx, cancel, wsConn, logger, task.ID.String())

			if err := wsConn.WriteJSON(domain.TaskStream{
				Type:      consts.TaskStreamTypeUserInput,
				Data:      normalizeTaskStreamData(string(m.Type), m.Data),
				Kind:      m.Kind,
				Timestamp: time.Now().UnixMilli(),
			}); err != nil {
				h.writeError(wsConn, fmt.Errorf("failed to write json to frontend"))
				return err
			}
		}

		h.handleClientMessage(ctx, logger, user, task, m)
	}
}

func (h *TaskHandler) handleClientMessage(ctx context.Context, logger *slog.Logger, user *domain.User, task *domain.Task, m domain.TaskStream) {
	if err := h.activeRepo.RecordActiveRecord(ctx, consts.UserActiveKey, user.ID.String(), time.Now()); err != nil {
		logger.With("error", err).WarnContext(ctx, "failed to record user active time")
	}

	switch m.Type {
	case consts.TaskStreamTypeUserInput:
		if err := h.usecase.Continue(ctx, user, task.ID, parseUserInputData(m.Data)); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to push task content")
		}
		if err := h.usecase.IncrUserInputCount(ctx, user.ID, task.ID); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to incr user input count")
		}
		h.enqueueSummary(ctx, logger, task.ID.String(), task.CreatedAt)

	case consts.TaskStreamTypeUserStop:
		if err := h.usecase.Stop(ctx, user, task.ID); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to stop task")
		}

	case consts.TaskStreamTypeUserCancel:
		if err := h.usecase.Cancel(ctx, user, task.ID); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to cancel task")
		}

	case consts.TaskStreamTypeAutoApprove:
		if err := h.usecase.AutoApprove(ctx, user, task.ID, true); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to auto approve task")
		}

	case consts.TaskStreamTypeDisableAutoApprove:
		if err := h.usecase.AutoApprove(ctx, user, task.ID, false); err != nil {
			logger.With("error", err).WarnContext(ctx, "failed to disable auto approve task")
		}

	case consts.TaskStreamTypeReplyQuestion:
		h.handleReplyQuestion(ctx, logger, task, m.Data)
	}
}

func (h *TaskHandler) enqueueSummary(ctx context.Context, logger *slog.Logger, taskID string, createdAt int64) {
	if err := h.taskSummary.EnqueueSummary(ctx, taskID, time.Unix(createdAt, 0)); err != nil {
		logger.With("error", err).WarnContext(ctx, "failed to enqueue task summary")
	}
}

func (h *TaskHandler) handleReplyQuestion(ctx context.Context, logger *slog.Logger, task *domain.Task, data json.RawMessage) {
	var req taskflow.AskUserQuestionResponse
	if err := json.Unmarshal(data, &req); err != nil {
		logger.With("error", err).WarnContext(ctx, "failed to unmarshal ask user question")
		return
	}
	req.TaskId = task.ID.String()
	req.LogStore = string(task.LogStore)
	if err := h.taskflow.TaskManager().AskUserQuestion(ctx, req); err != nil {
		logger.With("error", err).WarnContext(ctx, "failed to send ask user question")
	}
	h.enqueueSummary(ctx, logger, task.ID.String(), task.CreatedAt)
}

func (h *TaskHandler) handleSyncClientIP(ctx context.Context, wsConn *ws.WebsocketManager, logger *slog.Logger, data json.RawMessage) {
	var req taskflow.ApplyWebClientIPReq
	if err := json.Unmarshal(data, &req); err != nil {
		logger.With("error", err).WarnContext(ctx, "failed to unmarshal apply web client ip")
		return
	}
	if req.ClientIP != "" {
		wsConn.SetRealIP(req.ClientIP)
		logger.With("client_ip", req.ClientIP).DebugContext(ctx, "updated websocket client ip")
	}
}

func (h *TaskHandler) writeError(wsConn *ws.WebsocketManager, err error) {
	errMsg, _ := json.Marshal(err.Error())
	wsConn.WriteJSON(domain.TaskStream{
		Type: consts.TaskStreamTypeError,
		Data: errMsg,
	})
}

func (h *TaskHandler) writeCursor(wsConn *ws.WebsocketManager, cursor string, hasMore bool) {
	if cursor == "" {
		return
	}
	data, _ := json.Marshal(map[string]any{
		"cursor":   cursor,
		"has_more": hasMore,
	})
	wsConn.WriteJSON(domain.TaskStream{
		Type:      consts.TaskStreamTypeCursor,
		Data:      data,
		Timestamp: time.Now().UnixMilli(),
	})
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/rounds [get]
func (h *TaskHandler) TaskTurns(c *web.Context, req domain.TaskRoundsReq) error {
	ctx := c.Request().Context()
	user := middleware.GetUser(c)

	task, _, err := h.usecase.Info(ctx, user, req.ID)
	if err != nil {
		return err
	}

	start := time.Unix(task.CreatedAt, 0)

	opts := tasklog.QueryTurnsOpts{
		Cursor:    req.Cursor,
		Limit:     req.Limit,
		Direction: tasklog.Direction(req.Direction),
		Inclusive: req.Inclusive,
	}
	result, err := h.tasklog.QueryTurns(ctx, task.ID, start, opts, task.LogStore)
	if err != nil {
		if errors.Is(err, tasklog.ErrDirectionUnsupported) {
			return errcode.ErrTaskRoundsDirectionUnsupported.Wrap(err)
		}
		h.logger.With("error", err, "task_id", task.ID).ErrorContext(ctx, "failed to query turns")
		return errcode.ErrInternalServer.Wrap(fmt.Errorf("failed to query turns: %w", err))
	}

	chunks := make([]*domain.TaskChunkEntry, 0, len(result.Chunks)+1)
	for _, c := range result.Chunks {
		chunks = append(chunks, &domain.TaskChunkEntry{
			Data:      normalizeTaskStreamData(c.Event, c.Data),
			Event:     c.Event,
			Kind:      c.Kind,
			Timestamp: c.Timestamp,
			Seq:       c.Seq,
			TurnSeq:   c.TurnSeq,
			Labels:    c.Labels,
		})
	}

	reachedOldest := false
	switch opts.Direction {
	case "", tasklog.DirectionBackward:
		reachedOldest = !result.HasMore
	case tasklog.DirectionForward:
		reachedOldest = req.Cursor == ""
	}
	if reachedOldest && len(chunks) > 0 && chunks[0].Event != "user-input" {
		contentData := normalizeUserInputData([]byte(task.Content))
		chunks = append([]*domain.TaskChunkEntry{{
			Data:      contentData,
			Event:     "user-input",
			Kind:      "",
			Timestamp: start.UnixNano(),
			Labels:    nil,
		}}, chunks...)
	}

	resp := domain.TaskRoundsResp{
		Chunks:  chunks,
		HasMore: result.HasMore,
	}
	if result.HasMore && result.NextCursor != "" {
		resp.NextCursor = result.NextCursor
	}

	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/user-inputs [get]
func (h *TaskHandler) TaskUserInputs(c *web.Context, req domain.TaskUserInputsReq) error {
	ctx := c.Request().Context()
	user := middleware.GetUser(c)

	task, _, err := h.usecase.Info(ctx, user, req.ID)
	if err != nil {
		return err
	}

	taskCreatedAt := time.Unix(task.CreatedAt, 0)

	result, err := h.tasklog.QueryUserInputs(ctx, task.ID, taskCreatedAt, req.Cursor, req.Limit, task.LogStore)
	if err != nil {
		h.logger.With("error", err, "task_id", task.ID).ErrorContext(ctx, "failed to query user inputs")
		return errcode.ErrInternalServer.Wrap(fmt.Errorf("failed to query user inputs: %w", err))
	}

	items := make([]*domain.TaskUserInputItem, 0, len(result.Entries)+1)
	for _, e := range result.Entries {
		items = append(items, buildTaskUserInputItem(e.Timestamp, e.Data, e.TurnSeq))
	}

	if req.Cursor == "" && !result.HasMore && len(items) == 0 && len(task.Content) > 0 {
		synth := buildTaskUserInputItem(taskCreatedAt.UnixNano(), normalizeUserInputData([]byte(task.Content)), 0)
		items = append([]*domain.TaskUserInputItem{synth}, items...)
	}

	resp := &domain.TaskUserInputsResp{
		Items:   items,
		HasMore: result.HasMore,
	}
	if result.HasMore && result.NextCursor != "" {
		resp.NextCursor = result.NextCursor
	}
	return c.Success(resp)
}

const taskUserInputPreviewMaxRunes = 500

func buildTaskUserInputItem(timestampNS int64, data []byte, turnSeq uint32) *domain.TaskUserInputItem {
	parsed := parseUserInputData(data)
	content, truncated := truncateRunes(string(parsed.Content), taskUserInputPreviewMaxRunes)
	alignedNS := (timestampNS / 1_000_000) * 1_000_000
	return &domain.TaskUserInputItem{
		ID:        fmt.Sprintf("user-input-%d", alignedNS),
		Content:   content,
		Truncated: truncated,
		Timestamp: alignedNS,
		Seq:       turnSeq,
	}
}

func truncateRunes(s string, max int) (string, bool) {
	if max <= 0 {
		return s, false
	}
	runes := []rune(s)
	if len(runes) <= max {
		return s, false
	}
	return string(runes[:max]), true
}

func (h *TaskHandler) ping(
	ctx context.Context,
	cancel context.CancelCauseFunc,
	wsConn *ws.WebsocketManager,
	taskID string,
) {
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
				h.logger.With("error", err, "task_id", taskID).Warn("failed to ping ws task stream")
				cancel(fmt.Errorf("ping failed: %w", err))
				return
			}
		}
	}
}
