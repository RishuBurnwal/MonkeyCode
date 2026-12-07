package v1

import (
	"fmt"
	"io"
	"log/slog"

	"github.com/GoYoko/web"
	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type ProjectHandler struct {
	usecase domain.ProjectUsecase
	logger  *slog.Logger
}

func NewProjectHandler(i *do.Injector) (*ProjectHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &ProjectHandler{
		usecase: do.MustInvoke[domain.ProjectUsecase](i),
		logger:  do.MustInvoke[*slog.Logger](i).With("module", "handler.project"),
	}

	g := w.Group("/api/v1/users/projects")
	g.Use(auth.Auth(), targetActive.TargetActive())
	g.GET("", web.BindHandler(h.List))
	g.GET("/:id", web.BindHandler(h.Get))
	g.POST("", web.BindHandler(h.Create))
	g.PUT("/:id", web.BindHandler(h.Update))
	g.DELETE("/:id", web.BindHandler(h.Delete))

	gi := w.Group("/api/v1/users/projects/:id/issues")
	gi.Use(auth.Auth(), targetActive.TargetActive())
	gi.GET("", web.BindHandler(h.ListIssues))
	gi.POST("", web.BindHandler(h.CreateIssue))
	gi.PUT("/:issue_id", web.BindHandler(h.UpdateIssue))
	gi.DELETE("/:issue_id", web.BindHandler(h.DeleteIssue))

	gic := w.Group("/api/v1/users/projects/:id/issues/:issue_id/comments")
	gic.Use(auth.Auth(), targetActive.TargetActive())
	gic.GET("", web.BindHandler(h.ListIssueComments))
	gic.POST("", web.BindHandler(h.CreateIssueComment))

	gc := w.Group("/api/v1/users/projects/:id/collaborators")
	gc.Use(auth.Auth(), targetActive.TargetActive())
	gc.GET("", web.BindHandler(h.ListCollaborators))

	gt := w.Group("/api/v1/users/projects/:id/tree")
	gt.Use(auth.Auth(), targetActive.TargetActive())
	gt.GET("", web.BindHandler(h.GetProjectTree))
	gt.GET("/blob", web.BindHandler(h.GetProjectBlob))
	gt.GET("/logs", web.BindHandler(h.GetProjectLogs))
	gt.GET("/archive", web.BindHandler(h.GetProjectArchive))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects [get]
func (h *ProjectHandler) List(c *web.Context, req domain.CursorReq) error {
	if req.Limit <= 0 {
		req.Limit = 100
	}
	user := middleware.GetUser(c)
	resp, err := h.usecase.List(c.Request().Context(), user.ID, req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id} [get]
func (h *ProjectHandler) Get(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Get(c.Request().Context(), user.ID, req.ID)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects [post]
func (h *ProjectHandler) Create(c *web.Context, req domain.CreateProjectReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Create(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id} [put]
func (h *ProjectHandler) Update(c *web.Context, req domain.UpdateProjectReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.Update(c.Request().Context(), user, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id} [delete]
func (h *ProjectHandler) Delete(c *web.Context, req domain.IDReq[uuid.UUID]) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Delete(c.Request().Context(), user.ID, req.ID); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/issues [get]
func (h *ProjectHandler) ListIssues(c *web.Context, req domain.ListIssuesReq) error {
	if req.Limit <= 0 {
		req.Limit = 100
	}
	user := middleware.GetUser(c)
	resp, err := h.usecase.ListIssues(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/issues [post]
func (h *ProjectHandler) CreateIssue(c *web.Context, req domain.CreateIssueReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.CreateIssue(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/issues/{issue_id} [put]
func (h *ProjectHandler) UpdateIssue(c *web.Context, req domain.UpdateIssueReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.UpdateIssue(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/issues/{issue_id} [delete]
func (h *ProjectHandler) DeleteIssue(c *web.Context, req domain.DeleteIssueReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.DeleteIssue(c.Request().Context(), user.ID, &req); err != nil {
		return err
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/issues/{issue_id}/comments [get]
func (h *ProjectHandler) ListIssueComments(c *web.Context, req domain.ListIssueCommentsReq) error {
	if req.Limit <= 0 {
		req.Limit = 100
	}
	user := middleware.GetUser(c)
	resp, err := h.usecase.ListIssueComments(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/issues/{issue_id}/comments [post]
func (h *ProjectHandler) CreateIssueComment(c *web.Context, req domain.CreateIssueCommentReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.CreateIssueComment(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/collaborators [get]
func (h *ProjectHandler) ListCollaborators(c *web.Context, req domain.ListCollaboratorsReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.ListCollaborators(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/tree [get]
func (h *ProjectHandler) GetProjectTree(c *web.Context, req domain.GetProjectTreeReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.GetProjectTree(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/tree/blob [get]
func (h *ProjectHandler) GetProjectBlob(c *web.Context, req domain.GetProjectBlobReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.GetProjectBlob(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/tree/logs [get]
func (h *ProjectHandler) GetProjectLogs(c *web.Context, req domain.GetProjectLogsReq) error {
	user := middleware.GetUser(c)
	resp, err := h.usecase.GetProjectLogs(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		application/zip
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/projects/{id}/tree/archive [get]
func (h *ProjectHandler) GetProjectArchive(c *web.Context, req domain.GetProjectArchiveReq) error {
	user := middleware.GetUser(c)

	if req.Ref == "" {
		req.Ref = "master"
	}

	resp, err := h.usecase.GetProjectArchive(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	defer resp.Reader.Close()

	c.Response().Header().Set("Content-Disposition", "attachment")
	if resp.ContentType != "" {
		c.Response().Header().Set("Content-Type", resp.ContentType)
	} else {
		c.Response().Header().Set("Content-Type", "application/zip")
	}
	if resp.ContentLength > 0 {
		c.Response().Header().Set("Content-Length", fmt.Sprintf("%d", resp.ContentLength))
	}

	_, err = io.Copy(c.Response().Writer, resp.Reader)
	return err
}
