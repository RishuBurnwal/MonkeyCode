package domain

import (
	"context"
	"time"

	"github.com/GoYoko/web"
	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
)

type GitIdentityUsecase interface {
	List(ctx context.Context, uid uuid.UUID) ([]*GitIdentity, error)
	Get(ctx context.Context, uid uuid.UUID, id uuid.UUID, flush bool, page, size int, keyword string) (*GitIdentity, error)
	Add(ctx context.Context, uid uuid.UUID, req *AddGitIdentityReq) (*GitIdentity, error)
	Update(ctx context.Context, uid uuid.UUID, req *UpdateGitIdentityReq) error
	Delete(ctx context.Context, uid uuid.UUID, id uuid.UUID) error
	ListBranches(ctx context.Context, uid uuid.UUID, identityID uuid.UUID, repoFullName string, page, perPage int) ([]*Branch, error)
}

type GitIdentityRepo interface {
	Get(ctx context.Context, id uuid.UUID) (*db.GitIdentity, error)
	GetByUserID(ctx context.Context, uid uuid.UUID, id uuid.UUID) (*db.GitIdentity, error)
	List(ctx context.Context, uid uuid.UUID) ([]*db.GitIdentity, error)
	Create(ctx context.Context, uid uuid.UUID, req *AddGitIdentityReq) (*db.GitIdentity, error)
	Update(ctx context.Context, uid uuid.UUID, id uuid.UUID, req *UpdateGitIdentityReq) error
	Delete(ctx context.Context, uid uuid.UUID, id uuid.UUID) error
	CountProjectsByGitIdentityID(ctx context.Context, id uuid.UUID) (int, error)
}

type AuthRepository struct {
	FullName    string `json:"full_name"`
	URL         string `json:"url"`
	Description string `json:"description"`
}

type GitIdentity struct {
	ID                     uuid.UUID          `json:"id"`
	Platform               consts.GitPlatform `json:"platform"`
	BaseURL                string             `json:"base_url"`
	AccessToken            string             `json:"access_token"`
	Username               string             `json:"username"`
	Email                  string             `json:"email"`
	Remark                 string             `json:"remark"`
	OrganizationID         string             `json:"organization_id,omitempty"`
	IsInstallationApp      bool               `json:"is_installation_app"`
	AuthorizedRepositories []AuthRepository   `json:"authorized_repositories"`
	RepoPageInfo           *web.PageInfo      `json:"repo_page_info,omitempty"`
	CreatedAt              time.Time          `json:"created_at"`
}

func (g *GitIdentity) From(src *db.GitIdentity) *GitIdentity {
	if src == nil {
		return g
	}
	g.ID = src.ID
	g.Platform = src.Platform
	g.BaseURL = src.BaseURL
	g.AccessToken = src.AccessToken
	g.Username = src.Username
	g.Email = src.Email
	g.Remark = src.Remark
	g.OrganizationID = src.OrganizationID
	g.CreatedAt = src.CreatedAt
	g.IsInstallationApp = src.InstallationID != 0
	return g
}

type AddGitIdentityReq struct {
	Platform       consts.GitPlatform `json:"platform" validate:"required"`
	BaseURL        string             `json:"base_url" validate:"required"`
	AccessToken    string             `json:"access_token" validate:"required"`
	Username       string             `json:"username" validate:"required"`
	Email          string             `json:"email" validate:"required"`
	Remark         string             `json:"remark,omitempty"`
	OrganizationID string             `json:"organization_id,omitempty"`
}

type UpdateGitIdentityReq struct {
	ID                uuid.UUID           `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Platform          *consts.GitPlatform `json:"platform,omitempty"`
	BaseURL           *string             `json:"base_url,omitempty"`
	AccessToken       *string             `json:"access_token,omitempty"`
	Username          *string             `json:"username,omitempty"`
	Email             *string             `json:"email,omitempty"`
	Remark            *string             `json:"remark,omitempty"`
	OrganizationID    *string             `json:"organization_id,omitempty"`
	OAuthRefreshToken *string             `json:"-"`
	OAuthExpiresAt    *time.Time          `json:"-"`
}

type GetGitIdentityReq struct {
	ID      uuid.UUID `param:"id" validate:"required"`
	Flush   bool      `query:"flush"`
	Page    int       `query:"page"`
	Size    int       `query:"size"`
	Keyword string    `query:"keyword"`
}

type DeleteGitIdentityReq struct {
	ID uuid.UUID `param:"id" validate:"required"`
}

type ListBranchesReq struct {
	IdentityID          uuid.UUID `param:"identity_id" validate:"required" json:"-" swaggerignore:"true"`
	EscapedRepoFullName string    `param:"escaped_repo_full_name" validate:"required" json:"-" swaggerignore:"true"`
	Page                int       `query:"page" json:"-"`
	PerPage             int       `query:"per_page" json:"-"`
}

type Branch struct {
	Name string `json:"name"`
}
