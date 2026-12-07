package domain

import (
	"context"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
)

// IDReq is a generic ID request.
type IDReq[T any] struct {
	ID T `json:"id" query:"id" param:"id" validate:"required"`
}

// PrivilegeChecker checks privileged users (optional; injected by internal projects via WithPrivilegeChecker).
type PrivilegeChecker interface {
	IsPrivileged(ctx context.Context, uid uuid.UUID) (bool, error)
}

// ModelHook extends the model list (optional; injected by internal projects via WithModelListHook).
type ModelHook interface {
	ListPublic(ctx context.Context, uid uuid.UUID) ([]*Model, error)
	ValidateAccess(ctx context.Context, uid uuid.UUID, modelID string) error
}

// InternalHook is the internal handler callback interface (optional; injected by internal projects via WithInternalHook).
// It extends taskflow callback endpoints with task-coupled logic.
type InternalHook interface {
	// OnAgentAuth returns the TaskID associated with a successful agent auth.
	OnAgentAuth(ctx context.Context, vmID string) uuid.UUID
	// OnVmReady is the VM-ready callback (e.g. task state transitions).
	OnVmReady(ctx context.Context, vmID string) error
	// OnVmConditionFailed is the VM condition-failed callback (e.g. task state transitions).
	OnVmConditionFailed(ctx context.Context, vmID string) error
}

// TaskHook is the task module callback interface (optional; injected by internal projects via WithTaskHook).
// It extends the task module with gittask/task_system_prompt-coupled logic.
type TaskHook interface {
	// GetSystemPrompt returns the task system prompt.
	GetSystemPrompt(ctx context.Context, taskType consts.TaskType, subType consts.TaskSubType) (string, error)
	// OnTaskCreated runs after a task is created.
	OnTaskCreated(ctx context.Context, task *ProjectTask) error
	// GitTask returns git task details.
	GitTask(ctx context.Context, id uuid.UUID) (*GitTask, error)
	// GetMaxConcurrent returns the maximum number of concurrent tasks.
	GetMaxConcurrent(ctx context.Context, uid uuid.UUID) (int, error)
}

// ProjectHook is the project module callback interface (optional; injected by internal projects via WithProjectHook).
type ProjectHook interface {
	// GenerateIssueSummary generates an issue summary.
	GenerateIssueSummary(ctx context.Context, issueID uuid.UUID) error
	// GetInternalRepoToken returns the internal repo token.
	GetInternalRepoToken(ctx context.Context, userID uuid.UUID, projectID uuid.UUID) (string, error)
}

// TeamHook is the team member change callback interface (optional; injected by internal projects via WithTeamHook).
type TeamHook interface {
	// OnMemberAdded runs after a team member is added (e.g. grant a Pro subscription).
	OnMemberAdded(ctx context.Context, teamID, userID uuid.UUID) error
}

// SiteResolver resolves site config (optional; injected by internal projects via WithSiteResolver).
type SiteResolver interface {
	// ResolveByHost resolves site config by hostname.
	ResolveByHost(ctx context.Context, host string) (*OAuthSiteConfig, error)
	// ResolveBySiteID resolves site config by site ID.
	ResolveBySiteID(ctx context.Context, siteID uuid.UUID) (*OAuthSiteConfig, error)
}

// OAuthSiteConfig is the OAuth site config.
type OAuthSiteConfig struct {
	ClientID     string
	ClientSecret string
	RedirectURL  string
	Scope        string
	BaseURL      string
}
