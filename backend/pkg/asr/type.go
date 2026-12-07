package asr

type EventType string

const (
	EventReady   EventType = "ready"
	EventPartial EventType = "partial"
	EventFinal   EventType = "final"
	EventDone    EventType = "done"
	EventError   EventType = "error"
)

type Event struct {
	Type      EventType
	Index     int
	Text      string
	Logid    string
	Error     *Error
	Timestamp int64
}

type Error struct {
	Code      int    `json:"code"`
	Message   string `json:"message"`
	RequestID string `json:"request_id,omitempty"`
	Logid     string `json:"logid,omitempty"`
}

type Param struct {
	Format     string
	Disfluency bool
	HotWords   []string
}
