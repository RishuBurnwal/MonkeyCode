package domain

import (
	"context"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/db"
)

type TeamSkill struct {
	ID              uuid.UUID       `json:"id"`
	Name            string          `json:"name"`
	Description     string          `json:"description"`
	Tags            []string        `json:"tags"`
	Categories      []string        `json:"categories,omitempty"`
	Content         string          `json:"content"`
	ActiveVersion   string          `json:"active_version,omitempty"`
	S3Key           string          `json:"s3_key,omitempty"`
	IsForceDelivery bool            `json:"is_force_delivery"`
	Enabled         bool            `json:"enabled"`
	SkillMDPath     string          `json:"skill_md_path,omitempty"`
	SourceType      string          `json:"source_type,omitempty"`
	SourceLabel     string          `json:"source_label,omitempty"`
	Groups          []SkillGroupRef `json:"groups"`
	CreatedAt       int64           `json:"created_at"`
	UpdatedAt       int64           `json:"updated_at"`
}

type TeamSkillUsecase interface {
	List(ctx context.Context, teamUser *TeamUser) (*ListTeamSkillsResp, error)
	Add(ctx context.Context, teamUser *TeamUser, req *AddTeamSkillReq) (*TeamSkill, error)
	AddPackage(ctx context.Context, teamUser *TeamUser, req *AddTeamSkillPackageReq) (*TeamSkill, error)
	Update(ctx context.Context, teamUser *TeamUser, req *UpdateTeamSkillReq) (*TeamSkill, error)
	Delete(ctx context.Context, teamUser *TeamUser, req *DeleteTeamSkillReq) error
}

type TeamSkillRepo interface {
	List(ctx context.Context, teamID uuid.UUID) ([]*db.AgentSkill, error)
	GetSkill(ctx context.Context, teamID, skillID uuid.UUID) (*db.AgentSkill, error)
	GetBareRepoID(ctx context.Context, teamID uuid.UUID) (uuid.UUID, error)
	UpsertSkill(ctx context.Context, teamID, repoID, userID uuid.UUID, name, description string, isForceDelivery bool, extensionPackageID string) (*db.AgentSkill, error)
	CreateVersion(ctx context.Context, skillID uuid.UUID, version, s3Key string, meta SkillVersionMeta) (*db.AgentSkillVersion, error)
	UpdateMeta(ctx context.Context, teamID, skillID uuid.UUID, name string, description *string, isForceDelivery *bool) (*db.AgentSkill, error)
	UpdateActiveVersionTags(ctx context.Context, skillID uuid.UUID, tags []string) error
	SoftDeleteSkill(ctx context.Context, teamID, skillID uuid.UUID) error
	ReplaceGroupBindings(ctx context.Context, teamID, skillID uuid.UUID, groupIDs []uuid.UUID) error
	GetActiveVersion(ctx context.Context, skillID uuid.UUID) (*db.AgentSkillVersion, error)
	NextVersionFor(ctx context.Context, skillID uuid.UUID) (string, error)
	LoadGroups(ctx context.Context, skillID uuid.UUID) ([]SkillGroupRef, error)
}

type SkillVersionMeta struct {
	Description string
	Categories  []string
	Tags        []string
	SourceType  string
	SourceLabel string
}

type AddTeamSkillReq struct {
	Name            string      `json:"name" validate:"required"`
	Description     string      `json:"description" validate:"required"`
	Tags            []string    `json:"tags" validate:"omitempty"`
	Content         string      `json:"content" validate:"required"`
	GroupIDs        []uuid.UUID `json:"group_ids" validate:"omitempty"`
	SkillMDPath     string      `json:"skill_md_path" validate:"omitempty"`
	IsForceDelivery bool        `json:"is_force_delivery,omitempty"`
	SourceType         string `json:"source_type" validate:"omitempty"`
	SourceLabel        string `json:"source_label" validate:"omitempty"`
	ExtensionPackageID string `json:"extension_package_id,omitempty" swaggerignore:"true"`
}

type AddTeamSkillPackageReq struct {
	AddTeamSkillReq
	PackageFilename string `json:"-" swaggerignore:"true"`
	PackageData     []byte `json:"-" swaggerignore:"true"`
}

type ListTeamSkillsResp struct {
	Skills []*TeamSkill `json:"skills"`
}

type UpdateTeamSkillReq struct {
	SkillID         uuid.UUID   `param:"skill_id" validate:"required" json:"-" swaggerignore:"true"`
	Name            string      `json:"name" validate:"omitempty"`
	Description     *string     `json:"description" validate:"omitempty"`
	Tags            []string    `json:"tags" validate:"omitempty"`
	Content         string      `json:"content" validate:"omitempty"`
	GroupIDs        []uuid.UUID `json:"group_ids" validate:"omitempty"`
	SkillMDPath     *string     `json:"skill_md_path,omitempty" validate:"omitempty"`
	IsForceDelivery *bool       `json:"is_force_delivery,omitempty"`
	SourceType      *string     `json:"source_type,omitempty" validate:"omitempty"`
	SourceLabel     *string     `json:"source_label,omitempty" validate:"omitempty"`
}

type DeleteTeamSkillReq struct {
	SkillID uuid.UUID `param:"skill_id" validate:"required" json:"-" swaggerignore:"true"`
}
