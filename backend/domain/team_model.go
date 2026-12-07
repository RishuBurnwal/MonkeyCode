package domain

import (
	"context"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/pkg/cvt"
)

type TeamModelUsecase interface {
	Add(ctx context.Context, teamUser *TeamUser, req *AddTeamModelReq) (*TeamModel, error)
	List(ctx context.Context, teamUser *TeamUser) (*ListTeamModelsResp, error)
	Update(ctx context.Context, teamUser *TeamUser, req *UpdateTeamModelReq) (*TeamModel, error)
	Delete(ctx context.Context, teamUser *TeamUser, req *DeleteTeamModelReq) error
	Check(ctx context.Context, teamUser *TeamUser, id uuid.UUID) (*CheckModelResp, error)
	CheckByConfig(ctx context.Context, req *CheckByConfigReq) (*CheckModelResp, error)
}

type TeamModelRepo interface {
	List(ctx context.Context, teamID uuid.UUID) ([]*db.Model, error)
	Get(ctx context.Context, teamID, modelID uuid.UUID) (*db.Model, error)
	Create(ctx context.Context, teamID, userID uuid.UUID, req *AddTeamModelReq) (*db.Model, error)
	Update(ctx context.Context, teamID uuid.UUID, req *UpdateTeamModelReq) (*db.Model, error)
	Delete(ctx context.Context, teamID, modelID uuid.UUID) error
	UpdateCheckResult(ctx context.Context, id uuid.UUID, success bool, errMsg string) error
}

type TeamModel struct {
	ID               uuid.UUID            `json:"id"`
	Provider         string               `json:"provider"`
	APIKey           string               `json:"api_key"`
	BaseURL          string               `json:"base_url"`
	Model            string               `json:"model"`
	Remark           string               `json:"remark,omitempty"`
	Temperature      float64              `json:"temperature"`
	InterfaceType    consts.InterfaceType `json:"interface_type"`
	CreatedAt        int64                `json:"created_at"`
	UpdatedAt        int64                `json:"updated_at"`
	Groups           []*TeamGroup         `json:"groups"`
	LastCheckAt      int64                `json:"last_check_at"`
	LastCheckSuccess bool                 `json:"last_check_success"`
	LastCheckError   string               `json:"last_check_error"`
	SupportImage     bool                 `json:"support_image"`
	IsHidden         bool                 `json:"is_hidden"`
}

func (t *TeamModel) From(src *db.Model) *TeamModel {
	if src == nil {
		return t
	}

	t.ID = src.ID
	t.Provider = src.Provider
	t.BaseURL = src.BaseURL
	t.Model = src.Model
	t.Remark = src.Remark
	t.Temperature = src.Temperature
	t.Groups = cvt.Iter(src.Edges.Groups, func(_ int, g *db.TeamGroup) *TeamGroup {
		return cvt.From(g, &TeamGroup{})
	})
	t.InterfaceType = consts.InterfaceType(src.InterfaceType)
	t.LastCheckSuccess = src.LastCheckSuccess
	t.LastCheckError = src.LastCheckError
	t.SupportImage = src.SupportImage
	t.IsHidden = src.IsHidden
	t.CreatedAt = src.CreatedAt.Unix()
	t.UpdatedAt = src.UpdatedAt.Unix()
	t.LastCheckAt = src.LastCheckAt.Unix()
	return t
}

type AddTeamModelReq struct {
	Provider      string               `json:"provider" validate:"required"`
	APIKey        string               `json:"api_key" validate:"required"`
	BaseURL       string               `json:"base_url" validate:"required"`
	Model         string               `json:"model" validate:"required"`
	Remark        string               `json:"remark,omitempty"`
	Temperature   float64              `json:"temperature"`
	GroupIDs      []uuid.UUID          `json:"group_ids" validate:"omitempty"`
	InterfaceType consts.InterfaceType `json:"interface_type" validate:"required,oneof=openai_chat openai_responses anthropic"`
	SupportImage  *bool                `json:"support_image"`
}

type ListTeamModelsResp struct {
	Models []*TeamModel `json:"models"`
}

type UpdateTeamModelReq struct {
	ModelID       uuid.UUID            `param:"model_id" validate:"required" json:"-" swaggerignore:"true"`
	Provider      string               `json:"provider" validate:"omitempty"`
	APIKey        string               `json:"api_key" validate:"omitempty"`
	BaseURL       string               `json:"base_url" validate:"omitempty"`
	Model         string               `json:"model" validate:"omitempty"`
	Remark        *string              `json:"remark,omitempty" validate:"omitempty"`
	Temperature   float64              `json:"temperature" validate:"omitempty"`
	GroupIDs      []uuid.UUID          `json:"group_ids" validate:"omitempty"`
	InterfaceType consts.InterfaceType `json:"interface_type" validate:"omitempty,oneof=openai_chat openai_responses anthropic"`
	SupportImage  *bool                `json:"support_image,omitempty"`
}

type DeleteTeamModelReq struct {
	ModelID uuid.UUID `param:"model_id" validate:"required" json:"-" swaggerignore:"true"`
}

type GroupModelListReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	CursorReq
}

type GroupModelListResp struct {
	Models []*Model   `json:"models"`
	Page   *db.Cursor `json:"page"`
}

type TeamGroupModel struct {
	GroupID   uuid.UUID `json:"group_id"`
	CreatedAt int64     `json:"created_at"`
	Model     *Model    `json:"model,omitempty"`
}

func (t *TeamGroupModel) From(src *db.TeamGroupModel) *TeamGroupModel {
	if src == nil {
		return t
	}

	t.GroupID = src.GroupID
	t.CreatedAt = src.CreatedAt.Unix()
	if src.Edges.Model != nil {
		t.Model = cvt.From(src.Edges.Model, &Model{})
	}
	return t
}

type AddGroupModelReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	ModelID uuid.UUID `param:"model_id" validate:"required" json:"-" swaggerignore:"true"`
}

type DeleteGroupModelReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	ModelID uuid.UUID `param:"model_id" validate:"required" json:"-" swaggerignore:"true"`
}
