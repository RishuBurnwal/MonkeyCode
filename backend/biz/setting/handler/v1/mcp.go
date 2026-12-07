package v1

import (
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type MCPHandler struct {
	usecase domain.UserMCPUsecase
	logger  *slog.Logger
}

func NewMCPHandler(i *do.Injector) (*MCPHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.UserMCPUsecase](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &MCPHandler{
		logger:  logger.With("component", "handler.mcp"),
		usecase: usecase,
	}

	v1 := w.Group("/api/v1/users/mcp")
	v1.Use(auth.Auth(), targetActive.TargetActive())
	v1.GET("/upstreams", web.BindHandler(h.ListUpstreams))
	v1.POST("/upstreams", web.BindHandler(h.CreateUpstream))
	v1.PUT("/upstreams/:id", web.BindHandler(h.UpdateUpstream))
	v1.DELETE("/upstreams/:id", web.BindHandler(h.DeleteUpstream))
	v1.POST("/upstreams/:id/sync", web.BindHandler(h.SyncUpstream))
	v1.PUT("/tools/:id", web.BindHandler(h.UpdateToolSetting))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/mcp/upstreams [get]
func (h *MCPHandler) ListUpstreams(c *web.Context, req domain.CursorReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.ListUpstreams(c.Request().Context(), user.ID, req)
	if err != nil {
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/mcp/upstreams [post]
func (h *MCPHandler) CreateUpstream(c *web.Context, req domain.CreateUserMCPUpstreamReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.CreateUpstream(c.Request().Context(), user.ID, req)
	if err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Param			id	path		string							true	"MCP Upstream ID"
//	@Router			/api/v1/users/mcp/upstreams/{id} [put]
func (h *MCPHandler) UpdateUpstream(c *web.Context, req domain.UpdateUserMCPUpstreamReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.UpdateUpstream(c.Request().Context(), user.ID, req.ID, req); err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Param			id	path		string		true	"MCP Upstream ID"
//	@Router			/api/v1/users/mcp/upstreams/{id} [delete]
func (h *MCPHandler) DeleteUpstream(c *web.Context, req domain.DeleteUserMCPUpstreamReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.DeleteUpstream(c.Request().Context(), user.ID, req.ID); err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Param			id	path		string		true	"MCP Upstream ID"
//	@Router			/api/v1/users/mcp/upstreams/{id}/sync [post]
func (h *MCPHandler) SyncUpstream(c *web.Context, req domain.SyncUserMCPUpstreamReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.SyncUpstream(c.Request().Context(), user.ID, req.ID); err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Param			id	path		string								true	"MCP Tool ID"
//	@Router			/api/v1/users/mcp/tools/{id} [put]
func (h *MCPHandler) UpdateToolSetting(c *web.Context, req domain.UpdateUserMCPToolSettingReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.UpdateToolSetting(c.Request().Context(), user.ID, req.ID, req.Enabled); err != nil {
		return errcode.ErrDatabaseOperation.Wrap(err)
	}
	return c.Success(nil)
}
