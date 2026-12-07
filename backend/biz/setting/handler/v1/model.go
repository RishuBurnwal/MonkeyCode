package v1

import (
	"log/slog"
	"strings"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type ModelHandler struct {
	usecase domain.ModelUsecase
	logger  *slog.Logger
}

func NewModelHandler(i *do.Injector) (*ModelHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.ModelUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &ModelHandler{
		logger:  logger.With("component", "handler.models"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/users/models")

	v1.GET("/providers", web.BindHandler(h.GetProviderModelList))

	v1.Use(auth.Auth(), targetActive.TargetActive())
	v1.GET("", web.BindHandler(h.List))
	v1.POST("", web.BindHandler(h.Create))
	v1.PUT("/:id", web.BindHandler(h.Update))
	v1.DELETE("/:id", web.BindHandler(h.Delete))
	v1.GET("/:id/health-check", web.BindHandler(h.CheckByID))
	v1.POST("/health-check", web.BindHandler(h.CheckByConfig))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/models [get]
func (h *ModelHandler) List(c *web.Context, req domain.CursorReq) error {
	if req.Limit <= 0 {
		req.Limit = 100
	}
	user := middleware.GetUser(c)
	resp, err := h.usecase.List(c.Request().Context(), user.ID, req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to list user model configs", "error", err, "user_id", user.ID)
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/models [post]
func (h *ModelHandler) Create(c *web.Context, req domain.CreateModelReq) error {
	user := middleware.GetUser(c)
	model, err := h.usecase.Create(c.Request().Context(), user.ID, &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to create model config", "error", err, "user_id", user.ID)
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(model)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/models/{id} [delete]
func (h *ModelHandler) Delete(c *web.Context, req domain.DeleteModelConfigReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Delete(c.Request().Context(), user.ID, req.ID); err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to delete model config", "error", err, "user_id", user.ID, "model_id", req.ID)
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/models/{id} [put]
func (h *ModelHandler) Update(c *web.Context, req domain.UpdateModelReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Update(c.Request().Context(), user.ID, req.ID, &req); err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to update model config", "error", err, "user_id", user.ID, "model_id", req.ID)
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@ID				get-provider-model-list
//	@Accept			json
//	@Produce		json
//	@Success		200		{object}	web.Resp{data=domain.GetProviderModelListResp}
//	@Router			/api/v1/users/models/providers [get]
func (h *ModelHandler) GetProviderModelList(c *web.Context, req domain.GetProviderModelListReq) error {
	resp, err := h.usecase.GetProviderModelList(c.Request().Context(), &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to get provider model list", "error", err, "provider", req.Provider)
		if strings.Contains(err.Error(), "401") {
			return errcode.ErrInvalidAPIKey.Wrap(err)
		}
		return errcode.ErrInvalidParameter.Wrap(err)
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/models/{id}/health-check [get]
func (h *ModelHandler) CheckByID(c *web.Context, req domain.CheckModelReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Check(c.Request().Context(), user.ID, req.ID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to check model by id", "error", err, "user_id", user.ID, "model_id", req.ID)
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/models/health-check [post]
func (h *ModelHandler) CheckByConfig(c *web.Context, req domain.CheckByConfigReq) error {
	resp, err := h.usecase.CheckByConfig(c.Request().Context(), &req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "failed to check model by config", "error", err)
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(resp)
}
