package usecase

import (
	"context"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/biz/setting/repo"
	"github.com/chaitin/MonkeyCode/backend/biz/soul"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
)

type agentSettingsUsecase struct {
	repo      *repo.AgentSettingsRepo
	modelRepo domain.ModelRepo
}

func NewAgentSettingsUsecase(i *do.Injector) (domain.AgentSettingsUsecase, error) {
	return &agentSettingsUsecase{
		repo:      do.MustInvoke[*repo.AgentSettingsRepo](i),
		modelRepo: do.MustInvoke[domain.ModelRepo](i),
	}, nil
}

func (u *agentSettingsUsecase) Get(ctx context.Context, uid uuid.UUID) (*domain.AgentSettings, error) {
	user, err := u.repo.Get(ctx, uid)
	if err != nil {
		return nil, errcode.ErrDatabaseQuery.Wrap(err)
	}
	return agentSettingsFromUser(user), nil
}

func (u *agentSettingsUsecase) Update(ctx context.Context, uid uuid.UUID, req *domain.UpdateAgentSettingsReq) (*domain.AgentSettings, error) {
	if req == nil {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("missing request body"))
	}

	prompt := req.SystemPrompt
	if strings.TrimSpace(prompt) == "" {
		prompt = ""
	}
	if len(prompt) > domain.MaxSystemPromptLength {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("system prompt exceeds %d characters", domain.MaxSystemPromptLength))
	}

	var fallbackID uuid.UUID
	if id := strings.TrimSpace(req.FallbackModelID); id != "" {
		parsed, err := uuid.Parse(id)
		if err != nil {
			return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("invalid fallback model id"))
		}
		model, err := u.modelRepo.Get(ctx, uid, parsed)
		if err != nil {
			return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("fallback model not found"))
		}
		// A fallback runs with the owning user's provider credentials, so only
		// models that user owns may be selected. Shared/team models are rejected.
		if model.UserID != uid {
			return nil, errcode.ErrForbidden.Wrap(fmt.Errorf("fallback model must be your own model"))
		}
		fallbackID = parsed
	}
	if req.FallbackEnabled && fallbackID == uuid.Nil {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("fallback model is required when fallback is enabled"))
	}

	if err := u.repo.Update(ctx, uid, req.FallbackEnabled, fallbackID, prompt); err != nil {
		return nil, errcode.ErrDatabaseOperation.Wrap(err)
	}
	user, err := u.repo.Get(ctx, uid)
	if err != nil {
		return nil, errcode.ErrDatabaseQuery.Wrap(err)
	}
	return agentSettingsFromUser(user), nil
}

func agentSettingsFromUser(user *db.User) *domain.AgentSettings {
	settings := &domain.AgentSettings{
		FallbackEnabled:     user.AgentFallbackEnabled,
		SystemPrompt:        user.SystemPrompt,
		DefaultSystemPrompt: soul.Build(""),
	}
	if user.AgentFallbackModelID != uuid.Nil {
		settings.FallbackModelID = user.AgentFallbackModelID.String()
	}
	return settings
}
