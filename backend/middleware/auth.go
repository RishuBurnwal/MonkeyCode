package middleware

import (
	"context"
	"log/slog"
	"net/http"

	"github.com/google/uuid"
	"github.com/labstack/echo/v4"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/session"
)

const (
	UserContextKey     = "user"
	TeamUserContextKey = "team_user"
)

func GetUser(ctx echo.Context) *domain.User {
	user, ok := ctx.Get(UserContextKey).(*domain.User)
	if !ok {
		return nil
	}
	return user
}

func SetUser(ctx echo.Context, user *domain.User) {
	ctx.Set(UserContextKey, user)
}

func GetTeamUser(ctx echo.Context) *domain.TeamUser {
	user, ok := ctx.Get(TeamUserContextKey).(*domain.TeamUser)
	if !ok {
		return nil
	}
	return user
}

func SetTeamUser(ctx echo.Context, user *domain.TeamUser) {
	ctx.Set(TeamUserContextKey, user)
}

func TeamAdminAuth(isAdmin func(ctx context.Context, teamID, userID uuid.UUID) bool) echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			teamUser := GetTeamUser(c)
			if teamUser == nil || teamUser.User == nil || teamUser.Team == nil {
				return c.String(http.StatusForbidden, "Forbidden")
			}

			if !isAdmin(c.Request().Context(), teamUser.GetTeamID(), teamUser.User.ID) {
				return c.String(http.StatusForbidden, "Forbidden")
			}

			return next(c)
		}
	}
}

type AuthMiddleware struct {
	Session *session.Session
	usecase domain.UserUsecase
	logger  *slog.Logger
}

func NewAuthMiddleware(
	sess *session.Session,
	usecase domain.UserUsecase,
	logger *slog.Logger,
) *AuthMiddleware {
	return &AuthMiddleware{
		Session: sess,
		usecase: usecase,
		logger:  logger.With("module", "AuthMiddleware"),
	}
}

func (a *AuthMiddleware) Auth() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			ctx := c.Request().Context()

			user, err := session.Get[*domain.User](a.Session, c, consts.MonkeyCodeAISession)
			if err != nil {
				a.logger.DebugContext(ctx, "get user session failed", "error", err)
				return c.String(http.StatusUnauthorized, "Unauthorized")
			}

			if user == nil {
				a.logger.DebugContext(ctx, "no user found, skipping auth")
				return c.String(http.StatusUnauthorized, "Unauthorized")
			}

			SetUser(c, user)
			return next(c)
		}
	}
}

func (a *AuthMiddleware) Check() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			ctx := c.Request().Context()

			user, err := session.Get[*domain.User](a.Session, c, consts.MonkeyCodeAISession)
			if err != nil {
				a.logger.DebugContext(ctx, "get user session failed", "error", err)
				return next(c)
			}

			if user == nil {
				a.logger.DebugContext(ctx, "no user found, skipping auth")
				return next(c)
			}

			SetUser(c, user)
			return next(c)
		}
	}
}

func (a *AuthMiddleware) TeamAuth() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			ctx := c.Request().Context()

			user, err := session.Get[*domain.User](a.Session, c, consts.MonkeyCodeAITeamSession)
			if err != nil {
				a.logger.DebugContext(ctx, "get team session failed", "error", err)
				return c.String(http.StatusUnauthorized, "Unauthorized")
			}

			if user == nil {
				return c.String(http.StatusUnauthorized, "Unauthorized")
			}

			if user.Team == nil {
				return c.String(http.StatusUnauthorized, "User has no team")
			}

			SetTeamUser(c, &domain.TeamUser{
				User: user,
				Team: user.Team,
			})
			return next(c)
		}
	}
}

func (a *AuthMiddleware) TeamAuthCheck() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			ctx := c.Request().Context()

			user, err := session.Get[*domain.User](a.Session, c, consts.MonkeyCodeAITeamSession)
			if err != nil {
				a.logger.DebugContext(ctx, "get team session failed", "error", err)
				return c.String(http.StatusUnauthorized, "Unauthorized")
			}

			if user == nil {
				return c.String(http.StatusUnauthorized, "Unauthorized")
			}

			if user.Team == nil {
				return c.String(http.StatusUnauthorized, "User has no team")
			}

			SetTeamUser(c, &domain.TeamUser{
				User: user,
				Team: user.Team,
			})
			return next(c)
		}
	}
}
