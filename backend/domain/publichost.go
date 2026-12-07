package domain

import (
	"context"

	"github.com/chaitin/MonkeyCode/backend/db"
)

type PublicHostUsecase interface {
	PickHost(ctx context.Context) (*Host, error)
}

type PublicHostRepo interface {
	All(ctx context.Context) ([]*db.Host, error)
}
