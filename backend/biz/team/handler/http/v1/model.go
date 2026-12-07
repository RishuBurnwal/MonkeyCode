package v1

import (
	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type TeamModelHandler struct {
	usecase domain.TeamModelUsecase
}

func NewTeamModelHandler(i *do.Injector) (*TeamModelHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	audit := do.MustInvoke[*middleware.AuditMiddleware](i)

	h := &TeamModelHandler{
		usecase: do.MustInvoke[domain.TeamModelUsecase](i),
	}

	g := w.Group("/api/v1/teams/models")
	g.Use(auth.TeamAuth())
	g.GET("", web.BaseHandler(h.List))
	g.POST("", web.BindHandler(h.Add), audit.Audit("add_team_model"))
	g.PUT("/:model_id", web.BindHandler(h.Update), audit.Audit("update_team_model"))
	g.DELETE("/:model_id", web.BindHandler(h.Delete), audit.Audit("delete_team_model"))
	g.GET("/:id/health-check", web.BindHandler(h.CheckByID))
	g.POST("/health-check", web.BindHandler(h.CheckByConfig))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/models [get]
func (h *TeamModelHandler) List(c *web.Context) error {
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
//	@Router			/api/v1/teams/models [post]
func (h *TeamModelHandler) Add(c *web.Context, req domain.AddTeamModelReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.Add(c.Request().Context(), teamUser, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/models/{model_id} [put]
func (h *TeamModelHandler) Update(c *web.Context, req domain.UpdateTeamModelReq) error {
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
//	@Router			/api/v1/teams/models/{model_id} [delete]
func (h *TeamModelHandler) Delete(c *web.Context, req domain.DeleteTeamModelReq) error {
	teamUser := middleware.GetTeamUser(c)
	if err := h.usecase.Delete(c.Request().Context(), teamUser, &req); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/models/{id}/health-check [get]
func (h *TeamModelHandler) CheckByID(c *web.Context, req domain.CheckModelReq) error {
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.Check(c.Request().Context(), teamUser, req.ID)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/models/health-check [post]
func (h *TeamModelHandler) CheckByConfig(c *web.Context, req domain.CheckByConfigReq) error {
	resp, err := h.usecase.CheckByConfig(c.Request().Context(), &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}
