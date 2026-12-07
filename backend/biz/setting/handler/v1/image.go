package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type ImageHandler struct {
	usecase domain.ImageUsecase
	logger  *slog.Logger
}

func NewImageHandler(i *do.Injector) (*ImageHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.ImageUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &ImageHandler{
		logger:  logger.With("component", "handler.images"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/users/images")

	v1.Use(auth.Auth(), targetActive.TargetActive())
	v1.GET("", web.BindHandler(h.List))
	v1.POST("", web.BindHandler(h.Create))
	v1.DELETE("/:id", web.BindHandler(h.Delete))
	v1.PUT("/:id", web.BindHandler(h.Update))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/images [get]
func (h *ImageHandler) List(c *web.Context, req domain.CursorReq) error {
	if req.Limit <= 0 {
		req.Limit = 100
	}
	user := middleware.GetUser(c)
	resp, err := h.usecase.List(c.Request().Context(), user.ID, req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to list user images", "error", err, "user_id", user.ID)
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/images [post]
func (h *ImageHandler) Create(c *web.Context, req domain.CreateImageReq) error {
	user := middleware.GetUser(c)
	i, err := h.usecase.Create(c.Request().Context(), user.ID, &req)
	if err != nil {
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(i)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/images/{id} [delete]
func (h *ImageHandler) Delete(c *web.Context, req domain.DeleteImageReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Delete(c.Request().Context(), user.ID, req.ID); err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/images/{id} [put]
func (h *ImageHandler) Update(c *web.Context, req domain.UpdateImageReq) error {
	user := middleware.GetUser(c)
	i, err := h.usecase.Update(c.Request().Context(), user.ID, req.ID, &req)
	if err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(i)
}
