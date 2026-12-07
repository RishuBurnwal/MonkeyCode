package setting

import (
	"github.com/samber/do"

	v1 "github.com/chaitin/MonkeyCode/backend/biz/setting/handler/v1"
	"github.com/chaitin/MonkeyCode/backend/biz/setting/repo"
	"github.com/chaitin/MonkeyCode/backend/biz/setting/usecase"
)

func ProvideSetting(i *do.Injector) {
	do.Provide(i, repo.NewModelRepo)
	do.Provide(i, repo.NewImageRepo)
	do.Provide(i, repo.NewMCPRepo)
	do.Provide(i, repo.NewAgentSettingsRepo)
	do.Provide(i, usecase.NewModelUsecase)
	do.Provide(i, usecase.NewImageUsecase)
	do.Provide(i, usecase.NewUserMCPSyncClient)
	do.Provide(i, usecase.NewUserMCPUsecase)
	do.Provide(i, usecase.NewAgentSettingsUsecase)
	do.Provide(i, v1.NewModelHandler)
	do.Provide(i, v1.NewImageHandler)
	do.Provide(i, v1.NewMCPHandler)
	do.Provide(i, v1.NewAgentSettingsHandler)
}

func InvokeSetting(i *do.Injector) {
	do.MustInvoke[*v1.ModelHandler](i)
	do.MustInvoke[*v1.ImageHandler](i)
	do.MustInvoke[*v1.MCPHandler](i)
	do.MustInvoke[*v1.AgentSettingsHandler](i)
}
