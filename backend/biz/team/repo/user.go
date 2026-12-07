package repo

import (
	"context"
	"fmt"
	"log/slog"

	"entgo.io/ent/dialect/sql"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/biz/agentresource"
	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/db/image"
	"github.com/chaitin/MonkeyCode/backend/db/teamgroup"
	"github.com/chaitin/MonkeyCode/backend/db/teamgrouphost"
	"github.com/chaitin/MonkeyCode/backend/db/teamgroupimage"
	"github.com/chaitin/MonkeyCode/backend/db/teamgroupmember"
	"github.com/chaitin/MonkeyCode/backend/db/teamimage"
	"github.com/chaitin/MonkeyCode/backend/db/teammember"
	"github.com/chaitin/MonkeyCode/backend/db/user"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/pkg/crypto"
	"github.com/chaitin/MonkeyCode/backend/pkg/entx"
)

type TeamGroupUserRepo struct {
	db     *db.Client
	redis  *redis.Client
	config *config.Config
	logger *slog.Logger
}

const defaultTeamGroupName = "Default group"

func NewTeamGroupUserRepo(i *do.Injector) (domain.TeamGroupUserRepo, error) {
	return &TeamGroupUserRepo{
		db:     do.MustInvoke[*db.Client](i),
		redis:  do.MustInvoke[*redis.Client](i),
		config: do.MustInvoke[*config.Config](i),
		logger: do.MustInvoke[*slog.Logger](i).With("module", "repo.team_group_user"),
	}, nil
}

func (r *TeamGroupUserRepo) List(ctx context.Context, teamID uuid.UUID) ([]*db.TeamGroup, error) {
	return r.db.TeamGroup.Query().
		Where(teamgroup.TeamIDEQ(teamID)).
		WithMembers(
			func(uq *db.UserQuery) {
				uq.Where(user.DeletedAtIsNil())
				uq.Order(user.ByCreatedAt(sql.OrderDesc()))
			},
		).
		Order(teamgroup.ByCreatedAt(sql.OrderDesc())).
		All(ctx)
}

func (r *TeamGroupUserRepo) Get(ctx context.Context, groupID uuid.UUID) (*db.TeamGroup, error) {
	return r.db.TeamGroup.Get(ctx, groupID)
}

func (r *TeamGroupUserRepo) Create(ctx context.Context, teamID uuid.UUID, req *domain.AddTeamGroupReq) (*db.TeamGroup, error) {
	return r.db.TeamGroup.Create().
		SetTeamID(teamID).
		SetName(req.Name).
		Save(ctx)
}

func (r *TeamGroupUserRepo) ResetPassword(ctx context.Context, userID uuid.UUID, newPassword string) error {
	hashedPassword, err := crypto.HashPassword(newPassword)
	if err != nil {
		return errcode.ErrPasswordHashFailed
	}
	return r.db.User.UpdateOneID(userID).SetPassword(hashedPassword).Exec(ctx)
}

func (r *TeamGroupUserRepo) countNewTeamMembers(ctx context.Context, teamID uuid.UUID, emails []string) (int, error) {
	seen := make(map[string]struct{}, len(emails))
	count := 0

	for _, emailAddr := range emails {
		if _, ok := seen[emailAddr]; ok {
			continue
		}
		seen[emailAddr] = struct{}{}

		existingUser, err := r.db.User.Query().Where(user.EmailEQ(emailAddr)).First(ctx)
		if err != nil {
			if db.IsNotFound(err) {
				count++
				continue
			}
			return 0, err
		}
		exists, err := r.db.TeamMember.Query().
			Where(
				teammember.TeamIDEQ(teamID),
				teammember.UserIDEQ(existingUser.ID),
			).
			Exist(ctx)
		if err != nil {
			return 0, err
		}
		if !exists {
			count++
		}
	}
	return count, nil
}

func (r *TeamGroupUserRepo) Update(ctx context.Context, req *domain.UpdateTeamGroupReq) (*db.TeamGroup, error) {
	return r.db.TeamGroup.UpdateOneID(req.GroupID).
		SetName(req.Name).
		Save(ctx)
}

func (r *TeamGroupUserRepo) Delete(ctx context.Context, teamID, groupID uuid.UUID) error {
	err := r.db.TeamGroup.DeleteOneID(groupID).Exec(ctx)
	return err
}

func (r *TeamGroupUserRepo) ListGroupUsers(ctx context.Context, groupID uuid.UUID) ([]*db.TeamGroupMember, error) {
	return r.db.TeamGroupMember.Query().
		Where(
			teamgroupmember.GroupIDEQ(groupID),
			teamgroupmember.HasUserWith(user.DeletedAtIsNil()),
		).
		WithUser().
		All(ctx)
}

func (r *TeamGroupUserRepo) ModifyGroupUsers(ctx context.Context, groupID uuid.UUID, userIDs []uuid.UUID) ([]*db.TeamGroupMember, error) {
	var members []*db.TeamGroupMember

	for _, userID := range userIDs {
		existing, err := r.db.TeamGroupMember.Query().
			Where(
				teamgroupmember.GroupIDEQ(groupID),
				teamgroupmember.UserIDEQ(userID),
			).First(ctx)
		if err == nil && existing != nil {
			members = append(members, existing)
			continue
		}

		member, err := r.db.TeamGroupMember.Create().
			SetGroupID(groupID).
			SetUserID(userID).
			Save(ctx)
		if err != nil {
			r.logger.ErrorContext(ctx, "add user to group failed", "error", err, "user_id", userID)
			continue
		}
		members = append(members, member)
	}
	return members, nil
}

func (r *TeamGroupUserRepo) DeleteGroupUser(ctx context.Context, groupID, userID uuid.UUID) error {
	_, err := r.db.TeamGroupMember.Delete().
		Where(
			teamgroupmember.GroupIDEQ(groupID),
			teamgroupmember.UserIDEQ(userID),
		).Exec(ctx)
	return err
}

func (r *TeamGroupUserRepo) Login(ctx context.Context, req *domain.TeamLoginReq) (*db.User, error) {
	usr, err := r.db.User.Query().
		WithTeams().
		Where(user.Email(req.Email)).
		Where(user.Role(consts.UserRoleEnterprise)).
		First(ctx)
	if err != nil {
		return nil, errcode.ErrLoginFailed.Wrap(err)
	}

	err = crypto.VerifyPassword(usr.Password, req.Password)
	if err != nil {
		r.logger.Error("invalid password", "email", req.Email, "error", err)
		return nil, errcode.ErrLoginFailed
	}
	return usr, nil
}

func (r *TeamGroupUserRepo) MemberList(ctx context.Context, teamID uuid.UUID, role consts.TeamMemberRole) ([]*db.TeamMember, error) {
	query := r.db.TeamMember.Query().
		Where(
			teammember.TeamIDEQ(teamID),
			teammember.HasUserWith(user.DeletedAtIsNil()),
		).
		WithUser()

	if role != "" {
		query = query.Where(teammember.RoleEQ(role))
	}

	return query.All(ctx)
}

func (r *TeamGroupUserRepo) ChangePassword(ctx context.Context, userID uuid.UUID, currentPassword, newPassword string) error {
	uu, err := r.db.User.Query().Where(user.IDEQ(userID)).First(ctx)
	if err != nil {
		return err
	}

	if uu.Password != "" {
		err = crypto.VerifyPassword(uu.Password, currentPassword)
		if err != nil {
			return errcode.ErrInvalidPassword
		}
	}

	hashedNewPassword, err := crypto.HashPassword(newPassword)
	if err != nil {
		return errcode.ErrPasswordHashFailed
	}

	return r.db.User.UpdateOneID(userID).SetPassword(hashedNewPassword).Exec(ctx)
}

func (r *TeamGroupUserRepo) GetTeam(ctx context.Context, teamID uuid.UUID) (*db.Team, error) {
	return r.db.Team.Get(ctx, teamID)
}

func (r *TeamGroupUserRepo) UpdateUser(ctx context.Context, userID uuid.UUID, req *domain.UpdateTeamUserReq) (*db.User, error) {
	update := r.db.User.UpdateOneID(userID)
	if req.Name != nil {
		update = update.SetName(*req.Name)
	}
	if req.IsBlocked != nil {
		update = update.SetIsBlocked(*req.IsBlocked)
	}
	return update.Save(ctx)
}

func (r *TeamGroupUserRepo) DeleteUser(ctx context.Context, teamID, userID uuid.UUID) error {
	exists, err := r.db.TeamMember.Query().
		Where(
			teammember.TeamIDEQ(teamID),
			teammember.UserIDEQ(userID),
			teammember.HasUserWith(user.DeletedAtIsNil()),
		).
		Exist(ctx)
	if err != nil {
		return err
	}
	if !exists {
		return errcode.ErrNotFound
	}
	return r.db.User.DeleteOneID(userID).Exec(ctx)
}

func (r *TeamGroupUserRepo) GetMembersByIDs(ctx context.Context, teamID uuid.UUID, userIDs []uuid.UUID) ([]*db.TeamMember, error) {
	return r.db.TeamMember.Query().
		Where(
			teammember.TeamIDEQ(teamID),
			teammember.UserIDIn(userIDs...),
		).
		WithUser().
		All(ctx)
}

func (r *TeamGroupUserRepo) GetMember(ctx context.Context, teamID, userID uuid.UUID) (*db.TeamMember, error) {
	return r.db.TeamMember.Query().
		Where(
			teammember.TeamIDEQ(teamID),
			teammember.UserIDEQ(userID),
			teammember.HasUserWith(user.DeletedAtIsNil()),
		).
		WithUser().
		First(ctx)
}

func (r *TeamGroupUserRepo) InitTeam(ctx context.Context, email string, name string, password string, imageName string) (*domain.InitTeamResult, error) {
	var result *domain.InitTeamResult
	err := entx.WithTx2(ctx, r.db, func(tx *db.Tx) error {
		hashedPassword, err := crypto.HashPassword(password)
		if err != nil {
			return err
		}

		existingUser, err := tx.User.Query().
			Where(user.EmailEQ(email), user.RoleEQ(consts.UserRoleEnterprise)).
			First(ctx)
		if err != nil {
			if !db.IsNotFound(err) {
				return err
			}
		}

		var initUser *db.User
		var initTeam *db.Team
		if existingUser == nil {
			initUser, err = tx.User.Create().
				SetID(uuid.New()).
				SetName(name).
				SetEmail(email).
				SetStatus(consts.UserStatusActive).
				SetPassword(hashedPassword).
				SetRole(consts.UserRoleEnterprise).
				Save(ctx)
			if err != nil {
				return err
			}

			initTeam, err = tx.Team.Create().
				SetID(uuid.New()).
				SetName(name).
				SetMemberLimit(5).
				Save(ctx)
			if err != nil {
				return err
			}

			if _, err = tx.TeamMember.Create().
				SetID(uuid.New()).
				SetTeamID(initTeam.ID).
				SetUserID(initUser.ID).
				SetRole(consts.TeamMemberRoleAdmin).
				Save(ctx); err != nil {
				return err
			}
		} else {
			initUser = existingUser
			member, err := tx.TeamMember.Query().
				Where(teammember.UserIDEQ(initUser.ID)).
				First(ctx)
			if err != nil {
				if db.IsNotFound(err) {
					return fmt.Errorf("init team user %s has no team member", email)
				}
				return err
			}
			initTeam, err = tx.Team.Get(ctx, member.TeamID)
			if err != nil {
				return err
			}
		}

		defaultGroup, err := r.ensureDefaultTeamGroup(ctx, tx, initTeam.ID)
		if err != nil {
			return err
		}
		if err := r.ensureInitTeamMember(ctx, tx, initTeam.ID, email, name, hashedPassword, defaultGroup.ID); err != nil {
			return err
		}
		if _, _, err := agentresource.EnsureTeamBareReposTx(ctx, tx, initTeam.ID, initUser.ID); err != nil {
			return err
		}
		if err := r.initTeamImage(ctx, tx, initTeam.ID, defaultGroup.ID, initUser.ID, imageName); err != nil {
			return err
		}
		result = &domain.InitTeamResult{TeamID: initTeam.ID, UserID: initUser.ID}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return result, nil
}

func (r *TeamGroupUserRepo) ensureInitTeamMember(ctx context.Context, tx *db.Tx, teamID uuid.UUID, email, name, hashedPassword string, groupID uuid.UUID) error {
	memberUser, err := tx.User.Query().
		Where(user.EmailEQ(email), user.RoleEQ(consts.UserRoleSubAccount)).
		First(ctx)
	if err != nil {
		if !db.IsNotFound(err) {
			return err
		}
		memberUser, err = tx.User.Create().
			SetID(uuid.New()).
			SetName(name).
			SetEmail(email).
			SetStatus(consts.UserStatusActive).
			SetPassword(hashedPassword).
			SetRole(consts.UserRoleSubAccount).
			Save(ctx)
		if err != nil {
			return err
		}
	}

	exists, err := tx.TeamMember.Query().
		Where(teammember.TeamIDEQ(teamID), teammember.UserIDEQ(memberUser.ID)).
		Exist(ctx)
	if err != nil {
		return err
	}
	if !exists {
		if _, err := tx.TeamMember.Create().
			SetID(uuid.New()).
			SetTeamID(teamID).
			SetUserID(memberUser.ID).
			SetRole(consts.TeamMemberRoleUser).
			Save(ctx); err != nil {
			return err
		}
	}

	exists, err = tx.TeamGroupMember.Query().
		Where(teamgroupmember.GroupIDEQ(groupID), teamgroupmember.UserIDEQ(memberUser.ID)).
		Exist(ctx)
	if err != nil || exists {
		return err
	}
	return tx.TeamGroupMember.Create().
		SetID(uuid.New()).
		SetGroupID(groupID).
		SetUserID(memberUser.ID).
		Exec(ctx)
}

func (r *TeamGroupUserRepo) ensureDefaultTeamGroup(ctx context.Context, tx *db.Tx, teamID uuid.UUID) (*db.TeamGroup, error) {
	return ensureDefaultTeamGroupTx(ctx, tx, teamID)
}

func ensureDefaultGroupIDs(ctx context.Context, tx *db.Tx, teamID uuid.UUID, groupIDs []uuid.UUID) ([]uuid.UUID, error) {
	if len(groupIDs) > 0 {
		return groupIDs, nil
	}
	group, err := ensureDefaultTeamGroupTx(ctx, tx, teamID)
	if err != nil {
		return nil, err
	}
	return []uuid.UUID{group.ID}, nil
}

func ensureDefaultTeamGroupTx(ctx context.Context, tx *db.Tx, teamID uuid.UUID) (*db.TeamGroup, error) {
	group, err := tx.TeamGroup.Query().
		Where(teamgroup.TeamIDEQ(teamID), teamgroup.NameEQ(defaultTeamGroupName)).
		First(ctx)
	if err == nil {
		return group, nil
	}
	if !db.IsNotFound(err) {
		return nil, err
	}
	return tx.TeamGroup.Create().
		SetID(uuid.New()).
		SetTeamID(teamID).
		SetName(defaultTeamGroupName).
		Save(ctx)
}

func addDefaultGroupHost(ctx context.Context, tx *db.Tx, teamID uuid.UUID, hostID string) error {
	group, err := ensureDefaultTeamGroupTx(ctx, tx, teamID)
	if err != nil {
		return err
	}
	exists, err := tx.TeamGroupHost.Query().
		Where(teamgrouphost.GroupIDEQ(group.ID), teamgrouphost.HostIDEQ(hostID)).
		Exist(ctx)
	if err != nil || exists {
		return err
	}
	return tx.TeamGroupHost.Create().
		SetID(uuid.New()).
		SetGroupID(group.ID).
		SetHostID(hostID).
		Exec(ctx)
}

func (r *TeamGroupUserRepo) initTeamImage(ctx context.Context, tx *db.Tx, teamID, groupID, userID uuid.UUID, imageName string) error {
	if imageName == "" {
		return nil
	}
	img, err := tx.Image.Query().
		Where(image.UserIDEQ(userID), image.NameEQ(imageName)).
		First(ctx)
	if err != nil {
		if !db.IsNotFound(err) {
			return err
		}
		img, err = tx.Image.Create().
			SetID(uuid.New()).
			SetUserID(userID).
			SetName(imageName).
			SetRemark("MonkeyCode-AI default development environment").
			Save(ctx)
		if err != nil {
			return err
		}
	}

	exists, err := tx.TeamImage.Query().
		Where(teamimage.TeamIDEQ(teamID), teamimage.ImageIDEQ(img.ID)).
		Exist(ctx)
	if err != nil {
		return err
	}
	if !exists {
		if err := tx.TeamImage.Create().
			SetID(uuid.New()).
			SetTeamID(teamID).
			SetImageID(img.ID).
			Exec(ctx); err != nil {
			return err
		}
	}
	groupImageExists, err := tx.TeamGroupImage.Query().
		Where(teamgroupimage.GroupIDEQ(groupID), teamgroupimage.ImageIDEQ(img.ID)).
		Exist(ctx)
	if err != nil {
		return err
	}
	if groupImageExists {
		return nil
	}
	return tx.TeamGroupImage.Create().
		SetID(uuid.New()).
		SetGroupID(groupID).
		SetImageID(img.ID).
		Exec(ctx)
}
