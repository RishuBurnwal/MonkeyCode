package usecase

import (
	"context"

	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/domain"
)

// ManagerPath is the console route that hosts the manager (admin) panel.
const ManagerPath = "/manager"

type adminPanelUsecase struct {
	cfg      *config.Config
	provider domain.ServerConfigProvider
}

func NewAdminPanelUsecase(i *do.Injector) (domain.AdminPanelUsecase, error) {
	u := &adminPanelUsecase{cfg: do.MustInvoke[*config.Config](i)}
	if p, err := do.Invoke[domain.ServerConfigProvider](i); err == nil {
		u.provider = p
	}
	return u, nil
}

func (u *adminPanelUsecase) Get(ctx context.Context) (*domain.AdminPanel, error) {
	edition := string(domain.ProductEditionPrivate)
	if u.provider != nil {
		if sc, err := u.provider.GetServerConfig(ctx); err == nil && sc.Edition != "" {
			edition = string(sc.Edition)
		}
	}
	return &domain.AdminPanel{
		Edition:       edition,
		ManagerPath:   ManagerPath,
		AdminEmail:    u.cfg.InitTeam.Email,
		AdminPassword: u.cfg.InitTeam.Password,
	}, nil
}
