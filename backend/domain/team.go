package domain

import (
	"context"
	"time"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/pkg/cvt"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/errcode"
)

type MemberManager interface {
	AddUser(ctx context.Context, teamUser *TeamUser, req *AddTeamUserReq) (*AddTeamUserResp, error)
	AddUserWithPassword(ctx context.Context, teamUser *TeamUser, req *AddTeamUserReq) (*AddTeamUserWithPasswordResp, error)
	AddAdmin(ctx context.Context, teamUser *TeamUser, req *AddTeamAdminReq) (*AddTeamAdminResp, error)
	AutoCreateOIDCMember(ctx context.Context, teamID uuid.UUID, external *OIDCExternalUser) (*User, error)
}

type TeamGroupUserUsecase interface {
	List(ctx context.Context, teamUser *TeamUser) (*ListTeamGroupsResp, error)
	Add(ctx context.Context, teamUser *TeamUser, req *AddTeamGroupReq) (*TeamGroup, error)
	ResetPassword(ctx context.Context, teamUser *TeamUser, req *ResetPasswordReq) (*TeamUserPassword, error)
	Update(ctx context.Context, req *UpdateTeamGroupReq) (*TeamGroup, error)
	Delete(ctx context.Context, teamUser *TeamUser, req *DeleteTeamGroupReq) error
	ListGroups(ctx context.Context, req *ListTeamGroupUsersReq) (*ListTeamGroupUsersResp, error)
	ModifyGroups(ctx context.Context, req *AddTeamGroupUsersReq) (*AddTeamGroupUsersResp, error)
	DeleteGroups(ctx context.Context, req *DeleteTeamGroupUserReq) error
	Login(ctx context.Context, req *TeamLoginReq) (*User, error)
	MemberList(ctx context.Context, teamUser *TeamUser, req *MemberListReq) (*MemberListResp, error)
	ChangePassword(ctx context.Context, userID uuid.UUID, req *ChangePasswordReq) error
	UpdateUser(ctx context.Context, req *UpdateTeamUserReq) (*UpdateTeamUserResp, error)
	DeleteUser(ctx context.Context, teamUser *TeamUser, req *DeleteTeamUserReq) error
}

type TeamPolicyUsecase interface {
	GetTaskVMIdlePolicy(ctx context.Context, teamUser *TeamUser) (*TeamTaskVMIdlePolicy, error)
	UpdateTaskVMIdlePolicy(ctx context.Context, teamUser *TeamUser, req *UpdateTeamTaskVMIdlePolicyReq) (*TeamTaskVMIdlePolicy, error)
}

type TeamGroupUserRepo interface {
	List(ctx context.Context, teamID uuid.UUID) ([]*db.TeamGroup, error)
	Get(ctx context.Context, groupID uuid.UUID) (*db.TeamGroup, error)
	Create(ctx context.Context, teamID uuid.UUID, req *AddTeamGroupReq) (*db.TeamGroup, error)
	ResetPassword(ctx context.Context, userID uuid.UUID, newPassword string) error
	Update(ctx context.Context, req *UpdateTeamGroupReq) (*db.TeamGroup, error)
	Delete(ctx context.Context, teamID, groupID uuid.UUID) error
	ListGroupUsers(ctx context.Context, groupID uuid.UUID) ([]*db.TeamGroupMember, error)
	ModifyGroupUsers(ctx context.Context, groupID uuid.UUID, userIDs []uuid.UUID) ([]*db.TeamGroupMember, error)
	DeleteGroupUser(ctx context.Context, groupID, userID uuid.UUID) error
	Login(ctx context.Context, req *TeamLoginReq) (*db.User, error)
	MemberList(ctx context.Context, teamID uuid.UUID, role consts.TeamMemberRole) ([]*db.TeamMember, error)
	ChangePassword(ctx context.Context, userID uuid.UUID, currentPassword, newPassword string) error
	GetTeam(ctx context.Context, teamID uuid.UUID) (*db.Team, error)
	UpdateUser(ctx context.Context, userID uuid.UUID, req *UpdateTeamUserReq) (*db.User, error)
	DeleteUser(ctx context.Context, teamID, userID uuid.UUID) error
	GetMembersByIDs(ctx context.Context, teamID uuid.UUID, userIDs []uuid.UUID) ([]*db.TeamMember, error)
	GetMember(ctx context.Context, teamID, userID uuid.UUID) (*db.TeamMember, error)
	InitTeam(ctx context.Context, email, name, password, image string) (*InitTeamResult, error)
}

type InitTeamResult struct {
	TeamID uuid.UUID
	UserID uuid.UUID
}

type TeamPolicyRepo interface {
	GetTeam(ctx context.Context, teamID uuid.UUID) (*db.Team, error)
	GetTeamByUserID(ctx context.Context, userID uuid.UUID) (*db.Team, error)
	UpdateTaskVMIdlePolicy(ctx context.Context, teamID uuid.UUID, req *UpdateTeamTaskVMIdlePolicyReq) (*db.Team, error)
	GetMember(ctx context.Context, teamID, userID uuid.UUID) (*db.TeamMember, error)
}

type Team struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

func (t *Team) From(src *db.Team) *Team {
	if src == nil {
		return t
	}
	t.ID = src.ID
	t.Name = src.Name
	return t
}

type TeamMember struct {
	TeamID   uuid.UUID             `json:"team_id"`
	UserID   uuid.UUID             `json:"user_id"`
	TeamName string                `json:"team_name"`
	TeamRole consts.TeamMemberRole `json:"team_role"`
}

func (t *TeamMember) From(src *db.TeamMember) *TeamMember {
	if src == nil {
		return t
	}
	t.TeamID = src.TeamID
	t.UserID = src.UserID
	if src.Edges.Team != nil {
		t.TeamName = src.Edges.Team.Name
	}
	t.TeamRole = src.Role
	return t
}

type TeamUser struct {
	User *User `json:"user"`
	Team *Team `json:"team"`
}

func (t *TeamUser) From(src *db.User) *TeamUser {
	if src == nil {
		return t
	}
	t.User = cvt.From(src, &User{})
	if teams := src.Edges.Teams; len(teams) > 0 {
		t.Team = cvt.From(teams[0], &Team{})
	}

	return t
}

func (t *TeamUser) GetTeamID() uuid.UUID {
	if t.Team != nil {
		return t.Team.ID
	}
	return uuid.Nil
}

type TeamGroup struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	CreatedAt int64     `json:"created_at"`
	UpdatedAt int64     `json:"updated_at"`
	Users     []*User   `json:"users,omitempty"`
}

func (t *TeamGroup) From(src *db.TeamGroup) *TeamGroup {
	if src == nil {
		return t
	}

	t.ID = src.ID
	t.Name = src.Name
	t.CreatedAt = src.CreatedAt.Unix()
	t.UpdatedAt = src.UpdatedAt.Unix()
	t.Users = cvt.Iter(src.Edges.Members, func(_ int, member *db.User) *User {
		return cvt.From(member, &User{})
	})
	return t
}

type ListTeamGroupsReq struct{}

type ListTeamGroupsResp struct {
	Groups []*TeamGroup `json:"groups"`
}

type AddTeamGroupReq struct {
	Name string `json:"name" validate:"required"`
}

type UpdateTeamGroupReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	Name    string    `json:"name" validate:"required"`
}

type DeleteTeamGroupReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
}

type ListTeamGroupUsersReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
}

type ListTeamGroupUsersResp struct {
	Users []*User `json:"users"`
}

type AddTeamGroupUsersReq struct {
	GroupID uuid.UUID   `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	UserIDs []uuid.UUID `json:"user_ids" validate:"required"`
}

type AddTeamGroupUsersResp struct {
	Users []*User `json:"users"`
}

type DeleteTeamGroupUserReq struct {
	GroupID uuid.UUID `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	UserID  uuid.UUID `param:"user_id" validate:"required" json:"-" swaggerignore:"true"`
}

type JoinGroupReq struct {
	InviteCode string `query:"invite_code" validate:"required"`
}

type JoinGroupResp struct {
	Message string `json:"message"`
	Success bool   `json:"success"`
}

type TeamLoginReq struct {
	Email        string `json:"email" validate:"required"`
	Password     string `json:"password" validate:"required"`
	CaptchaToken string `json:"captcha_token"`
}

type TeamLoginResp struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
	TeamUser
}

type TeamUserStatusResp struct {
	TeamUser
	Login bool `json:"login"`
}

type InviteLinkReq struct {
	GroupID  uuid.UUID  `param:"group_id" validate:"required" json:"-" swaggerignore:"true"`
	ExpireAt *time.Time `json:"expire_at" validate:"omitempty"`
}

func (i *InviteLinkReq) Validate() error {
	if i.ExpireAt == nil {
		expireAt := time.Now().Add(5 * time.Minute)
		i.ExpireAt = &expireAt
	}
	return nil
}

type TeamInviteLinkResp struct {
	InviteLink string `json:"invite_link"`
}

type TeamLogoutResp struct {
	Message string `json:"message"`
}

type AddTeamUserReq struct {
	Emails  []string  `json:"emails" validate:"required"`
	GroupID uuid.UUID `json:"group_id" validate:"omitempty"`
}

type AddTeamUserWithPasswordReq struct {
	Emails    []string          `json:"emails" validate:"required"`
	GroupID   uuid.UUID         `json:"group_id" validate:"omitempty"`
	Passwords map[string]string `json:"-" swaggerignore:"true"`
}

type AddTeamUserResp struct {
	Users []*TeamUser `json:"users"`
}

type TeamUserPassword struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type AddTeamUserWithPasswordResp struct {
	Users     []*TeamUser         `json:"users"`
	Passwords []*TeamUserPassword `json:"passwords"`
}

type ResetPasswordReq struct {
	UserID uuid.UUID `param:"user_id" validate:"required" json:"-" swaggerignore:"true"`
}

type DeleteTeamUserReq struct {
	UserID uuid.UUID `param:"user_id" validate:"required" json:"-" swaggerignore:"true"`
}

type AddTeamAdminReq struct {
	Email    string `json:"email" validate:"required,email"`
	Name     string `json:"name" validate:"required"`
	Password string `json:"-" swaggerignore:"true"`
}

type AddTeamAdminResp struct {
	User     *TeamUser `json:"user"`
	Password string    `json:"password,omitempty"`
}

type MemberListReq struct {
	Role consts.TeamMemberRole `query:"role" validate:"omitempty"`
}

type MemberListResp struct {
	Members     []*TeamMemberInfo `json:"members"`
	MemberLimit int               `json:"member_limit"`
}

type TeamMemberInfo struct {
	User         *User                 `json:"user"`
	Role         consts.TeamMemberRole `json:"role"`
	CreatedAt    int64                 `json:"created_at"`
	LastActiveAt int64                 `json:"last_active_at"`
}

type ChangePasswordReq struct {
	CurrentPassword string `json:"current_password" validate:"omitempty"`
	NewPassword     string `json:"new_password" validate:"required"`
}

func (r *ChangePasswordReq) Validate() error {
	if len(r.NewPassword) < 8 || len(r.NewPassword) > 32 {
		return errcode.ErrPasswordLength
	}
	return nil
}

type ChangePasswordResp struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
}

type UpdateTeamUserReq struct {
	UserID    uuid.UUID `param:"user_id" validate:"required" json:"-" swaggerignore:"true"`
	Name      *string   `json:"name" validate:"omitempty"`
	IsBlocked *bool     `json:"is_blocked" validate:"omitempty"`
}

type UpdateTeamUserResp struct {
	User *User `json:"user"`
}

type InviteLinkToken struct {
	TeamID  uuid.UUID `json:"team_id"`
	GroupID uuid.UUID `json:"group_id"`
}
