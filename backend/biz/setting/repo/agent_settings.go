package repo

import (
	"context"

	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/db"
)

// AgentSettingsRepo persists per-user agent settings on the users row.
type AgentSettingsRepo struct {
	client *db.Client
}

func NewAgentSettingsRepo(i *do.Injector) (*AgentSettingsRepo, error) {
	return &AgentSettingsRepo{client: do.MustInvoke[*db.Client](i)}, nil
}

func (r *AgentSettingsRepo) Get(ctx context.Context, uid uuid.UUID) (*db.User, error) {
	return r.client.User.Get(ctx, uid)
}

func (r *AgentSettingsRepo) Update(ctx context.Context, uid uuid.UUID, enabled bool, fallbackID uuid.UUID, systemPrompt string) error {
	update := r.client.User.UpdateOneID(uid).
		SetAgentFallbackEnabled(enabled).
		SetSystemPrompt(systemPrompt)
	if fallbackID == uuid.Nil {
		update = update.ClearAgentFallbackModelID()
	} else {
		update = update.SetAgentFallbackModelID(fallbackID)
	}
	return update.Exec(ctx)
}
