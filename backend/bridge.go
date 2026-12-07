package backend

import (
	"github.com/GoYoko/web"
	"github.com/GoYoko/web/locale"
	"github.com/labstack/echo/v4"
	"github.com/samber/do"
	"golang.org/x/text/language"

	"github.com/chaitin/MonkeyCode/backend/biz"
	hostrepo "github.com/chaitin/MonkeyCode/backend/biz/host/repo"
	hostusecase "github.com/chaitin/MonkeyCode/backend/biz/host/usecase"
	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/errcode"
	"github.com/chaitin/MonkeyCode/backend/pkg"
	"github.com/chaitin/MonkeyCode/backend/pkg/captcha"
	"github.com/chaitin/MonkeyCode/backend/pkg/tasker"
)

type BridgeOption func(*do.Injector)

func WithEmailSender(sender domain.EmailSender) BridgeOption {
	return func(i *do.Injector) {
		do.OverrideValue(i, sender)
	}
}

func WithPublicHost() BridgeOption {
	return func(i *do.Injector) {
		do.Provide(i, hostrepo.NewPublicHostRepo)
		do.Provide(i, hostusecase.NewPublicHostUsecase)
	}
}

func WithPrivilegeChecker(checker domain.PrivilegeChecker) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, checker)
	}
}

func WithModelHook(hook domain.ModelHook) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, hook)
	}
}

func WithTasker(t *tasker.Tasker[*domain.TaskSession]) BridgeOption {
	return func(i *do.Injector) {
		do.OverrideValue(i, t)
	}
}

func WithInternalHook(hook domain.InternalHook) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, hook)
	}
}

func WithTaskHook(hook domain.TaskHook) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, hook)
	}
}

func WithProjectHook(hook domain.ProjectHook) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, hook)
	}
}

func WithTeamHook(hook domain.TeamHook) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, hook)
	}
}

func WithSiteResolver(resolver domain.SiteResolver) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, resolver)
	}
}

func WithCaptcha(captcha *captcha.Captcha) BridgeOption {
	return func(i *do.Injector) {
		do.OverrideValue(i, captcha)
	}
}

func WithMemberManager(mm domain.MemberManager) BridgeOption {
	return func(i *do.Injector) {
		do.OverrideValue(i, mm)
	}
}

func WithServerConfigProvider(provider domain.ServerConfigProvider) BridgeOption {
	return func(i *do.Injector) {
		do.ProvideValue(i, provider)
	}
}

func WithPrivateNetworkBlocked(block bool) BridgeOption {
	return func(i *do.Injector) {
		cfg := do.MustInvoke[*config.Config](i)
		cfg.Security.BlockPrivateNetwork = block
	}
}

func Register(e *echo.Echo, dir string, opts ...BridgeOption) error {
	cfg, err := config.Init(dir)
	if err != nil {
		return err
	}

	injector := do.New()
	do.ProvideValue(injector, cfg)

	w := web.NewFromEcho(e)
	l := locale.NewLocalizerWithFile(language.Chinese, errcode.LocalFS, []string{"locale.zh.toml", "locale.en.toml"})
	w.SetLocale(l)

	if err := pkg.RegisterInfra(injector, w); err != nil {
		return err
	}

	for _, opt := range opts {
		opt(injector)
	}

	biz.RegisterAll(injector)
	biz.InvokeAll(injector)
	return nil
}
