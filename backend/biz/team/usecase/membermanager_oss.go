package usecase

import (
	"context"
	"fmt"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
)

// ossMemberManager is the open-source fallback for domain.MemberManager.
// Team member mutations are an enterprise feature; this stub keeps the
// single-binary OSS server bootable and lets the core task workflows run.
type ossMemberManager struct{}

// NewOSSMemberManager returns the OSS fallback MemberManager.
func NewOSSMemberManager() domain.MemberManager { return &ossMemberManager{} }

func errMemberManagementUnsupported() error {
	return errcode.ErrBadRequest.Wrap(fmt.Errorf("team member management is not available in the open-source build"))
}

func (m *ossMemberManager) AddUser(context.Context, *domain.TeamUser, *domain.AddTeamUserReq) (*domain.AddTeamUserResp, error) {
	return nil, errMemberManagementUnsupported()
}

func (m *ossMemberManager) AddUserWithPassword(context.Context, *domain.TeamUser, *domain.AddTeamUserReq) (*domain.AddTeamUserWithPasswordResp, error) {
	return nil, errMemberManagementUnsupported()
}

func (m *ossMemberManager) AddAdmin(context.Context, *domain.TeamUser, *domain.AddTeamAdminReq) (*domain.AddTeamAdminResp, error) {
	return nil, errMemberManagementUnsupported()
}

func (m *ossMemberManager) AutoCreateOIDCMember(context.Context, uuid.UUID, *domain.OIDCExternalUser) (*domain.User, error) {
	return nil, errMemberManagementUnsupported()
}
