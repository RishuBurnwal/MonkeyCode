package v1

import (
	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type TeamHostHandler struct {
	usecase domain.TeamHostUsecase
}

func NewTeamHostHandler(i *do.Injector) (*TeamHostHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)

	h := &TeamHostHandler{
		usecase: do.MustInvoke[domain.TeamHostUsecase](i),
	}

	g := w.Group("/api/v1/teams/hosts")
	g.Use(auth.TeamAuth())

	g.GET("/install-command", web.BaseHandler(h.GetInstallCommand))
	g.GET("", web.BaseHandler(h.List, web.WithPage()))
	g.PUT("/:host_id", web.BindHandler(h.Update))
	g.DELETE("/:host_id", web.BindHandler(h.Delete))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/hosts [get]
func (h *TeamHostHandler) List(c *web.Context) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.List(c.Request().Context(), teamUser)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/hosts/install-command [get]
func (h *TeamHostHandler) GetInstallCommand(c *web.Context) error {
	teamUser := middleware.GetTeamUser(c)
	cmd, err := h.usecase.GetInstallCommand(c.Request().Context(), teamUser)
	if err != nil {
		return err
	}
	return c.Success(domain.InstallCommand{Command: cmd})
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/hosts/{host_id} [put]
func (h *TeamHostHandler) Update(c *web.Context, req domain.UpdateTeamHostReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.Update(c.Request().Context(), teamUser, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/hosts/{host_id} [delete]
func (h *TeamHostHandler) Delete(c *web.Context, req domain.DeleteTeamHostReq) error {
	teamUser := middleware.GetTeamUser(c)
	if err := h.usecase.Delete(c.Request().Context(), teamUser, &req); err != nil {
		return err
	}
	return c.Success(nil)
}
