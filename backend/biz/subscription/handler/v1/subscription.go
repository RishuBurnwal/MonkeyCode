package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type Handler struct {
	logger *slog.Logger
}

func NewHandler(i *do.Injector) (*Handler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &Handler{logger: logger.With("module", "subscription.handler")}
	w.GET("/api/v1/users/subscription", web.BaseHandler(h.Get), auth.Auth(), targetActive.TargetActive())
	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/subscription [get]
func (h *Handler) Get(c *web.Context) error {
	if middleware.GetUser(c) == nil {
		return errcode.ErrUnauthorized
	}
	return c.Success(domain.SubscriptionResp{
		Plan:      "pro",
		AutoRenew: false,
	})
}
