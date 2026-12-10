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

type agentSoulUsecase struct {
	repo *repo.AgentSoulRepo
}

func NewAgentSoulUsecase(i *do.Injector) (domain.AgentSoulUsecase, error) {
	return &agentSoulUsecase{repo: do.MustInvoke[*repo.AgentSoulRepo](i)}, nil
}

func (u *agentSoulUsecase) List(ctx context.Context, uid uuid.UUID) (*domain.AgentSouls, error) {
	if _, err := u.repo.EnsureSystem(ctx, uid, soul.DefaultSystemPrompt); err != nil {
		return nil, errcode.ErrDatabaseOperation.Wrap(err)
	}
	return u.snapshot(ctx, uid)
}

func (u *agentSoulUsecase) Create(ctx context.Context, uid uuid.UUID, req *domain.CreateAgentSoulReq) (*domain.AgentSouls, error) {
	if req == nil {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("missing request body"))
	}
	name, content, err := validateSoul(req.Name, req.Content)
	if err != nil {
		return nil, err
	}
	count, err := u.repo.Count(ctx, uid)
	if err != nil {
		return nil, errcode.ErrDatabaseQuery.Wrap(err)
	}
	if count >= domain.MaxAgentSouls {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("at most %d souls are allowed", domain.MaxAgentSouls))
	}
	if _, err := u.repo.Create(ctx, uid, name, content); err != nil {
		return nil, errcode.ErrDatabaseOperation.Wrap(err)
	}
	return u.snapshot(ctx, uid)
}

func (u *agentSoulUsecase) Update(ctx context.Context, uid, id uuid.UUID, req *domain.UpdateAgentSoulReq) (*domain.AgentSouls, error) {
	if req == nil {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("missing request body"))
	}
	current, err := u.loadOwned(ctx, uid, id)
	if err != nil {
		return nil, err
	}
	if current.IsSystem {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("the built-in soul cannot be edited"))
	}
	name, content, err := validateSoul(req.Name, req.Content)
	if err != nil {
		return nil, err
	}
	if _, err := u.repo.Update(ctx, uid, id, name, content); err != nil {
		return nil, errcode.ErrDatabaseOperation.Wrap(err)
	}
	return u.snapshot(ctx, uid)
}

func (u *agentSoulUsecase) Delete(ctx context.Context, uid, id uuid.UUID) (*domain.AgentSouls, error) {
	current, err := u.loadOwned(ctx, uid, id)
	if err != nil {
		return nil, err
	}
	if current.IsSystem {
		return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("the built-in soul cannot be deleted"))
	}
	if err := u.repo.Delete(ctx, uid, id); err != nil {
		return nil, errcode.ErrDatabaseOperation.Wrap(err)
	}
	return u.snapshot(ctx, uid)
}

func (u *agentSoulUsecase) Activate(ctx context.Context, uid, id uuid.UUID) (*domain.AgentSouls, error) {
	if _, err := u.loadOwned(ctx, uid, id); err != nil {
		return nil, err
	}
	if err := u.repo.Activate(ctx, uid, id); err != nil {
		return nil, errcode.ErrDatabaseOperation.Wrap(err)
	}
	return u.snapshot(ctx, uid)
}

func (u *agentSoulUsecase) ActiveContent(ctx context.Context, uid uuid.UUID) (string, error) {
	s, err := u.repo.Default(ctx, uid)
	if err != nil {
		return "", err
	}
	if s == nil || s.IsSystem {
		return "", nil
	}
	return strings.TrimSpace(s.Content), nil
}

func (u *agentSoulUsecase) loadOwned(ctx context.Context, uid, id uuid.UUID) (*db.AgentSoul, error) {
	s, err := u.repo.Get(ctx, uid, id)
	if err != nil {
		if db.IsNotFound(err) {
			return nil, errcode.ErrInvalidParameter.Wrap(fmt.Errorf("soul not found"))
		}
		return nil, errcode.ErrDatabaseQuery.Wrap(err)
	}
	return s, nil
}

func (u *agentSoulUsecase) snapshot(ctx context.Context, uid uuid.UUID) (*domain.AgentSouls, error) {
	souls, err := u.repo.List(ctx, uid)
	if err != nil {
		return nil, errcode.ErrDatabaseQuery.Wrap(err)
	}
	out := &domain.AgentSouls{
		Souls:               make([]domain.AgentSoul, 0, len(souls)),
		DefaultSystemPrompt: soul.Build(""),
		MaxLength:           domain.MaxSystemPromptLength,
	}
	for _, s := range souls {
		out.Souls = append(out.Souls, domain.AgentSoul{
			ID:        s.ID,
			Name:      s.Name,
			Content:   s.Content,
			IsSystem:  s.IsSystem,
			IsDefault: s.IsDefault,
			CreatedAt: s.CreatedAt,
			UpdatedAt: s.UpdatedAt,
		})
	}
	return out, nil
}

func validateSoul(name, content string) (string, string, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return "", "", errcode.ErrInvalidParameter.Wrap(fmt.Errorf("soul name is required"))
	}
	if len([]rune(name)) > domain.MaxAgentSoulNameLength {
		return "", "", errcode.ErrInvalidParameter.Wrap(fmt.Errorf("soul name exceeds %d characters", domain.MaxAgentSoulNameLength))
	}
	if len(content) > domain.MaxSystemPromptLength {
		return "", "", errcode.ErrInvalidParameter.Wrap(fmt.Errorf("soul content exceeds %d characters", domain.MaxSystemPromptLength))
	}
	return name, content, nil
}
