package v1

import (
	"fmt"
	"log/slog"
	"net/http"

	"github.com/GoYoko/web"
	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/middleware"
	"github.com/chaitin/MonkeyCode/backend/pkg/captcha"
)

type AuthHandler struct {
	config         *config.Config
	logger         *slog.Logger
	usecase        domain.UserUsecase
	oauthUsecase   domain.OAuthLoginUsecase
	teamUsecase    domain.TeamGroupUserUsecase
	oidcUsecase    domain.TeamOIDCLoginUsecase
	redis          *redis.Client
	authMiddleware *middleware.AuthMiddleware
	captcha        *captcha.Captcha
}

func NewAuthHandler(i *do.Injector) (*AuthHandler, error) {
	w := do.MustInvoke[*web.Web](i)
	cfg := do.MustInvoke[*config.Config](i)
	logger := do.MustInvoke[*slog.Logger](i)
	usecase := do.MustInvoke[domain.UserUsecase](i)
	teamUsecase := do.MustInvoke[domain.TeamGroupUserUsecase](i)
	redisClient := do.MustInvoke[*redis.Client](i)
	auth := do.MustInvoke[*middleware.AuthMiddleware](i)
	targetActive := do.MustInvoke[*middleware.TargetActiveMiddleware](i)
	captchaSvc := do.MustInvoke[*captcha.Captcha](i)
	oauthUsecase, _ := do.Invoke[domain.OAuthLoginUsecase](i)
	oidcUsecase, _ := do.Invoke[domain.TeamOIDCLoginUsecase](i)

	h := &AuthHandler{
		config:         cfg,
		logger:         logger.With("module", "auth.handler"),
		usecase:        usecase,
		oauthUsecase:   oauthUsecase,
		teamUsecase:    teamUsecase,
		oidcUsecase:    oidcUsecase,
		redis:          redisClient,
		authMiddleware: auth,
		captcha:        captchaSvc,
	}

	v1 := w.Group("/api/v1/users")

	v1.PUT("/passwords/reset-request", web.BindHandler(h.SendResetPasswordEmail))
	v1.GET("/passwords/accounts/:token", web.BindHandler(h.GetAccountInfo))
	v1.PUT("/passwords/reset", web.BindHandler(h.ResetPassword))

	v1.POST("/password-login", web.BindHandler(h.PasswordLogin), targetActive.TargetActive())
	v1.GET("/oauth/:provider/login", web.BindHandler(h.OAuthLogin), targetActive.TargetActive())
	v1.GET("/oauth/:provider/callback", web.BindHandler(h.OAuthCallback), targetActive.TargetActive())
	v1.GET("/oidc/login", web.BindHandler(h.OIDCLogin), targetActive.TargetActive())
	v1.GET("/oidc/callback", web.BindHandler(h.OIDCCallback), targetActive.TargetActive())
	v1.GET("/oidc/default-team", web.BaseHandler(h.OIDCDefaultPublicConfig), targetActive.TargetActive())
	v1.GET("/oidc/teams/:team_id", web.BindHandler(h.OIDCPublicConfig), targetActive.TargetActive())
	v1.PUT("", web.BindHandler(h.Update), auth.Auth(), targetActive.TargetActive())
	v1.PUT("/passwords/change", web.BindHandler(h.ChangePassword), auth.Check(), targetActive.TargetActive())
	v1.GET("/status", web.BaseHandler(h.Status), auth.Check(), targetActive.TargetActive())
	v1.POST("/logout", web.BaseHandler(h.Logout), auth.Auth(), targetActive.TargetActive())
	v1.GET("/members", web.BindHandler(h.MemberList), auth.Auth(), targetActive.TargetActive())

	v1.PUT("/email/bind-request", web.BindHandler(h.SendBindEmailVerification), auth.Auth(), targetActive.TargetActive())
	v1.GET("/email/verify", web.BindHandler(h.VerifyBindEmail), targetActive.TargetActive())

	return h, nil
}

//
//	@Accept			json
//	@Produce		json
//	@Router			/api/v1/users/oidc/login [get]
func (h *AuthHandler) OIDCLogin(c *web.Context, req domain.TeamOIDCLoginReq) error {
	if h.oidcUsecase == nil {
		return errcode.ErrOIDCDisabled
	}
	authURL, err := h.oidcUsecase.StartLogin(c.Request().Context(), req.TeamID)
	if err != nil {
		return err
	}
	return c.Redirect(http.StatusFound, authURL)
}

//
//	@Accept			json
//	@Produce		json
//	@Router			/api/v1/users/oidc/callback [get]
func (h *AuthHandler) OIDCCallback(c *web.Context, req domain.TeamOIDCCallbackReq) error {
	if h.oidcUsecase == nil {
		return errcode.ErrOIDCDisabled
	}
	user, err := h.oidcUsecase.HandleCallback(c.Request().Context(), &req)
	if err != nil {
		return err
	}
	_, err = h.authMiddleware.Session.Save(c, consts.MonkeyCodeAISession, user.ID, user)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "save oidc session failed", "error", err)
		return errcode.ErrInternalServer
	}
	return c.Redirect(http.StatusFound, "/console/")
}

//
//	@Accept			json
//	@Produce		json
//	@Success		200		{object}	web.Resp{data=domain.TeamOIDCPublicConfigResp}
//	@Router			/api/v1/users/oidc/teams/{team_id} [get]
func (h *AuthHandler) OIDCPublicConfig(c *web.Context, req domain.TeamOIDCPublicConfigReq) error {
	if h.oidcUsecase == nil {
		return c.Success(&domain.TeamOIDCPublicConfigResp{TeamID: req.TeamID})
	}
	resp, err := h.oidcUsecase.PublicConfig(c.Request().Context(), req.TeamID)
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Success		200	{object}	web.Resp{data=domain.TeamOIDCPublicConfigResp}
//	@Router			/api/v1/users/oidc/default-team [get]
func (h *AuthHandler) OIDCDefaultPublicConfig(c *web.Context) error {
	if h.oidcUsecase == nil {
		return c.Success(&domain.TeamOIDCPublicConfigResp{})
	}
	resp, err := h.oidcUsecase.DefaultPublicConfig(c.Request().Context())
	if err != nil {
		return err
	}
	return c.Success(resp)
}

//
//	@Accept			json
//	@Produce		json
//	@Success		200				{object}	web.Resp{data=domain.OAuthLoginResp}
//	@Router			/api/v1/users/oauth/{provider}/login [get]
func (h *AuthHandler) OAuthLogin(c *web.Context, req domain.OAuthLoginReq) error {
	if h.oauthUsecase == nil {
		return errcode.ErrOAuthLoginProviderDisabled
	}
	authURL, err := h.oauthUsecase.StartOAuthLogin(c.Request().Context(), req.Provider, req.RedirectURL)
	if err != nil {
		return err
	}
	return c.Success(domain.OAuthLoginResp{AuthURL: authURL})
}

func (h *AuthHandler) OAuthCallback(c *web.Context, req domain.OAuthCallbackReq) error {
	if h.oauthUsecase == nil {
		return c.Redirect(http.StatusFound, "/login?oauth_error=provider_disabled")
	}
	resp, err := h.oauthUsecase.HandleOAuthCallback(c.Request().Context(), req.Provider, req.Code, req.State)
	if err != nil {
		h.logger.WarnContext(c.Request().Context(), "oauth callback failed", "provider", req.Provider, "error", err)
		return c.Redirect(http.StatusFound, "/login?oauth_error="+oauthErrorCode(err))
	}
	if resp == nil || resp.User == nil {
		return c.Redirect(http.StatusFound, "/login?oauth_error=login_failed")
	}
	if _, err := h.authMiddleware.Session.Save(c, consts.MonkeyCodeAISession, resp.User.ID, resp.User); err != nil {
		h.logger.ErrorContext(c.Request().Context(), "save oauth login session failed", "error", err)
		return errcode.ErrInternalServer
	}
	return c.Redirect(http.StatusFound, resp.RedirectURL)
}

func oauthErrorCode(err error) string {
	switch err {
	case errcode.ErrOAuthLoginProviderDisabled:
		return "provider_disabled"
	case errcode.ErrOAuthLoginStateInvalid:
		return "state_invalid"
	case errcode.ErrOAuthLoginEmailRequired:
		return "email_required"
	case errcode.ErrOAuthLoginEmailUnverified:
		return "email_unverified"
	default:
		return "login_failed"
	}
}

//
//	@Accept			json
//	@Produce		json
//	@Success		200	{object}	domain.TeamUserInfo
//	@Router			/api/v1/users/password-login [post]
func (h *AuthHandler) PasswordLogin(c *web.Context, req domain.TeamLoginReq) error {
	ctx := c.Request().Context()
	if !h.captcha.ValidateToken(ctx, req.CaptchaToken) {
		return errcode.ErrForbidden
	}

	user, err := h.usecase.PasswordLogin(ctx, &req)
	if err != nil {
		h.logger.WarnContext(ctx, "password login failed", "email", req.Email, "error", err)
		return errcode.ErrLoginFailed
	}
	if user.IsBlocked {
		return errcode.ErrUserBlocked
	}

	_, err = h.authMiddleware.Session.Save(c, consts.MonkeyCodeAISession, user.ID, user)
	if err != nil {
		h.logger.ErrorContext(ctx, "save session failed", "error", err)
		return errcode.ErrInternalServer
	}

	return c.Success(user)
}

//
//	@Accept			multipart/form-data
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Success		200			{object}	web.Resp{data=domain.UpdateUserResp}
//	@Router			/api/v1/users [put]
func (h *AuthHandler) Update(c *web.Context, req domain.UpdateUserReq) error {
	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	updated, err := h.usecase.Update(c.Request().Context(), user.ID, req.AvatarURL, req)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "update user failed", "error", err, "user_id", user.ID)
		return err
	}

	return c.Success(domain.UpdateUserResp{
		User:    updated,
		Message: "success",
		Success: true,
	})
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Router			/api/v1/users/members [get]
func (h *AuthHandler) MemberList(c *web.Context, _ domain.UserMemberListReq) error {
	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	teamInfo, err := h.usecase.GetUserWithTeams(c.Request().Context(), user.ID)
	if err != nil {
		return err
	}

	users := make(domain.TeamMembersResp, 0)
	seen := make(map[uuid.UUID]struct{})
	for _, team := range teamInfo.Teams {
		teamUser := &domain.TeamUser{
			User: user,
			Team: &domain.Team{
				ID:   team.TeamID,
				Name: team.TeamName,
			},
		}
		resp, err := h.teamUsecase.MemberList(c.Request().Context(), teamUser, &domain.MemberListReq{
			Role: consts.TeamMemberRoleUser,
		})
		if err != nil {
			return err
		}
		for _, member := range resp.Members {
			if member.User == nil {
				continue
			}
			if _, ok := seen[member.User.ID]; ok {
				continue
			}
			seen[member.User.ID] = struct{}{}
			users = append(users, member.User)
		}
	}

	return c.Success(users)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Success		200	{object}	web.Resp{}
//	@Router			/api/v1/users/passwords/change [put]
func (h *AuthHandler) ChangePassword(c *web.Context, req domain.ChangePasswordReq) error {
	ctx := c.Request().Context()

	if err := req.Validate(); err != nil {
		return err
	}

	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	err := h.usecase.ChangePassword(ctx, user.ID, &req, false)
	if err != nil {
		h.logger.ErrorContext(ctx, "change password failed", "userID", user.ID, "error", err)
		return errcode.ErrChangePasswordFailed
	}

	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Success		200	{object}	map[string]string
//	@Router			/api/v1/users/logout [post]
func (h *AuthHandler) Logout(c *web.Context) error {
	ctx := c.Request().Context()

	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	err := h.authMiddleware.Session.Del(c, consts.MonkeyCodeAISession, user.ID)
	if err != nil {
		h.logger.ErrorContext(ctx, "delete session failed", "error", err)
	}

	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Router			/api/v1/users/status [get]
func (h *AuthHandler) Status(c *web.Context) error {
	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	if user.IsBlocked {
		return errcode.ErrUnauthorized
	}

	teamUser, err := h.usecase.GetUserWithTeams(c.Request().Context(), user.ID)
	if err != nil {
		return errcode.ErrDatabaseQuery
	}

	if teamUser != nil {
		teamUser.User.Token = ""
	}

	return c.Success(teamUser)
}

//
//	@Accept			json
//	@Produce		json
//	@Router			/api/v1/users/passwords/reset-request [put]
func (h *AuthHandler) SendResetPasswordEmail(c *web.Context, req domain.ResetUserPasswordEmailReq) error {
	ctx := c.Request().Context()
	if err := req.Validate(); err != nil {
		return err
	}
	if !h.captcha.ValidateToken(ctx, req.CaptchaToken) {
		return errcode.ErrForbidden
	}

	err := h.usecase.SendResetPasswordEmail(ctx, &req)
	if err != nil {
		h.logger.ErrorContext(ctx, "send reset password email failed", "error", err)
		return err
	}

	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Router			/api/v1/users/passwords/accounts/{token} [get]
func (h *AuthHandler) GetAccountInfo(c *web.Context, req domain.GetAccountInfoReq) error {
	ctx := c.Request().Context()
	logger := h.logger.With("fn", "GetAccountInfo", "token", req.Token)
	key := fmt.Sprintf("reset_password_token:%s", req.Token)
	userId, err := h.redis.Get(ctx, key).Result()
	if err != nil {
		logger.With("error", err).ErrorContext(ctx, "failed to get reset token")
		return errcode.ErrInvalidToken.Wrap(err)
	}

	id, err := uuid.Parse(userId)
	if err != nil {
		logger.With("error", err).ErrorContext(ctx, "failed to parse user id")
		return errcode.ErrInvalidToken.Wrap(err)
	}

	user, err := h.usecase.GetUserWithTeams(ctx, id)
	if err != nil {
		logger.ErrorContext(ctx, "get user with teams failed", "error", err, "user_id", id)
		return errcode.ErrDatabaseQuery.Wrap(err)
	}

	logger.With("user", user).DebugContext(ctx, "get account info by token")

	if user == nil {
		return errcode.ErrNotFound
	}

	if user.User.IsBlocked {
		return errcode.ErrUserBlocked
	}

	if user.User != nil {
		user.User.Token = ""
	}

	return c.Success(user)
}

//
//	@Accept			json
//	@Produce		json
//	@Success		200	{object}	web.Resp{}
//	@Router			/api/v1/users/passwords/reset [put]
func (h *AuthHandler) ResetPassword(c *web.Context, req domain.ResetUserPasswordReq) error {
	if err := req.Validate(); err != nil {
		return err
	}
	key := fmt.Sprintf("reset_password_token:%s", req.Token)
	userID, err := h.redis.Get(c.Request().Context(), key).Result()
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "get redis key failed", "token", req.Token, "error", err)
		return errcode.ErrResetPasswordFailed.Wrap(err)
	}
	id, err := uuid.Parse(userID)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "invalid token", "userID", userID, "error", err)
		return errcode.ErrResetPasswordFailed.Wrap(err)
	}

	teamUser, err := h.usecase.GetUserWithTeams(c.Request().Context(), id)
	if err != nil {
		return errcode.ErrDatabaseQuery.Wrap(err)
	}
	if teamUser.User.Role == consts.UserRoleEnterprise {
		h.logger.ErrorContext(c.Request().Context(), "enterprise not allowed to change password", "userID", userID)
		return errcode.ErrEnterpriseResetPasswordDenied
	}

	err = h.usecase.ChangePassword(c.Request().Context(), id, &domain.ChangePasswordReq{NewPassword: req.NewPassword}, true)
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "change password failed", "userID", userID, "error", err)
		return err
	}

	err = h.redis.Del(c.Request().Context(), key).Err()
	if err != nil {
		h.logger.ErrorContext(c.Request().Context(), "delete redis key failed", "userID", userID, "error", err)
		return errcode.ErrResetPasswordFailed.Wrap(err)
	}
	h.logger.InfoContext(c.Request().Context(), "delete redis key success", "userID", userID, "key", key)

	if err := h.authMiddleware.Session.Trunc(c.Request().Context(), consts.MonkeyCodeAISession, id); err != nil {
		return err
	}

	return c.Success(nil)
}

//
//	@Accept			json
//	@Produce		json
//	@Security		MonkeyCodeAIAuth
//	@Success		200	{object}	web.Resp{}
//	@Router			/api/v1/users/email/bind-request [put]
func (h *AuthHandler) SendBindEmailVerification(c *web.Context, req domain.SendBindEmailVerificationReq) error {
	user := middleware.GetUser(c)
	if user == nil {
		return errcode.ErrUnauthorized
	}

	err := h.usecase.SendBindEmailVerification(c.Request().Context(), user.ID, &req)
	if err != nil {
		return err
	}
	return c.Success(nil)
}

func (h *AuthHandler) VerifyBindEmail(c *web.Context, req domain.VerifyBindEmailReq) error {
	err := h.usecase.VerifyBindEmail(c.Request().Context(), req.Token)
	if err != nil {
		return err
	}
	return c.Redirect(http.StatusFound, h.config.Server.BaseURL)
}
