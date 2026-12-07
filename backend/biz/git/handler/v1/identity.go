package v1

import (
	"log/slog"
	"net/url"

	"github.com/GoYoko/web"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
)

type GitIdentityHandler struct {
	usecase domain.GitIdentityUsecase
	logger  *slog.Logger
}

func NewGitIdentityHandler(i *do.Injector) (*GitIdentityHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)

	h := &GitIdentityHandler{
		usecase: do.MustInvoke[domain.GitIdentityUsecase](i),
		logger:  do.MustInvoke[*slog.Logger](i).With("module", "handler.git_identity"),
	}

	g := w.Group("/api/v1/users/git-identities")
	g.Use(auth.Auth(), targetActive.TargetActive())
	g.GET("", web.BaseHandler(h.List))
	g.GET("/:id", web.BindHandler(h.Get))
	g.POST("", web.BindHandler(h.Add))
	g.PUT("/:id", web.BindHandler(h.Update))
	g.DELETE("/:id", web.BindHandler(h.Delete))
	g.GET("/:identity_id/:escaped_repo_full_name/branches", web.BindHandler(h.ListBranches))

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/git-identities [get]
func (h *GitIdentityHandler) List(c *web.Context) error {
	user := middleware.GetUser(c)
	list, err := h.usecase.List(c.Request().Context(), user.ID)
	if err != nil {
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(list)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/git-identities/{id} [get]
func (h *GitIdentityHandler) Get(c *web.Context, req domain.GetGitIdentityReq) error {
	user := middleware.GetUser(c)
	identity, err := h.usecase.Get(c.Request().Context(), user.ID, req.ID, req.Flush, req.Page, req.Size, req.Keyword)
	if err != nil {
		return err
	}
	return c.Success(identity)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/git-identities [post]
func (h *GitIdentityHandler) Add(c *web.Context, req domain.AddGitIdentityReq) error {
	user := middleware.GetUser(c)
	identity, err := h.usecase.Add(c.Request().Context(), user.ID, &req)
	if err != nil {
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(identity)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/git-identities/{id} [put]
func (h *GitIdentityHandler) Update(c *web.Context, req domain.UpdateGitIdentityReq) error {
	user := middleware.GetUser(c)
	if err := h.usecase.Update(c.Request().Context(), user.ID, &req); err != nil {
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/git-identities/{id} [delete]
func (h *GitIdentityHandler) Delete(c *web.Context, req domain.DeleteGitIdentityReq) error {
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
//	@Router			/api/v1/users/git-identities/{identity_id}/{escaped_repo_full_name}/branches [get]
func (h *GitIdentityHandler) ListBranches(c *web.Context, req domain.ListBranchesReq) error {
	user := middleware.GetUser(c)

	repoFullName, err := url.PathUnescape(req.EscapedRepoFullName)
	if err != nil {
		return errcode.ErrInvalidParameter.Wrap(err)
	}

	branches, err := h.usecase.ListBranches(c.Request().Context(), user.ID, req.IdentityID, repoFullName, req.Page, req.PerPage)
	if err != nil {
		return err
	}
	return c.Success(branches)
}
