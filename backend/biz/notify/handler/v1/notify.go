package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type NotifyHandler struct {
	channelUsecase       domain.NotifyChannelUsecase
	serverConfigProvider domain.ServerConfigProvider
	logger               *slog.Logger
}

func NewNotifyHandler(i *do.Injector) (*NotifyHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	provider, _ := do.Invoke[domain.ServerConfigProvider](i)
	h := &NotifyHandler{
		channelUsecase:       do.MustInvoke[domain.NotifyChannelUsecase](i),
		serverConfigProvider: provider,
		logger:               do.MustInvoke[*slog.Logger](i).With("module", "handler.notify"),
	}

	usr := w.Group("/api/v1/users/notify")
	usr.Use(auth.Auth(), targetActive.TargetActive())
	usr.POST("/channels", web.BindHandler(h.CreateUserChannel))
	usr.GET("/channels", web.BaseHandler(h.ListUserChannels))
	usr.PUT("/channels/:id", web.BindHandler(h.UpdateUserChannel))
	usr.DELETE("/channels/:id", web.BindHandler(h.DeleteUserChannel))
	usr.POST("/channels/:id/test", web.BindHandler(h.TestUserChannel))
	usr.GET("/event-types", web.BindHandler(h.ListEventTypes))

	team := w.Group("/api/v1/teams/notify")
	team.Use(auth.TeamAuth())
	team.POST("/channels", web.BindHandler(h.CreateTeamChannel))
	team.GET("/channels", web.BaseHandler(h.ListTeamChannels))
	team.PUT("/channels/:id", web.BindHandler(h.UpdateTeamChannel))
	team.DELETE("/channels/:id", web.BindHandler(h.DeleteTeamChannel))
	team.POST("/channels/:id/test", web.BindHandler(h.TestTeamChannel))
	team.GET("/event-types", web.BindHandler(h.ListEventTypes))

	return h, nil
}


//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/notify/channels [post]
func (h *NotifyHandler) CreateUserChannel(c *web.Context, req domain.CreateNotifyChannelReq) error {
	user := middleware.GetUser(c)
	ch, err := h.channelUsecase.Create(c.Request().Context(), user.ID, consts.NotifyOwnerUser, &req)
	if err != nil {
		return err
	}
	return c.Success(ch)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/notify/channels [get]
func (h *NotifyHandler) ListUserChannels(c *web.Context) error {
	user := middleware.GetUser(c)
	channels, err := h.channelUsecase.List(c.Request().Context(), user.ID, consts.NotifyOwnerUser)
	if err != nil {
		return err
	}
	return c.Success(channels)
}

type updateChannelReq struct {
	ID uuid.UUID `param:"id" validate:"required"`
	domain.UpdateNotifyChannelReq
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/notify/channels/{id} [put]
func (h *NotifyHandler) UpdateUserChannel(c *web.Context, req updateChannelReq) error {
	user := middleware.GetUser(c)
	ch, err := h.channelUsecase.Update(c.Request().Context(), user.ID, req.ID, &req.UpdateNotifyChannelReq)
	if err != nil {
		return err
	}
	return c.Success(ch)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/notify/channels/{id} [delete]
func (h *NotifyHandler) DeleteUserChannel(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	if err := h.channelUsecase.Delete(c.Request().Context(), user.ID, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/notify/channels/{id}/test [post]
func (h *NotifyHandler) TestUserChannel(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	if err := h.channelUsecase.Test(c.Request().Context(), user.ID, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}


//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/notify/channels [post]
func (h *NotifyHandler) CreateTeamChannel(c *web.Context, req domain.CreateNotifyChannelReq) error {
	teamUser := middleware.GetTeamUser(c)
	ch, err := h.channelUsecase.Create(c.Request().Context(), teamUser.Team.ID, consts.NotifyOwnerTeam, &req)
	if err != nil {
		return err
	}
	return c.Success(ch)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/notify/channels [get]
func (h *NotifyHandler) ListTeamChannels(c *web.Context) error {
	teamUser := middleware.GetTeamUser(c)
	channels, err := h.channelUsecase.List(c.Request().Context(), teamUser.Team.ID, consts.NotifyOwnerTeam)
	if err != nil {
		return err
	}
	return c.Success(channels)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/notify/channels/{id} [put]
func (h *NotifyHandler) UpdateTeamChannel(c *web.Context, req updateChannelReq) error {
	teamUser := middleware.GetTeamUser(c)
	ch, err := h.channelUsecase.Update(c.Request().Context(), teamUser.Team.ID, req.ID, &req.UpdateNotifyChannelReq)
	if err != nil {
		return err
	}
	return c.Success(ch)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/notify/channels/{id} [delete]
func (h *NotifyHandler) DeleteTeamChannel(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	teamUser := middleware.GetTeamUser(c)
	if err := h.channelUsecase.Delete(c.Request().Context(), teamUser.Team.ID, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAITeamAuth
//	@Router			/api/v1/teams/notify/channels/{id}/test [post]
func (h *NotifyHandler) TestTeamChannel(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	teamUser := middleware.GetTeamUser(c)
	if err := h.channelUsecase.Test(c.Request().Context(), teamUser.Team.ID, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}


//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/notify/event-types [get]
func (h *NotifyHandler) ListEventTypes(c *web.Context, _ struct{}) error {
	_placeholder()
	return c.Success(h.eventTypes(c))
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/teams/notify/event-types [get]
func _placeholder() {}

func (h *NotifyHandler) eventTypes(c *web.Context) []consts.NotifyEventTypeInfo {
	if h.serverConfigProvider == nil {
		return consts.NotifyEventTypesForRegion("")
	}
	info, err := h.serverConfigProvider.GetServerConfig(c.Request().Context())
	if err != nil {
		h.logger.WarnContext(c.Request().Context(), "failed to get server config for notify event labels", "error", err)
		return consts.NotifyEventTypesForRegion("")
	}
	return consts.NotifyEventTypesForRegion(string(info.Region))
}
