package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type AuditHandler struct {
	logger  *slog.Logger
	usecase domain.AuditUsecase
}

func NewAuditHandler(i *do.Injector) (*AuditHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.AuditUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &AuditHandler{
		logger:  logger.With("component", "handler.audit"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/teams/audits")
	v1.GET("", web.BindHandler(h.ListAudits), auth.TeamAuth(), targetActive.TargetActive())

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Success		200	{object}	domain.ListAuditsResponse
//	@Router			/api/v1/teams/audits [get]
func (h *AuditHandler) ListAudits(c *web.Context, req domain.ListAuditsRequest) error {
	if req.Limit <= 0 {
		req.Limit = 10000
	}
	teamUser := middleware.GetTeamUser(c)
	resp, err := h.usecase.ListAudits(c.Request().Context(), teamUser, &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to list audits", "error", err)
		return errcode.ErrInternalServer
	}
	return c.Success(resp)
}
