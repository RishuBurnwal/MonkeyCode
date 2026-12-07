package v1

import (
	"context"

	"github.com/GoYoko/web"
	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type TeamPolicyHandler struct {
	usecase domain.TeamPolicyUsecase
	repo    domain.TeamPolicyRepo
}

func NewTeamPolicyHandler(i *do.Injector) (*TeamPolicyHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	audit := do.MustInvoke[*middleware.AuditMiddleware](i)

	h := &TeamPolicyHandler{
		usecase: do.MustInvoke[domain.TeamPolicyUsecase](i),
		repo:    do.MustInvoke[domain.TeamPolicyRepo](i),
	}

	adminAuth := middleware.TeamAdminAuth(func(ctx context.Context, teamID, userID uuid.UUID) bool {
		member, err := h.repo.GetMember(ctx, teamID, userID)
		if err != nil {
			return false
		}
		return member.Role == consts.TeamMemberRoleAdmin
	})

	g := w.Group("/api/v1/teams/task-vm-idle-policy")
	g.GET("", web.BaseHandler(h.Get), auth.TeamAuth())
	g.PUT("", web.BindHandler(h.Update), auth.TeamAuth(), adminAuth, audit.Audit("update_team_task_vm_idle_policy"))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/task-vm-idle-policy [get]
func (h *TeamPolicyHandler) Get(c *web.Context) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.GetTaskVMIdlePolicy(c.Request().Context(), teamUser)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/task-vm-idle-policy [put]
func (h *TeamPolicyHandler) Update(c *web.Context, req domain.UpdateTeamTaskVMIdlePolicyReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.UpdateTaskVMIdlePolicy(c.Request().Context(), teamUser, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}
