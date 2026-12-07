package host

import (
	"github.com/samber/do"

	v1 "github.com/chaitin/MonkeyCode/backend/biz/host/handler/v1"
	"github.com/chaitin/MonkeyCode/backend/biz/host/repo"
	"github.com/chaitin/MonkeyCode/backend/biz/host/usecase"
)

func ProvideHost(i *do.Injector) {
	do.Provide(i, repo.NewHostRepo)
	do.Provide(i, usecase.NewHostUsecase)
	do.Provide(i, v1.NewHostHandler)
	do.Provide(i, v1.NewInternalHostHandler)
}

func InvokeHost(i *do.Injector) {
	do.MustInvoke[*v1.HostHandler](i)
	do.MustInvoke[*v1.InternalHostHandler](i)
}
