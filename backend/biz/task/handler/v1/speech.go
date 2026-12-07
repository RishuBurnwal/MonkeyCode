package v1

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"github.com/GoYoko/web"
	"github.com/coder/websocket"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
	"github.com/chaitin/MonkeyCode/backend/pkg/asr"
	"github.com/chaitin/MonkeyCode/backend/pkg/ws"
)

//
//	@Accept			application/octet-stream
//	@Produce		text/event-stream
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/tasks/speech-to-text [post]
func (h *TaskHandler) SpeechToText(c *web.Context) error {
	user := middleware.GetUser(c)

	if h.nls == nil {
		h.logger.ErrorContext(c.Request().Context(), "speech recognition service not initialized")
		return errcode.ErrInternalServer
	}

	audioData, err := io.ReadAll(c.Request().Body)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to read audio data", "error", err)
		return errcode.ErrInternalServer
	}
	if len(audioData) == 0 {
		h.logger.ErrorContext(c.Request().Context(), "no audio data provided")
		return errcode.ErrInvalidParameter
	}

	c.Response().Header().Set("Content-Type", "text/event-stream")
	c.Response().Header().Set("Cache-Control", "no-cache")
	c.Response().Header().Set("Connection", "keep-alive")
	c.Response().Header().Set("Access-Control-Allow-Origin", "*")

	flusher, ok := c.Response().Writer.(http.Flusher)
	if !ok {
		h.logger.ErrorContext(c.Request().Context(), "streaming not supported")
		http.Error(c.Response().Writer, "Streaming not supported", http.StatusInternalServerError)
		return errcode.ErrInternalServer
	}

	resultCh, errorCh := h.nls.SpeechRecognition(c.Request().Context(), user.ID, audioData)

	timeout := time.After(2 * time.Minute)
	for {
		select {
		case result, ok := <-resultCh:
			if !ok {
				endEvent := domain.SpeechRecognitionEvent{
					Event: "end",
					Data:  domain.SpeechRecognitionData{Type: "end"},
				}
				h.sendSSEEvent(c, flusher, endEvent)
				return nil
			}
			recognitionEvent := domain.SpeechRecognitionEvent{
				Event: "recognition",
				Data: domain.SpeechRecognitionData{
					Type:      "result",
					Text:      result.Text,
					IsFinal:   result.IsFinal,
					UserID:    result.UserID,
					Timestamp: result.Timestamp,
				},
			}
			h.sendSSEEvent(c, flusher, recognitionEvent)

		case err := <-errorCh:
			if err != nil {
				h.logger.ErrorContext(c.Request().Context(), "speech recognition error", "error", err)
				errorEvent := domain.SpeechRecognitionEvent{
					Event: "error",
					Data: domain.SpeechRecognitionData{
						Type:  "error",
						Error: err.Error(),
					},
				}
				h.sendSSEEvent(c, flusher, errorEvent)
				return nil
			}
			return nil

		case <-timeout:
			h.logger.WarnContext(c.Request().Context(), "speech recognition timeout")
			timeoutEvent := domain.SpeechRecognitionEvent{
				Event: "error",
				Data: domain.SpeechRecognitionData{
					Type:  "error",
					Error: "speech recognition timeout",
				},
			}
			h.sendSSEEvent(c, flusher, timeoutEvent)
			return nil

		case <-c.Request().Context().Done():
			h.logger.InfoContext(c.Request().Context(), "client disconnected from speech recognition")
			return nil
		}
	}
}

func (h *TaskHandler) sendSSEEvent(c *web.Context, flusher http.Flusher, event domain.SpeechRecognitionEvent) {
	eventData := domain.SpeechRecognitionData{
		Type: event.Data.Type,
	}

	switch event.Data.Type {
	case "result":
		eventData.Text = event.Data.Text
		eventData.IsFinal = event.Data.IsFinal
		eventData.UserID = event.Data.UserID
		eventData.Timestamp = event.Data.Timestamp
	case "error":
		eventData.Error = event.Data.Error
	case "end":
	}

	jsonData, err := json.Marshal(eventData)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to marshal SSE event data", "error", err, "event", event.Event)
		return
	}

	fmt.Fprintf(c.Response().Writer, "event: %s\ndata: %s\n\n", event.Event, jsonData)
	flusher.Flush()
}

var speechStreamAllowedFormats = map[string]struct{}{
	"":    {},
	"pcm": {},
	"wav": {},
	"ogg": {},
	"mp3": {},
}

//
//	@Description
//	@Description	|---|---|---|
//	@Description
//	@Description
//	@Description	```json
//	@Description	{
//	@Description	"type": "start",
//	@Description	"format": "pcm",
//	@Description	"disfluency": false
//	@Description	}
//	@Description	```
//	@Description
//	@Description
//	@Description	```json
//	@Description	{ "type": "stop" }
//	@Description	```
//	@Description
//	@Description
//	@Description	```json
//	@Description	{ "type": "<event_type>", "timestamp": 1733299200000, ... }
//	@Description	```
//	@Description
//	@Description	```json
//	@Description	{ "type": "ready", "logid": "202407261553070FACFE6D19421815D605", "timestamp": 1733299200000 }
//	@Description	```
//	@Description
//	@Description	```json
//	@Description	```
//	@Description
//	@Description	```json
//	@Description	```
//	@Description
//	@Description	```json
//	@Description	{ "type": "done", "logid": "...", "timestamp": 1733299210000 }
//	@Description	```
//	@Description
//	@Description	```json
//	@Description	{
//	@Description	"type": "error",
//	@Description	"logid": "202407261553070FACFE6D19421815D605",
//	@Description	"error": {
//	@Description	"code": 45000001,
//	@Description	"request_id": "67ee89ba-7050-4c04-a3d7-ac61a63499b3",
//	@Description	"logid": "202407261553070FACFE6D19421815D605"
//	@Description	},
//	@Description	"timestamp": 1733299205000
//	@Description	}
//	@Description	```
//	@Description	```json
//	@Description	{
//	@Description	"type": "error",
//	@Description	"error": { "code": 0, "message": "first message must be a 'start' control message" },
//	@Description	"timestamp": 1733299205000
//	@Description	}
//	@Description	```
//	@Description
//	@Description	|---|---|---|
//	@Description
//	@Description	```
//	@Description	C → S: {"type":"start","format":"pcm"}
//	@Description	S → C: {"type":"ready","logid":"..."}
//	@Description	C → S: <binary 200ms> <binary 200ms> ...
//	@Description	C → S: {"type":"stop"}
//	@Description	S → C: {"type":"done","logid":"..."}
//	@Description	WS close
//	@Description	```
//	@Description
//	@Description
//	@Security	MonkeyCodeAIAuth
//	@Router		/api/v1/users/tasks/speech-to-text-stream [get]
func (h *TaskHandler) SpeechToTextStream(c *web.Context) error {
	logger := h.logger.With("fn", "task.speech_to_text_stream")

	if h.asr == nil {
		logger.ErrorContext(c.Request().Context(), "asr service not initialized")
		return errcode.ErrInternalServer
	}

	user := middleware.GetUser(c)

	wsConn, err := ws.Accept(c.Response().Writer, c.Request())
	if err != nil {
		logger.ErrorContext(c.Request().Context(), "failed to upgrade to websocket", "error", err)
		return err
	}
	defer wsConn.Close()

	ctx, cancel := context.WithCancelCause(c.Request().Context())
	defer cancel(fmt.Errorf("stream close"))

	startReq, err := h.readSpeechStartFrame(ctx, wsConn)
	if err != nil {
		h.writeSpeechError(wsConn, 0, err.Error(), "", "")
		return nil
	}

	session, err := h.asr.NewSession(ctx, user.ID, asr.Param{
		Format:     startReq.Format,
		Disfluency: startReq.Disfluency,
	})
	if err != nil {
		logger.ErrorContext(ctx, "failed to start asr session", "error", err)
		h.writeSpeechError(wsConn, 0, "asr start failed: "+err.Error(), "", "")
		return nil
	}
	logger = logger.With("session_id", session.SessionID(), "logid", session.Logid())
	defer func() {
		if stopErr := session.Stop(); stopErr != nil {
			logger.WarnContext(ctx, "stop session failed", "error", stopErr)
		}
	}()

	go func() {
		defer cancel(fmt.Errorf("event pump exit"))
		for {
			select {
			case <-ctx.Done():
				return
			case ev := <-session.Events():
				if err := h.writeSpeechEvent(wsConn, toSpeechStreamEvent(ev)); err != nil {
					logger.WarnContext(ctx, "write ws event failed", "error", err, "type", ev.Type)
					return
				}
				if ev.Type == asr.EventDone || ev.Type == asr.EventError {
					return
				}
			}
		}
	}()

	for {
		msgType, data, err := wsConn.Conn().Read(ctx)
		if err != nil {
			return nil
		}

		switch msgType {
		case websocket.MessageBinary:
			if err := session.SendAudio(data); err != nil {
				logger.WarnContext(ctx, "send audio failed", "error", err)
				h.writeSpeechError(wsConn, 0, "send audio failed: "+err.Error(), "", session.Logid())
				return nil
			}

		case websocket.MessageText:
			var ctrl domain.SpeechStreamControl
			if err := json.Unmarshal(data, &ctrl); err != nil {
				h.writeSpeechError(wsConn, 0, "invalid control message: "+err.Error(), "", session.Logid())
				return nil
			}
			switch ctrl.Type {
			case "stop":
				if err := session.Stop(); err != nil {
					logger.WarnContext(ctx, "session stop failed", "error", err)
					return nil
				}
				continue
			case "start":
				h.writeSpeechError(wsConn, 0, "duplicate start message", "", session.Logid())
				return nil
			default:
				h.writeSpeechError(wsConn, 0, "unknown control type: "+ctrl.Type, "", session.Logid())
				return nil
			}
		}
	}
}

func (h *TaskHandler) readSpeechStartFrame(ctx context.Context, wsConn *ws.WebsocketManager) (*domain.SpeechStreamStartReq, error) {
	msgType, data, err := wsConn.Conn().Read(ctx)
	if err != nil {
		return nil, fmt.Errorf("read first frame: %w", err)
	}
	if msgType != websocket.MessageText {
		return nil, fmt.Errorf("first message must be a 'start' control message")
	}
	var req domain.SpeechStreamStartReq
	if err := json.Unmarshal(data, &req); err != nil {
		return nil, fmt.Errorf("invalid start payload: %w", err)
	}
	if req.Type != "start" {
		return nil, fmt.Errorf("first message must be a 'start' control message")
	}
	if _, ok := speechStreamAllowedFormats[req.Format]; !ok {
		return nil, fmt.Errorf("unsupported format: %s", req.Format)
	}
	return &req, nil
}

func (h *TaskHandler) writeSpeechEvent(wsConn *ws.WebsocketManager, ev domain.SpeechStreamEvent) error {
	if ev.Timestamp == 0 {
		ev.Timestamp = time.Now().UnixMilli()
	}
	return wsConn.WriteJSON(ev)
}

func (h *TaskHandler) writeSpeechError(wsConn *ws.WebsocketManager, code int, message, requestID, logid string) {
	_ = h.writeSpeechEvent(wsConn, domain.SpeechStreamEvent{
		Type:  string(asr.EventError),
		Logid: logid,
		Error: &domain.SpeechStreamError{
			Code:      code,
			Message:   message,
			RequestID: requestID,
			Logid:     logid,
		},
		Timestamp: time.Now().UnixMilli(),
	})
}

func toSpeechStreamEvent(ev asr.Event) domain.SpeechStreamEvent {
	out := domain.SpeechStreamEvent{
		Type:      string(ev.Type),
		Index:     ev.Index,
		Text:      ev.Text,
		Logid:     ev.Logid,
		Timestamp: ev.Timestamp,
	}
	if ev.Error != nil {
		out.Error = &domain.SpeechStreamError{
			Code:      ev.Error.Code,
			Message:   ev.Error.Message,
			RequestID: ev.Error.RequestID,
			Logid:     ev.Error.Logid,
		}
	}
	return out
}
