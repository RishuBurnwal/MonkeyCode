package user

import (
	"github.com/samber/do"

	v1 "github.com/chaitin/MonkeyCode/backend/biz/user/handler/v1"
	"github.com/chaitin/MonkeyCode/backend/biz/user/repo"
	"github.com/chaitin/MonkeyCode/backend/biz/user/usecase"
)

func ProvideUser(i *do.Injector) {
	do.Provide(i, repo.NewUserRepo)
	do.Provide(i, repo.NewOAuthLoginRepo)
	do.Provide(i, repo.NewUserActiveRepo)
	do.Provide(i, usecase.NewUserUsecase)
	do.Provide(i, usecase.NewOAuthLoginUsecase)
	do.Provide(i, v1.NewAuthHandler)
}

func InvokeUser(i *do.Injector) {
	do.MustInvoke[*v1.AuthHandler](i)
}
