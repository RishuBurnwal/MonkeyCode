package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type AdminPanelHandler struct {
	usecase domain.AdminPanelUsecase
	logger  *slog.Logger
}

func NewAdminPanelHandler(i *do.Injector) (*AdminPanelHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.AdminPanelUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &AdminPanelHandler{
		logger:  logger.With("component", "handler.admin_panel"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/users/admin-panel")
	v1.Use(auth.Auth(), targetActive.TargetActive())
	v1.GET("", web.BaseHandler(h.Get))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/admin-panel [get]
func (h *AdminPanelHandler) Get(c *web.Context) error {
	panel, err := h.usecase.Get(c.Request().Context())
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to get admin panel info", "error", err)
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(panel)
}
