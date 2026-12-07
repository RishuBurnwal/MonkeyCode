package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type WechatMPHandler struct {
	usecase domain.WechatMPUsecase
	logger  *slog.Logger
}

func NewWechatMPHandler(i *do.Injector) (*WechatMPHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &WechatMPHandler{
		usecase: do.MustInvoke[domain.WechatMPUsecase](i),
		logger:  do.MustInvoke[*slog.Logger](i).With("module", "wechat_mp.handler"),
	}

	g := w.Group("/api/v1/users/wechat-mp")
	g.Use(auth.Auth(), targetActive.TargetActive())
	g.POST("/bind-qrcode", web.BaseHandler(h.CreateBindQRCode))
	g.DELETE("/bind", web.BaseHandler(h.Unbind))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/wechat-mp/bind-qrcode [post]
func (h *WechatMPHandler) CreateBindQRCode(c *web.Context) error {
	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	resp, err := h.usecase.CreateBindQRCode(c.Request().Context(), user.ID)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/wechat-mp/bind [delete]
func (h *WechatMPHandler) Unbind(c *web.Context) error {
	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	h.logger.InfoContext(c.Request().Context(), "wechat mp unbind: endpoint accessed", "user_id", user.ID)

	if err := h.usecase.Unbind(c.Request().Context(), user.ID); err != nil {
		return err
	}
	return c.Success(nil)
}
