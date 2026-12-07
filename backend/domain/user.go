package domain

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/pkg/cvt"
)

type UserUsecase interface {
	Get(ctx context.Context, uid uuid.UUID) (*User, error)
	Update(ctx context.Context, uid uuid.UUID, avatarURL string, req UpdateUserReq) (*User, error)
	GetUserWithTeams(ctx context.Context, userID uuid.UUID) (*TeamUserInfo, error)
	PasswordLogin(ctx context.Context, req *TeamLoginReq) (*User, error)
	ChangePassword(ctx context.Context, userID uuid.UUID, req *ChangePasswordReq, isReset bool) error
	SendResetPasswordEmail(ctx context.Context, req *ResetUserPasswordEmailReq) error
	GetUserByEmail(ctx context.Context, emails []string) ([]*User, error)
	SendBindEmailVerification(ctx context.Context, userID uuid.UUID, req *SendBindEmailVerificationReq) error
	VerifyBindEmail(ctx context.Context, token string) error
}

type UserRepo interface {
	Get(ctx context.Context, uid uuid.UUID) (*db.User, error)
	Update(ctx context.Context, uid uuid.UUID, name, avatarURL string) error
	GetUserWithTeams(ctx context.Context, uid uuid.UUID) (*db.User, error)
	WechatMPBound(ctx context.Context, uid uuid.UUID) (bool, error)
	PasswordLogin(ctx context.Context, req *TeamLoginReq) (*db.User, error)
	ChangePassword(ctx context.Context, uid uuid.UUID, currentPassword, newPassword string, isReset bool) error
	GetUserByEmail(ctx context.Context, emails []string) ([]*db.User, error)
	SetEmail(ctx context.Context, userID uuid.UUID, email string) error
}

type OAuthLoginUser struct {
	Provider   consts.UserPlatform
	IdentityID string
	Email      string
	Username   string
	Name       string
	AvatarURL  string
}

type OAuthLoginRepo interface {
	FindUserByOAuthIdentity(ctx context.Context, platform consts.UserPlatform, identityID string) (*db.User, error)
	FindIndividualByEmail(ctx context.Context, email string) (*db.User, error)
	CreateIndividualWithIdentity(ctx context.Context, external *OAuthLoginUser) (*db.User, error)
	BindOAuthIdentity(ctx context.Context, userID uuid.UUID, external *OAuthLoginUser) error
	UpdateOAuthIdentity(ctx context.Context, external *OAuthLoginUser) error
}

type OAuthLoginUsecase interface {
	StartOAuthLogin(ctx context.Context, provider string, redirectURL string) (string, error)
	HandleOAuthCallback(ctx context.Context, provider string, code string, state string) (*OAuthLoginCallbackResp, error)
}

type OAuthLoginCallbackResp struct {
	User        *User
	RedirectURL string
}

type OAuthLoginResp struct {
	AuthURL string `json:"auth_url"`
}

type OAuthLoginReq struct {
	Provider    string `param:"provider" validate:"required" swaggerignore:"true"`
	RedirectURL string `query:"redirect_url"`
}

type OAuthCallbackReq struct {
	Provider string `param:"provider" validate:"required" swaggerignore:"true"`
	Code     string `query:"code" validate:"required"`
	State    string `query:"state" validate:"required"`
}

type UserActiveRepo interface {
	RecordActiveIP(ctx context.Context, key string, ip string) error
	RecordActiveRecord(ctx context.Context, key consts.RedisKey, field string, score time.Time) error
	GetActiveRecord(ctx context.Context, key consts.RedisKey, userID string) (time.Time, error)
}

type User struct {
	ID            uuid.UUID         `json:"id"`
	Name          string            `json:"name"`
	AvatarURL     string            `json:"avatar_url"`
	Email         string            `json:"email"`
	Role          consts.UserRole   `json:"role"`
	Status        consts.UserStatus `json:"status"`
	IsBlocked     bool              `json:"is_blocked"`
	Token         string            `json:"token,omitempty"`
	WechatMPBound bool              `json:"wechat_mp_bound"`
	Identities    []*UserIdentity   `json:"identities"`
	Team          *Team             `json:"team,omitempty"`
	HasPassword   bool              `json:"has_password"`
}

type SubscriptionResp struct {
	Plan      string     `json:"plan"`
	Source    string     `json:"source,omitempty"`
	ExpiresAt *time.Time `json:"expires_at,omitempty"`
	AutoRenew bool       `json:"auto_renew"`
}

func (u *User) From(src *db.User) *User {
	if src == nil {
		return u
	}

	u.ID = src.ID
	u.Name = src.Name
	u.AvatarURL = src.AvatarURL
	u.Email = src.Email
	u.Role = src.Role
	u.Status = src.Status
	u.IsBlocked = src.IsBlocked
	u.HasPassword = src.Password != ""
	u.Identities = cvt.Iter(src.Edges.Identities, func(_ int, i *db.UserIdentity) *UserIdentity {
		return cvt.From(i, &UserIdentity{})
	})
	if teams := src.Edges.Teams; len(teams) > 0 {
		u.Team = cvt.From(teams[0], &Team{})
	}
	return u
}

type UserIdentity struct {
	ID         uuid.UUID           `json:"id"`
	AvatarURL  string              `json:"avatar_url"`
	Username   string              `json:"username"`
	IdentityID string              `json:"identity_id"`
	Platform   consts.UserPlatform `json:"platform"`
	Email      string              `json:"email"`
}

func (i *UserIdentity) From(src *db.UserIdentity) *UserIdentity {
	if src == nil {
		return i
	}

	i.ID = src.ID
	i.AvatarURL = src.AvatarURL
	i.Username = src.Username
	i.Platform = src.Platform
	i.Email = src.Email
	i.IdentityID = src.IdentityID

	return i
}

type TeamUserInfo struct {
	User  *User         `json:"user"`
	Teams []*TeamMember `json:"teams"`
}

func (t *TeamUserInfo) From(src *db.User) *TeamUserInfo {
	if src == nil {
		return t
	}
	t.User = cvt.From(src, &User{})
	t.Teams = cvt.Iter(src.Edges.TeamMembers, func(_ int, team *db.TeamMember) *TeamMember {
		return cvt.From(team, &TeamMember{})
	})
	return t
}

type TeamUserLoginResp struct {
	TeamUserInfo
}

type UpdateUserReq struct {
	Name      string `json:"name,omitempty" form:"name"`
	AvatarURL string `json:"avatar_url,omitempty" form:"avatar_url"`
}

type UpdateUserResp struct {
	User    *User  `json:"user"`
	Message string `json:"message"`
	Success bool   `json:"success"`
}

type GetAccountInfoReq struct {
	Token string `param:"token" validate:"required"`
}

type ResetUserPasswordReq struct {
	NewPassword string `json:"new_password" validate:"required"`
	Token       string `json:"token" validate:"required"`
}

func (r *ResetUserPasswordReq) Validate() error {
	if len(r.NewPassword) < 8 || len(r.NewPassword) > 32 {
		return errcode.ErrPasswordLength
	}
	return nil
}

type ResetUserPasswordEmailReq struct {
	Emails       []string `json:"emails" validate:"required"`
	CaptchaToken string   `json:"captcha_token"`
}

func (r *ResetUserPasswordEmailReq) Validate() error {
	if len(r.Emails) == 0 {
		return errcode.ErrEmailRequired
	}
	for _, email := range r.Emails {
		if strings.TrimSpace(email) == "" {
			return errcode.ErrEmailRequired
		}
	}
	return nil
}

type TeamMembersResp []*User

type UserMemberListReq struct{}

type ActivateReq struct {
	InviteCode string `json:"invite_code" validate:"required"`
	InviterID  string `json:"inviter_id,omitempty"`
}

type CursorReq struct {
	Cursor string `query:"cursor"`
	Limit  int    `query:"limit"`
}

type SendBindEmailVerificationReq struct {
	Email string `json:"email" validate:"required,email"`
}

type VerifyBindEmailReq struct {
	Token string `query:"token" validate:"required"`
}
