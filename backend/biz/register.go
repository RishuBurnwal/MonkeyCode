package biz

import (
	"context"

	"github.com/google/uuid"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/biz/agentresource"
	"github.com/chaitin/MonkeyCode/backend/biz/file"
	"github.com/chaitin/MonkeyCode/backend/biz/git"
	"github.com/chaitin/MonkeyCode/backend/biz/host"
	hostrepo "github.com/chaitin/MonkeyCode/backend/biz/host/repo"
	hostusecase "github.com/chaitin/MonkeyCode/backend/biz/host/usecase"
	"github.com/chaitin/MonkeyCode/backend/biz/llmproxy"
	"github.com/chaitin/MonkeyCode/backend/biz/mcphub"
	"github.com/chaitin/MonkeyCode/backend/biz/notify"
	"github.com/chaitin/MonkeyCode/backend/biz/plugin"
	"github.com/chaitin/MonkeyCode/backend/biz/project"
	"github.com/chaitin/MonkeyCode/backend/biz/public"
	"github.com/chaitin/MonkeyCode/backend/biz/server"
	"github.com/chaitin/MonkeyCode/backend/biz/setting"
	"github.com/chaitin/MonkeyCode/backend/biz/skill"
	"github.com/chaitin/MonkeyCode/backend/biz/soul"
	"github.com/chaitin/MonkeyCode/backend/biz/static"
	"github.com/chaitin/MonkeyCode/backend/biz/subscription"
	"github.com/chaitin/MonkeyCode/backend/biz/task"
	"github.com/chaitin/MonkeyCode/backend/biz/team"
	teamusecase "github.com/chaitin/MonkeyCode/backend/biz/team/usecase"
	"github.com/chaitin/MonkeyCode/backend/biz/uploader"
	"github.com/chaitin/MonkeyCode/backend/biz/user"
	"github.com/chaitin/MonkeyCode/backend/biz/vmidle"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/domain"
)

// RegisterAll registers every biz module.
// It runs in two phases: Provide (lazy registration) first, then Invoke (resolve dependencies), to avoid circular dependencies between modules.
func RegisterAll(i *do.Injector) error {
	notify.ProvideNotify(i)
	public.ProvidePublic(i)
	user.ProvideUser(i)
	setting.ProvideSetting(i)
	team.ProvideTeam(i)
	host.ProvideHost(i)
	agentresource.ProvideAgentResource(i)
	task.ProvideTask(i)
	git.ProvideGit(i)
	project.ProvideProject(i)
	file.ProvideFile(i)
	vmidle.ProvideVMIdle(i)
	skill.ProvideSkill(i)
	plugin.ProvidePlugin(i)
	server.ProvideServer(i)
	return nil
}

func InvokeAll(i *do.Injector) {
	notify.InvokeNotify(i)
	public.InvokePublic(i)
	user.InvokeUser(i)
	setting.InvokeSetting(i)
	team.InvokeTeam(i)
	host.InvokeHost(i)
	task.InvokeTask(i)
	git.InvokeGit(i)
	project.InvokeProject(i)
	file.InvokeFile(i)
	vmidle.InvokeVMIdle(i)
	skill.InvokeSkill(i)
	plugin.InvokePlugin(i)
	server.InvokeServer(i)
}

// RegisterOpenSource registers the modules used only by the open-source project.
func RegisterOpenSource(i *do.Injector) {
	subscription.ProvideSubscription(i)
	uploader.ProvideUploader(i)
	llmproxy.ProvideLLMProxy(i)
	mcphub.ProvideMCPHub(i)
	static.ProviderStatic(i)
	do.ProvideValue[domain.TaskHook](i, &taskhook{})

	// Optional bridge services that the OSS single-binary server still
	// exercises through built-in handlers.
	if _, err := do.Invoke[domain.PublicHostUsecase](i); err != nil {
		do.Provide(i, hostrepo.NewPublicHostRepo)
		do.Provide(i, hostusecase.NewPublicHostUsecase)
	}

	if _, err := do.Invoke[domain.ServerConfigProvider](i); err != nil {
		do.ProvideValue[domain.ServerConfigProvider](i, server.NewOSSServerConfigProvider())
	}

	// The OSS build has no enterprise MemberManager implementation; keep a
	// stub so team endpoints can start. Enterprise builds can override it via
	// bridge.WithMemberManager before registration.
	if _, err := do.Invoke[domain.MemberManager](i); err != nil {
		do.ProvideValue[domain.MemberManager](i, teamusecase.NewOSSMemberManager())
	}
}

func InvokeOpenSource(i *do.Injector) {
	subscription.InvokeSubscription(i)
	uploader.InvokeUploader(i)
	llmproxy.InvokeLLMProxy(i)
	mcphub.InvokeMCPHub(i)
	static.InvokeStatic(i)
}

type taskhook struct{}

// GetMaxConcurrent implements [domain.TaskHook].
func (t *taskhook) GetMaxConcurrent(ctx context.Context, uid uuid.UUID) (int, error) {
	return 3, nil
}

// GetSystemPrompt implements [domain.TaskHook].
func (t *taskhook) GetSystemPrompt(ctx context.Context, taskType consts.TaskType, subType consts.TaskSubType) (string, error) {
	return soul.Build(""), nil
}

// GitTask implements [domain.TaskHook].
func (t *taskhook) GitTask(ctx context.Context, id uuid.UUID) (*domain.GitTask, error) {
	return &domain.GitTask{}, nil
}

// OnTaskCreated implements [domain.TaskHook].
func (t *taskhook) OnTaskCreated(ctx context.Context, task *domain.ProjectTask) error {
	return nil
}

var _ domain.TaskHook = &taskhook{}
