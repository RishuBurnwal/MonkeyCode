package lifecycle

import (
	"context"

	"github.com/google/uuid"
)

type State interface {
	~string
}

type Hook[I comparable, S State, M any] interface {
	Name() string
	Priority() int
	Async() bool
	OnStateChange(ctx context.Context, id I, from, to S, metadata M) error
}

type TaskMetadata struct {
	TaskID uuid.UUID `json:"task_id"`
	UserID uuid.UUID `json:"user_id"`
	Error  string    `json:"error,omitempty"`
}

type VMState string

const (
	VMStatePending   VMState = "pending"
	VMStateCreating  VMState = "creating"
	VMStateRunning   VMState = "running"
	VMStateFailed    VMState = "failed"
	VMStateSucceeded VMState = "succeeded"
	VMStateRecycled  VMState = "recycled"
)

type VMMetadata struct {
	VMID   string     `json:"vm_id"`
	TaskID *uuid.UUID `json:"task_id"`
	UserID uuid.UUID  `json:"user_id"`
	Region string     `json:"region,omitempty"`
}
