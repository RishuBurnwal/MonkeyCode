package middleware

import (
	"fmt"
	"log/slog"
	"time"

	"github.com/labstack/echo/v4"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
)

type TargetActiveMiddleware struct {
	logger     *slog.Logger
	activeRepo domain.UserActiveRepo
}

func NewTargetActiveMiddleware(logger *slog.Logger, activeRepo domain.UserActiveRepo) *TargetActiveMiddleware {
	return &TargetActiveMiddleware{
		logger:     logger.With("module", "middleware.target_active"),
		activeRepo: activeRepo,
	}
}

func (t *TargetActiveMiddleware) TargetActive() echo.MiddlewareFunc {
	return func(next echo.HandlerFunc) echo.HandlerFunc {
		return func(c echo.Context) error {
			ctx := c.Request().Context()
			user := GetUser(c)

			if user != nil && t.activeRepo != nil {
				if err := t.activeRepo.RecordActiveRecord(
					ctx,
					consts.UserActiveKey,
					user.ID.String(),
					time.Now(),
				); err != nil {
					t.logger.WarnContext(ctx, "failed to record user active time", "error", err, "user_id", user.ID)
				}

				if err := t.activeRepo.RecordActiveIP(ctx, fmt.Sprintf("mcai:user:active:ip:%s", user.ID.String()), c.RealIP()); err != nil {
					t.logger.With("error", err, "user_id", user.ID).WarnContext(ctx, "failed to record active ip")
				}
			}
			return next(c)
		}
	}
}
