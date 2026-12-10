package domain

import (
	"context"
	"time"

	"github.com/google/uuid"
)

// MaxAgentSouls caps how many souls a single user may keep.
const MaxAgentSouls = 50

// MaxAgentSoulNameLength caps the name of a soul.
const MaxAgentSoulNameLength = 64

// AgentSoul is a per-user system prompt ("agent soul").
type AgentSoul struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	Content   string    `json:"content"`
	IsSystem  bool      `json:"is_system"`
	IsDefault bool      `json:"is_default"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// AgentSouls is the collection payload returned by every soul endpoint.
type AgentSouls struct {
	Souls               []AgentSoul `json:"souls"`
	DefaultSystemPrompt string      `json:"default_system_prompt"`
	MaxLength           int         `json:"max_length"`
}

// CreateAgentSoulReq creates a new soul. New souls are never active by default.
type CreateAgentSoulReq struct {
	Name    string `json:"name"`
	Content string `json:"content"`
}

// UpdateAgentSoulReq edits an existing (non-system) soul.
type UpdateAgentSoulReq struct {
	ID      uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Name    string    `json:"name"`
	Content string    `json:"content"`
}

// AgentSoulIDReq addresses a single soul by id.
type AgentSoulIDReq struct {
	ID uuid.UUID `param:"id" validate:"required"`
}

// AgentSoulUsecase manages a user's agent souls.
type AgentSoulUsecase interface {
	List(ctx context.Context, uid uuid.UUID) (*AgentSouls, error)
	Create(ctx context.Context, uid uuid.UUID, req *CreateAgentSoulReq) (*AgentSouls, error)
	Update(ctx context.Context, uid uuid.UUID, id uuid.UUID, req *UpdateAgentSoulReq) (*AgentSouls, error)
	Delete(ctx context.Context, uid uuid.UUID, id uuid.UUID) (*AgentSouls, error)
	Activate(ctx context.Context, uid uuid.UUID, id uuid.UUID) (*AgentSouls, error)
	// ActiveContent returns the content of the user's active non-system soul, or
	// "" when the built-in prompt should be used instead.
	ActiveContent(ctx context.Context, uid uuid.UUID) (string, error)
}

// AdminPanel exposes the self-hosted manager console location and the seeded
// default admin credentials so the console can show them.
type AdminPanel struct {
	Edition       string `json:"edition"`
	ManagerPath   string `json:"manager_path"`
	AdminEmail    string `json:"admin_email"`
	AdminPassword string `json:"admin_password"`
}

// AdminPanelUsecase reads the manager console information.
type AdminPanelUsecase interface {
	Get(ctx context.Context) (*AdminPanel, error)
}
