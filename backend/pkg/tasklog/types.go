package tasklog

import (
	"errors"
	"time"

	"github.com/google/uuid"
)

var (
	ErrProviderUnavailable  = errors.New("tasklog provider unavailable")
	ErrUnsupported          = errors.New("tasklog operation unsupported")
	ErrDirectionUnsupported = errors.New("tasklog paging direction unsupported")
)

type Direction string

const (
	DirectionBackward Direction = "backward"
	DirectionForward  Direction = "forward"
)

type QueryTurnsOpts struct {
	Cursor    string
	Limit     int
	Direction Direction
	Inclusive bool
}

type Entry struct {
	TaskID  uuid.UUID
	TS      time.Time
	Event   string
	Kind    string
	TurnSeq uint32
	Data    string
	MsgSeq  string
	Labels  map[string]string
}

type QueryLatestTurnResp struct {
	Entries    []Entry
	HasMore    bool
	NextCursor string
}

type TurnChunk struct {
	Data      []byte
	Event     string
	Kind      string
	Timestamp int64
	Seq       uint64
	TurnSeq   uint32
	Labels    map[string]string
}

type QueryTurnsResp struct {
	Chunks     []*TurnChunk
	HasMore    bool
	NextCursor string
}

type UserInputEntry struct {
	Timestamp int64
	Data      []byte
	TurnSeq   uint32
}

type QueryUserInputsResp struct {
	Entries    []*UserInputEntry
	HasMore    bool
	NextCursor string
}
