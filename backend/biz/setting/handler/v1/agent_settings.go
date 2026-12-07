package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type AgentSettingsHandler struct {
	usecase domain.AgentSettingsUsecase
	logger  *slog.Logger
}

func NewAgentSettingsHandler(i *do.Injector) (*AgentSettingsHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.AgentSettingsUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &AgentSettingsHandler{
		logger:  logger.With("component", "handler.agent_settings"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/users/agent-settings")
	v1.Use(auth.Auth(), targetActive.TargetActive())
	v1.GET("", web.BaseHandler(h.Get))
	v1.PUT("", web.BindHandler(h.Update))

	return h, nil
}

// @Accept			json
// @Produce		json
// @Security		MonkeyCodeAIAuth
// @Router			/api/v1/users/agent-settings [get]
func (h *AgentSettingsHandler) Get(c *web.Context) error {
	user := middleware.GetUser(c)
	settings, err := h.usecase.Get(c.Request().Context(), user.ID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to get agent settings", "error", err, "user_id", user.ID)
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(settings)
}

// @Accept			json
// @Produce		json
// @Security		MonkeyCodeAIAuth
// @Router			/api/v1/users/agent-settings [put]
func (h *AgentSettingsHandler) Update(c *web.Context, req domain.UpdateAgentSettingsReq) error {
	user := middleware.GetUser(c)
	settings, err := h.usecase.Update(c.Request().Context(), user.ID, &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to update agent settings", "error", err, "user_id", user.ID)
		return err
	}
	return c.Success(settings)
}
