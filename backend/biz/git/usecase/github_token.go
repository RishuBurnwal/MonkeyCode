package usecase

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/domain"
)

type GithubAccessTokenUsecase struct {
	repo   domain.GitIdentityRepo
	logger *slog.Logger
}

func NewGithubAccessTokenUsecase(i *do.Injector) (*GithubAccessTokenUsecase, error) {
	return &GithubAccessTokenUsecase{
		repo:   do.MustInvoke[domain.GitIdentityRepo](i),
		logger: do.MustInvoke[*slog.Logger](i).With("module", "GithubAccessTokenUsecase"),
	}, nil
}

func (u *GithubAccessTokenUsecase) GetValidAccessToken(ctx context.Context, identityID uuid.UUID) (string, error) {
	identity, err := u.repo.Get(ctx, identityID)
	if err != nil {
		u.logger.ErrorContext(ctx, "failed to get git identity", "error", err, "identity_id", identityID)
		return "", fmt.Errorf("get git identity: %w", err)
	}
	if identity.AccessToken == "" {
		return "", fmt.Errorf("git identity %s has no access token", identityID)
	}
	return identity.AccessToken, nil
}
