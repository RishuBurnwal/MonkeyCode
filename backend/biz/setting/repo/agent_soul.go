package repo

import (
	"context"

	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/db/agentsoul"
	"github.com/chaitin/MonkeyCode/backend/pkg/entx"
)

// AgentSoulRepo persists a user's agent souls.
type AgentSoulRepo struct {
	client *db.Client
}

func NewAgentSoulRepo(i *do.Injector) (*AgentSoulRepo, error) {
	return &AgentSoulRepo{client: do.MustInvoke[*db.Client](i)}, nil
}

// List returns every soul owned by the user, oldest first.
func (r *AgentSoulRepo) List(ctx context.Context, uid uuid.UUID) ([]*db.AgentSoul, error) {
	return r.client.AgentSoul.Query().
		Where(agentsoul.UserIDEQ(uid)).
		Order(db.Asc(agentsoul.FieldCreatedAt)).
		All(ctx)
}

// Get returns one soul owned by the user.
func (r *AgentSoulRepo) Get(ctx context.Context, uid, id uuid.UUID) (*db.AgentSoul, error) {
	return r.client.AgentSoul.Query().
		Where(agentsoul.IDEQ(id), agentsoul.UserIDEQ(uid)).
		Only(ctx)
}

// Count returns how many souls the user owns.
func (r *AgentSoulRepo) Count(ctx context.Context, uid uuid.UUID) (int, error) {
	return r.client.AgentSoul.Query().Where(agentsoul.UserIDEQ(uid)).Count(ctx)
}

// Default returns the user's active soul, or nil when none is set.
func (r *AgentSoulRepo) Default(ctx context.Context, uid uuid.UUID) (*db.AgentSoul, error) {
	soul, err := r.client.AgentSoul.Query().
		Where(agentsoul.UserIDEQ(uid), agentsoul.IsDefaultEQ(true)).
		First(ctx)
	if err != nil {
		if db.IsNotFound(err) {
			return nil, nil
		}
		return nil, err
	}
	return soul, nil
}

// EnsureSystem creates the built-in soul for the user if it is missing and, when
// the user has no active soul, makes it the active one.
func (r *AgentSoulRepo) EnsureSystem(ctx context.Context, uid uuid.UUID, content string) (*db.AgentSoul, error) {
	soul, err := r.client.AgentSoul.Query().
		Where(agentsoul.UserIDEQ(uid), agentsoul.IsSystemEQ(true)).
		First(ctx)
	if err == nil {
		return soul, nil
	}
	if !db.IsNotFound(err) {
		return nil, err
	}

	hasDefault, err := r.client.AgentSoul.Query().
		Where(agentsoul.UserIDEQ(uid), agentsoul.IsDefaultEQ(true)).
		Exist(ctx)
	if err != nil {
		return nil, err
	}

	return r.client.AgentSoul.Create().
		SetUserID(uid).
		SetName("MonkeyCode default").
		SetContent(content).
		SetIsSystem(true).
		SetIsDefault(!hasDefault).
		Save(ctx)
}

func (r *AgentSoulRepo) Create(ctx context.Context, uid uuid.UUID, name, content string) (*db.AgentSoul, error) {
	return r.client.AgentSoul.Create().
		SetUserID(uid).
		SetName(name).
		SetContent(content).
		Save(ctx)
}

func (r *AgentSoulRepo) Update(ctx context.Context, uid, id uuid.UUID, name, content string) (*db.AgentSoul, error) {
	return r.client.AgentSoul.UpdateOneID(id).
		Where(agentsoul.UserIDEQ(uid)).
		SetName(name).
		SetContent(content).
		Save(ctx)
}

// Delete removes a soul and, if it was the active one, activates the built-in
// soul so the user always has exactly one active soul.
func (r *AgentSoulRepo) Delete(ctx context.Context, uid, id uuid.UUID) error {
	soul, err := r.Get(ctx, uid, id)
	if err != nil {
		return err
	}
	if err := r.client.AgentSoul.DeleteOneID(soul.ID).Exec(ctx); err != nil {
		return err
	}
	if !soul.IsDefault {
		return nil
	}
	fallback, err := r.client.AgentSoul.Query().
		Where(agentsoul.UserIDEQ(uid), agentsoul.IsSystemEQ(true)).
		First(ctx)
	if err != nil {
		return nil //nolint:nilerr // no built-in soul to fall back to
	}
	return r.Activate(ctx, uid, fallback.ID)
}

// Activate makes the given soul the single active soul for the user. The
// "clear then set" order is required by the unique (user_id) WHERE is_default
// index.
func (r *AgentSoulRepo) Activate(ctx context.Context, uid, id uuid.UUID) error {
	return entx.WithTx2(ctx, r.client, func(tx *db.Tx) error {
		if _, err := tx.AgentSoul.Query().
			Where(agentsoul.IDEQ(id), agentsoul.UserIDEQ(uid)).
			Only(ctx); err != nil {
			return err
		}
		if err := tx.AgentSoul.Update().
			Where(agentsoul.UserIDEQ(uid), agentsoul.IsDefaultEQ(true)).
			SetIsDefault(false).
			Exec(ctx); err != nil {
			return err
		}
		_, err := tx.AgentSoul.UpdateOneID(id).SetIsDefault(true).Save(ctx)
		return err
	})
}
