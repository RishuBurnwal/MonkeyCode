package asr

import (
	"context"

	"github.com/google/uuid"
)

type Transcriber interface {
	NewSession(ctx context.Context, userID uuid.UUID, p Param) (Session, error)
}

type Session interface {
	SendAudio(data []byte) error

	Stop() error

	SessionID() string

	Logid() string

	Events() <-chan Event
}
