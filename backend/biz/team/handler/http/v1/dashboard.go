package v1

import (
	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type TeamDashboardHandler struct {
	usecase domain.TeamDashboardUsecase
}

func NewTeamDashboardHandler(i *do.Injector) (*TeamDashboardHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)

	h := &TeamDashboardHandler{
		usecase: do.MustInvoke[domain.TeamDashboardUsecase](i),
	}

	g := w.Group("/api/v1/teams/dashboard")
	g.Use(auth.TeamAuth())
	g.GET("", web.BindHandler(h.Overview))
	teams := w.Group("/api/v1/teams")
	teams.Use(auth.TeamAuth())
	teams.GET("/projects", web.BindHandler(h.ListProjects))
	teams.GET("/tasks", web.BindHandler(h.ListTasks))
	teams.GET("/conversations", web.BindHandler(h.ListConversations))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/dashboard [get]
func (h *TeamDashboardHandler) Overview(c *web.Context, req domain.TeamDashboardReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.Overview(c.Request().Context(), teamUser, req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/projects [get]
func (h *TeamDashboardHandler) ListProjects(c *web.Context, req domain.TeamDashboardListReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.ListProjects(c.Request().Context(), teamUser, req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/tasks [get]
func (h *TeamDashboardHandler) ListTasks(c *web.Context, req domain.TeamDashboardListReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.ListTasks(c.Request().Context(), teamUser, req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/conversations [get]
func (h *TeamDashboardHandler) ListConversations(c *web.Context, req domain.TeamDashboardListReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.ListConversations(c.Request().Context(), teamUser, req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}
