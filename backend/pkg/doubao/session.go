package doubao

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"sync"
	"sync/atomic"
	"time"

	"github.com/google/uuid"
	"github.com/gorilla/websocket"

	"github.com/chaitin/MonkeyCode/backend/pkg/asr"
)

//
type session struct {
	conn      *websocket.Conn
	logger    *slog.Logger
	sessionID string
	requestID string
	logid     string

	eventCh chan asr.Event

	audioSeq atomic.Int32

	definiteCount int
	mu            sync.Mutex

	terminated atomic.Bool
	stopOnce   sync.Once

	cancelRecv context.CancelFunc
}

func newSession(conn *websocket.Conn, logger *slog.Logger, sessionID, requestID, logid string) *session {
	s := &session{
		conn:      conn,
		logger:    logger,
		sessionID: sessionID,
		requestID: requestID,
		logid:     logid,
		eventCh:   make(chan asr.Event, 32),
	}
	s.audioSeq.Store(2)
	return s
}

func (s *session) SessionID() string        { return s.sessionID }
func (s *session) Logid() string            { return s.logid }
func (s *session) Events() <-chan asr.Event { return s.eventCh }

func (s *session) SendAudio(data []byte) error {
	if s.terminated.Load() {
		return errors.New("session terminated")
	}
	seq := s.audioSeq.Add(1) - 1
	frame := encodeAudioRequest(seq, data)
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.conn.WriteMessage(websocket.BinaryMessage, frame)
}

func (s *session) Stop() error {
	var err error
	s.stopOnce.Do(func() {
		if s.terminated.Load() {
			s.shutdown()
			return
		}
		//
		lastSeq := -s.audioSeq.Load()
		frame := encodeAudioRequest(lastSeq, nil)
		s.mu.Lock()
		writeErr := s.conn.WriteMessage(websocket.BinaryMessage, frame)
		s.mu.Unlock()
		if writeErr != nil {
			err = fmt.Errorf("send last frame: %w", writeErr)
			s.shutdown()
			return
		}
	})
	return err
}

func (s *session) shutdown() {
	s.terminated.Store(true)
	if s.cancelRecv != nil {
		s.cancelRecv()
	}
	_ = s.conn.Close()
}

func (s *session) emit(ev asr.Event) {
	if s.terminated.Load() && ev.Type != asr.EventError && ev.Type != asr.EventDone {
		return
	}
	if ev.Timestamp == 0 {
		ev.Timestamp = time.Now().UnixMilli()
	}
	select {
	case s.eventCh <- ev:
	default:
		s.logger.Warn("doubao event channel full, drop", "type", ev.Type, "session", s.sessionID)
	}
}

func (s *session) recvLoop(ctx context.Context) {
	defer s.shutdown()

	for {
		select {
		case <-ctx.Done():
			s.emitAbnormalClose(ctx.Err())
			return
		default:
		}

		_, msg, err := s.conn.ReadMessage()
		if err != nil {
			s.emitAbnormalClose(err)
			return
		}
		f, err := parseFrame(msg)
		if err != nil {
			s.logger.Warn("doubao parse frame", "error", err)
			continue
		}

		switch f.messageType {
		case msgTypeFullServerResp:
			s.handleResultFrame(f)
			if f.isLastPkg {
				s.emit(asr.Event{Type: asr.EventDone, Logid: s.logid})
				return
			}
		case msgTypeServerError:
			s.emit(asr.Event{
				Type:  asr.EventError,
				Logid: s.logid,
				Error: &asr.Error{
					Code:      int(f.errorCode),
					Message:   extractErrorMessage(f.payload),
					RequestID: s.requestID,
					Logid:     s.logid,
				},
			})
			return
		default:
			s.logger.Debug("doubao unknown frame", "type", f.messageType)
		}
	}
}

//
func (s *session) handleResultFrame(f *parsedFrame) {
	if len(f.payload) == 0 {
		return
	}
	var resp serverRespPayload
	if err := json.Unmarshal(f.payload, &resp); err != nil {
		s.logger.Warn("doubao unmarshal result", "error", err)
		return
	}

	s.mu.Lock()
	prevDefinite := s.definiteCount
	s.mu.Unlock()

	utts := resp.Result.Utterances
	newDefinite := 0
	for _, u := range utts {
		if u.Definite {
			newDefinite++
		}
	}

	for i := prevDefinite; i < newDefinite; i++ {
		s.emit(asr.Event{
			Type:  asr.EventFinal,
			Index: i + 1,
			Text:  utts[i].Text,
		})
	}

	if len(utts) > newDefinite {
		last := utts[len(utts)-1]
		s.emit(asr.Event{
			Type:  asr.EventPartial,
			Index: len(utts),
			Text:  last.Text,
		})
	}

	s.mu.Lock()
	s.definiteCount = newDefinite
	s.mu.Unlock()
}

func (s *session) emitAbnormalClose(err error) {
	if s.terminated.Load() {
		return
	}
	if websocket.IsCloseError(err, websocket.CloseNormalClosure, websocket.CloseGoingAway) {
		s.emit(asr.Event{Type: asr.EventDone, Logid: s.logid})
		return
	}
	s.emit(asr.Event{
		Type:  asr.EventError,
		Logid: s.logid,
		Error: &asr.Error{
			Code:      0,
			Message:   "doubao connection lost: " + err.Error(),
			RequestID: s.requestID,
			Logid:     s.logid,
		},
	})
}

var _ asr.Session = (*session)(nil)

var _ = uuid.UUID{}
