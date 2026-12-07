package notify

import (
	"github.com/samber/do"

	v1 "github.com/chaitin/MonkeyCode/backend/biz/notify/handler/v1"
	"github.com/chaitin/MonkeyCode/backend/biz/notify/repo"
	"github.com/chaitin/MonkeyCode/backend/biz/notify/usecase"
)

func ProvideNotify(i *do.Injector) {
	do.Provide(i, repo.NewNotifyChannelRepo)
	do.Provide(i, repo.NewNotifySubscriptionRepo)
	do.Provide(i, repo.NewNotifySendLogRepo)
	do.Provide(i, usecase.NewNotifyChannelUsecase)
	do.Provide(i, usecase.NewWechatMPUsecase)
	do.Provide(i, v1.NewNotifyHandler)
	do.Provide(i, v1.NewWechatMPHandler)
	do.Provide(i, v1.NewWechatCallbackHandler)
}

func InvokeNotify(i *do.Injector) {
	do.MustInvoke[*v1.NotifyHandler](i)
	do.MustInvoke[*v1.WechatMPHandler](i)
	do.MustInvoke[*v1.WechatCallbackHandler](i)
}
