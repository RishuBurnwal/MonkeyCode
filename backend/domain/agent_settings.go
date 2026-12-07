package domain

import (
	"context"

	"github.com/google/uuid"
)

// MaxSystemPromptLength caps the custom system prompt size so a single user
// cannot store an unbounded blob on the users row.
const MaxSystemPromptLength = 20000

// AgentSettingsUsecase reads and writes per-user agent settings.
type AgentSettingsUsecase interface {
	Get(ctx context.Context, uid uuid.UUID) (*AgentSettings, error)
	Update(ctx context.Context, uid uuid.UUID, req *UpdateAgentSettingsReq) (*AgentSettings, error)
}

// AgentSettings is the per-user agent configuration exposed to the console.
type AgentSettings struct {
	FallbackEnabled     bool   `json:"fallback_enabled"`
	FallbackModelID     string `json:"fallback_model_id,omitempty"`
	SystemPrompt        string `json:"system_prompt"`
	DefaultSystemPrompt string `json:"default_system_prompt,omitempty"`
}

// UpdateAgentSettingsReq is the payload for updating agent settings.
type UpdateAgentSettingsReq struct {
	FallbackEnabled bool   `json:"fallback_enabled"`
	FallbackModelID string `json:"fallback_model_id"`
	SystemPrompt    string `json:"system_prompt"`
}
