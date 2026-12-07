package agentresource

import (
	"context"
	"fmt"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/db/agentpluginrepo"
	"github.com/chaitin/MonkeyCode/backend/db/agentskillrepo"
)

const (
	BareRepoSourceType      = "bare"
	BareRepoScopeTypeTeam   = "team"
	BareRepoScopeTypeGlobal = "global"
)

func teamBareRepoName(teamID uuid.UUID) string {
	return fmt.Sprintf("team-%s", teamID.String())
}

func EnsureTeamBareReposTx(ctx context.Context, tx *db.Tx, teamID, createdBy uuid.UUID) (*db.AgentSkillRepo, *db.AgentPluginRepo, error) {
	scopeID := teamID.String()

	skillRepo, err := ensureTeamBareSkillRepo(ctx, tx, teamID, scopeID, createdBy)
	if err != nil {
		return nil, nil, fmt.Errorf("ensure bare skill repo: %w", err)
	}
	pluginRepo, err := ensureTeamBarePluginRepo(ctx, tx, teamID, scopeID, createdBy)
	if err != nil {
		return nil, nil, fmt.Errorf("ensure bare plugin repo: %w", err)
	}
	return skillRepo, pluginRepo, nil
}

func ensureTeamBareSkillRepo(ctx context.Context, tx *db.Tx, teamID uuid.UUID, scopeID string, createdBy uuid.UUID) (*db.AgentSkillRepo, error) {
	existing, err := tx.AgentSkillRepo.Query().
		Where(
			agentskillrepo.ScopeTypeEQ(agentskillrepo.ScopeTypeTeam),
			agentskillrepo.ScopeIDEQ(scopeID),
			agentskillrepo.SourceTypeEQ(agentskillrepo.SourceTypeBare),
			agentskillrepo.IsDeletedEQ(false),
		).
		First(ctx)
	if err == nil {
		return existing, nil
	}
	if !db.IsNotFound(err) {
		return nil, err
	}
	return tx.AgentSkillRepo.Create().
		SetID(uuid.New()).
		SetName(teamBareRepoName(teamID)).
		SetScopeType(agentskillrepo.ScopeTypeTeam).
		SetScopeID(scopeID).
		SetCreatedBy(createdBy).
		SetSourceType(agentskillrepo.SourceTypeBare).
		Save(ctx)
}

func ensureTeamBarePluginRepo(ctx context.Context, tx *db.Tx, teamID uuid.UUID, scopeID string, createdBy uuid.UUID) (*db.AgentPluginRepo, error) {
	existing, err := tx.AgentPluginRepo.Query().
		Where(
			agentpluginrepo.ScopeTypeEQ(agentpluginrepo.ScopeTypeTeam),
			agentpluginrepo.ScopeIDEQ(scopeID),
			agentpluginrepo.SourceTypeEQ(agentpluginrepo.SourceTypeBare),
			agentpluginrepo.IsDeletedEQ(false),
		).
		First(ctx)
	if err == nil {
		return existing, nil
	}
	if !db.IsNotFound(err) {
		return nil, err
	}
	return tx.AgentPluginRepo.Create().
		SetID(uuid.New()).
		SetName(teamBareRepoName(teamID)).
		SetScopeType(agentpluginrepo.ScopeTypeTeam).
		SetScopeID(scopeID).
		SetCreatedBy(createdBy).
		SetSourceType(agentpluginrepo.SourceTypeBare).
		Save(ctx)
}
