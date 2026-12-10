package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type AgentSoulHandler struct {
	usecase domain.AgentSoulUsecase
	logger  *slog.Logger
}

func NewAgentSoulHandler(i *do.Injector) (*AgentSoulHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.AgentSoulUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &AgentSoulHandler{
		logger:  logger.With("component", "handler.agent_soul"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/users/agent-souls")
	v1.Use(auth.Auth(), targetActive.TargetActive())
	v1.GET("", web.BaseHandler(h.List))
	v1.POST("", web.BindHandler(h.Create))
	v1.PUT("/:id", web.BindHandler(h.Update))
	v1.DELETE("/:id", web.BindHandler(h.Delete))
	v1.POST("/:id/activate", web.BindHandler(h.Activate))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/agent-souls [get]
func (h *AgentSoulHandler) List(c *web.Context) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.List(c.Request().Context(), user.ID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to list agent souls", "error", err, "user_id", user.ID)
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/agent-souls [post]
func (h *AgentSoulHandler) Create(c *web.Context, req domain.CreateAgentSoulReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Create(c.Request().Context(), user.ID, &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to create agent soul", "error", err, "user_id", user.ID)
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/agent-souls/{id} [put]
func (h *AgentSoulHandler) Update(c *web.Context, req domain.UpdateAgentSoulReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Update(c.Request().Context(), user.ID, req.ID, &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to update agent soul", "error", err, "user_id", user.ID, "soul_id", req.ID)
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/agent-souls/{id} [delete]
func (h *AgentSoulHandler) Delete(c *web.Context, req domain.AgentSoulIDReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Delete(c.Request().Context(), user.ID, req.ID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to delete agent soul", "error", err, "user_id", user.ID, "soul_id", req.ID)
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/agent-souls/{id}/activate [post]
func (h *AgentSoulHandler) Activate(c *web.Context, req domain.AgentSoulIDReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Activate(c.Request().Context(), user.ID, req.ID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to activate agent soul", "error", err, "user_id", user.ID, "soul_id", req.ID)
		return err
	}
	return c.Success(resp)
}
