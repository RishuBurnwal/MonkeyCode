package domain

import (
	"context"
	"net/url"
	"strings"
	"time"

	"github.com/GoYoko/web"
	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/pkg/cvt"
	"github.com/chaitin/MonkeyCode/backend/pkg/taskflow"
)

type TaskUsecase interface {
	GetPublic(ctx context.Context, user *User, id uuid.UUID) (*Task, error)
	Info(ctx context.Context, user *User, id uuid.UUID) (*Task, bool, error)
	List(ctx context.Context, user *User, req TaskListReq) (*ListTaskResp, error)
	Continue(ctx context.Context, user *User, id uuid.UUID, req ContinueTaskReq) error
	Create(ctx context.Context, user *User, req CreateTaskReq) (*ProjectTask, error)
	Stop(ctx context.Context, user *User, id uuid.UUID) error
	Cancel(ctx context.Context, user *User, id uuid.UUID) error
	AutoApprove(ctx context.Context, user *User, id uuid.UUID, approve bool) error
	SwitchModel(ctx context.Context, user *User, taskID uuid.UUID, req SwitchTaskModelReq) (*SwitchTaskModelResp, error)
	SwitchAgentResources(ctx context.Context, user *User, taskID uuid.UUID, req SwitchAgentResourcesReq) (*SwitchAgentResourcesResp, error)
	GitTask(ctx context.Context, id uuid.UUID) (*GitTask, error)
	Delete(ctx context.Context, user *User, id uuid.UUID) error
	Update(ctx context.Context, user *User, req UpdateTaskReq) error
	IncrUserInputCount(ctx context.Context, userID, taskID uuid.UUID) error
}

type TaskRepo interface {
	GetByID(ctx context.Context, id uuid.UUID) (*db.Task, error)
	GetLogStore(ctx context.Context, id uuid.UUID) (consts.LogStore, error)
	Stat(ctx context.Context, id uuid.UUID) (*TaskStats, error)
	StatByIDs(ctx context.Context, ids []uuid.UUID) (map[uuid.UUID]*TaskStats, error)
	Info(ctx context.Context, user *User, id uuid.UUID, isPrivileged bool) (*db.Task, error)
	List(ctx context.Context, user *User, req TaskListReq) ([]*db.ProjectTask, *db.PageInfo, error)
	Create(ctx context.Context, user *User, req CreateTaskReq, token string, fn func(*db.ProjectTask, *db.Model, *db.Image) (*taskflow.VirtualMachine, error)) (*db.ProjectTask, error)
	PrepareCreate(ctx context.Context, user *User, req CreateTaskReq, token, vmID string) (*PreparedProjectTask, error)
	CompleteCreate(ctx context.Context, vmID string, vm *taskflow.VirtualMachine) error
	Update(ctx context.Context, user *User, id uuid.UUID, fn func(up *db.TaskUpdateOne) error) error
	RefreshLastActiveAt(ctx context.Context, id uuid.UUID, at time.Time, minInterval time.Duration) error
	Stop(ctx context.Context, user *User, id uuid.UUID, fn func(*db.Task) error) error
	Delete(ctx context.Context, user *User, id uuid.UUID) error
	UpdateProjectTaskModel(ctx context.Context, taskID, modelID uuid.UUID) error
	UpdateAgentResourceSelection(ctx context.Context, taskID uuid.UUID, skillIDs, pluginIDs []string) error
	CreateModelSwitch(ctx context.Context, item *TaskModelSwitch) error
	FinishModelSwitch(ctx context.Context, id uuid.UUID, success bool, message, sessionID string) error
	CompleteModelSwitch(ctx context.Context, id, taskID, modelID uuid.UUID, success bool, message, sessionID string) error
}

type PreparedProjectTask struct {
	ProjectTask *db.ProjectTask
	Model       *db.Model
	Image       *db.Image
}

func repoFullName(repoURL string) string {
	if repoURL == "" {
		return ""
	}
	u, err := url.Parse(repoURL)
	if err != nil {
		return ""
	}
	path := strings.TrimPrefix(u.Path, "/")
	path = strings.TrimSuffix(path, ".git")
	return path
}

type VMResource struct {
	Core   int    `json:"core" validate:"omitempty" default:"1"`
	Memory uint64 `json:"memory" validate:"omitempty" default:"1024"`
	Life   int64  `json:"life"`
}

type TaskExtraConfig struct {
	ProjectID uuid.UUID `json:"project_id" validate:"omitempty"`
	IssueID   uuid.UUID `json:"issue_id" validate:"omitempty"`
	SkillIDs  []string  `json:"skill_ids" validate:"omitempty"`
	PluginIDs []string  `json:"plugin_ids" validate:"omitempty"`
}

type CreateTaskReq struct {
	Content       string             `json:"content" validate:"required"`
	HostID        string             `json:"host_id" validate:"required"`
	ImageID       uuid.UUID          `json:"image_id" validate:"required"`
	ModelID       string             `json:"model_id" validate:"required"`
	GitIdentityID uuid.UUID          `json:"git_identity_id" validate:"omitempty"`
	RepoReq       TaskRepoReq        `json:"repo" validate:"required"`
	CliName       consts.CliName     `json:"cli_name"`
	Resource      *VMResource        `json:"resource" validate:"required"`
	Extra         TaskExtraConfig    `json:"extra" validate:"omitempty"`
	SystemPrompt  string             `json:"system_prompt"`
	Type          consts.TaskType    `json:"task_type"`
	SubType       consts.TaskSubType `json:"sub_type"`
	Attachments   []TaskAttachment   `json:"attachments" validate:"omitempty"`
	Now           time.Time          `json:"-"`
	UsePublicHost bool               `json:"-"`
}

type ContinueTaskReq struct {
	Content     []byte           `json:"content"`
	Attachments []TaskAttachment `json:"attachments"`
}

type TaskAttachment struct {
	URL      string `json:"url"`
	Filename string `json:"filename"`
}

func (r *CreateTaskReq) Validate() error {
	if r.Resource == nil {
		r.Resource = &VMResource{
			Core:   1,
			Memory: 1 << 30,
			Life:   60 * 60,
		}
	}
	return nil
}

type UpdateTaskReq struct {
	ID    uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Title *string   `json:"title"`
}

type SwitchTaskModelReq struct {
	RequestID   string    `json:"request_id"`
	ModelID     uuid.UUID `json:"model_id" validate:"required"`
	LoadSession bool      `json:"load_session"`
}

type SwitchTaskModelResp struct {
	ID        uuid.UUID   `json:"id"`
	RequestID string      `json:"request_id,omitempty"`
	Success   bool        `json:"success"`
	Message   string      `json:"message"`
	SessionID string      `json:"session_id"`
	Model     *ModelBrief `json:"model,omitempty"`
}

type SwitchAgentResourcesReq struct {
	RequestID string   `json:"request_id" validate:"required"`
	SkillIDs  []string `json:"skill_ids"`
	PluginIDs []string `json:"plugin_ids"`
}

type SwitchAgentResourcesResp struct {
	RequestID string `json:"request_id"`
	Success   bool   `json:"success"`
	Message   string `json:"message"`
	SessionID string `json:"session_id"`
}

type TaskModelSwitch struct {
	ID          uuid.UUID
	TaskID      uuid.UUID
	UserID      uuid.UUID
	FromModelID *uuid.UUID
	ToModelID   uuid.UUID
	RequestID   string
	LoadSession bool
}

type ListTaskResp struct {
	Tasks    []*ProjectTask `json:"tasks"`
	PageInfo *db.PageInfo   `json:"page_info,omitempty"`
}

type TaskListReq struct {
	ProjectID  uuid.UUID `json:"project_id" query:"project_id" validate:"omitempty"`
	QuickStart bool      `json:"quick_start" query:"quick_start" validate:"omitempty"`
	Status     *string   `json:"status" query:"status"`
	*web.Pagination
}

type ProjectTask struct {
	ID           uuid.UUID        `json:"id" validate:"required"`
	Model        *ModelBrief      `json:"model,omitempty"`
	Image        *Image           `json:"image,omitempty"`
	Branch       string           `json:"branch,omitempty"`
	CliName      consts.CliName   `json:"cli_name,omitempty"`
	RepoURL      string           `json:"repo_url,omitempty"`
	FullName     string           `json:"full_name,omitempty"`
	RepoFilename string           `json:"repo_filename,omitempty"`
	Extra        *TaskExtraConfig `json:"extra,omitempty"`
	*Task
}

func (pt *ProjectTask) From(src *db.ProjectTask) *ProjectTask {
	if src == nil {
		return pt
	}

	if src.Edges.Task != nil {
		pt.ID = src.Edges.Task.ID
	}
	pt.Model = cvt.From(src.Edges.Model, &ModelBrief{})
	pt.Task = cvt.From(src.Edges.Task, &Task{})
	pt.CliName = src.CliName
	pt.RepoURL = src.RepoURL
	pt.FullName = repoFullName(src.RepoURL)
	pt.RepoFilename = src.RepoFilename
	pt.Branch = src.Branch
	if pt.Branch == "" {
		pt.Branch = "master"
	}
	if src.Edges.Image != nil {
		pt.Image = cvt.From(src.Edges.Image, &Image{})
	}
	if src.ProjectID != nil {
		pt.Extra = &TaskExtraConfig{
			ProjectID: *src.ProjectID,
			IssueID:   src.IssueID,
		}
	}
	return pt
}

type Task struct {
	ID             uuid.UUID          `json:"id"`
	UserID         uuid.UUID          `json:"user_id"`
	Type           consts.TaskType    `json:"type"`
	SubType        consts.TaskSubType `json:"sub_type"`
	Content        string             `json:"content"`
	Title          string             `json:"title"`
	Summary        string             `json:"summary"`
	Status         consts.TaskStatus  `json:"status"`
	LogStore       consts.LogStore    `json:"log_store"`
	VirtualMachine *VirtualMachine    `json:"virtualmachine"`
	CreatedAt      int64              `json:"created_at"`
	LastActiveAt   int64              `json:"last_active_at"`
	CompletedAt    int64              `json:"completed_at"`
	Model          *ModelBrief        `json:"model,omitempty"`
	Image          *Image             `json:"image,omitempty"`
	Branch         string             `json:"branch,omitempty"`
	CliName        consts.CliName     `json:"cli_name,omitempty"`
	RepoURL        string             `json:"repo_url,omitempty"`
	FullName       string             `json:"full_name,omitempty"`
	RepoFilename   string             `json:"repo_filename,omitempty"`
	Extra          *TaskExtraConfig   `json:"extra,omitempty"`
	Stats          *TaskStats         `json:"stats,omitempty"`
}

type TaskStats struct {
	InputTokens  int64 `json:"input_tokens"`
	OutputTokens int64 `json:"output_tokens"`
	TotalTokens  int64 `json:"total_tokens"`
	LLMRequests  int64 `json:"llm_requests"`
}

func (t *Task) From(src *db.Task) *Task {
	if src == nil {
		return t
	}

	t.ID = src.ID
	t.UserID = src.UserID
	t.Type = src.Kind
	t.SubType = src.SubType
	t.Content = src.Content
	t.Title = src.Title
	t.Summary = src.Summary
	t.Status = src.Status
	if src.LogStore != nil {
		t.LogStore = *src.LogStore
	}
	if t.LogStore == "" {
		t.LogStore = consts.LogStoreLoki
	}
	t.CreatedAt = src.CreatedAt.Unix()
	t.LastActiveAt = src.LastActiveAt.Unix()
	t.CompletedAt = src.CompletedAt.Unix()
	if vms := src.Edges.Vms; len(vms) > 0 {
		t.VirtualMachine = cvt.From(vms[0], &VirtualMachine{})
	}
	if pts := src.Edges.ProjectTasks; len(pts) > 0 {
		pt := pts[0]
		t.Model = cvt.From(pt.Edges.Model, &ModelBrief{})
		t.Image = cvt.From(pt.Edges.Image, &Image{})
		t.Branch = pt.Branch
		t.RepoURL = pt.RepoURL
		t.CliName = pt.CliName
		t.RepoFilename = pt.RepoFilename
		if pt.ProjectID != nil {
			t.Extra = &TaskExtraConfig{
				ProjectID: *pt.ProjectID,
				IssueID:   pt.IssueID,
			}
		}
	}
	t.FullName = repoFullName(t.RepoURL)

	return t
}

type TaskSession struct {
	Task     *taskflow.CreateTaskReq `json:"task"`
	User     *User                   `json:"user"`
	Platform consts.GitPlatform      `json:"platform"`
	ShowUrl  string                  `json:"show_url"`
}

type TaskStream struct {
	Type      consts.TaskStreamType `json:"type"`
	Data      []byte                `json:"data"`
	Kind      string                `json:"kind"`
	Seq       uint64                `json:"seq,omitempty"`
	Timestamp int64                 `json:"timestamp"`
}

type TaskUserInputPayload struct {
	Content     []byte           `json:"content"`
	Attachments []TaskAttachment `json:"attachments"`
}

type TaskStreamReq struct {
	ID   uuid.UUID `json:"id" query:"id" validate:"required"`
	Mode string    `json:"mode" query:"mode"`
}

type TaskControlReq struct {
	ID uuid.UUID `json:"id" query:"id" validate:"required"`
}

type TaskRoundsReq struct {
	ID        uuid.UUID `json:"id" query:"id" validate:"required"`
	Cursor    string    `json:"cursor" query:"cursor"`
	Limit     int       `json:"limit" query:"limit"`
	Direction string    `json:"direction" query:"direction" validate:"omitempty,oneof=backward forward"`
	Inclusive bool      `json:"inclusive" query:"inclusive"`
}

type TaskRoundsResp struct {
	Chunks     []*TaskChunkEntry `json:"chunks"`
	NextCursor string            `json:"next_cursor,omitempty"`
	HasMore    bool              `json:"has_more"`
}

type TaskChunkEntry struct {
	Data      []byte            `json:"data,omitempty"`
	Event     string            `json:"event"`
	Kind      string            `json:"kind"`
	Timestamp int64             `json:"timestamp"`
	Seq       uint64            `json:"seq,omitempty"`
	TurnSeq   uint32            `json:"turn_seq,omitempty"`
	Labels    map[string]string `json:"labels,omitempty"`
}

type TaskUserInputsReq struct {
	ID     uuid.UUID `json:"id" query:"id" validate:"required"`
	Cursor string    `json:"cursor" query:"cursor"`
	Limit  int       `json:"limit" query:"limit"`
}

type TaskUserInputItem struct {
	ID        string `json:"id"`
	Content   string `json:"content"`
	Truncated bool   `json:"truncated"`
	Timestamp int64  `json:"timestamp"`
	Seq       uint32 `json:"seq,omitempty"`
}

type TaskUserInputsResp struct {
	Items      []*TaskUserInputItem `json:"items"`
	NextCursor string               `json:"next_cursor,omitempty"`
	HasMore    bool                 `json:"has_more"`
}

type GitTask struct {
	ID                   uuid.UUID          `json:"id"`
	TaskID               uuid.UUID          `json:"task_id"`
	SubjectURL           string             `json:"subject_url"`
	PromptID             string             `json:"prompt_id"`
	GithubInstallationID int64              `json:"github_installation_id"`
	Platform             consts.GitPlatform `json:"platform"`
	Repo                 *GitTaskRepo       `json:"repo,omitempty"`
}

type GitTaskRepo struct {
	URL      string             `json:"url"`
	Platform consts.GitPlatform `json:"platform"`
}

type SpeechRecognitionEvent struct {
	Event string                `json:"event"`
	Data  SpeechRecognitionData `json:"data"`
}

type SpeechRecognitionData struct {
	Type      string `json:"type" example:"result"`
	Text      string `json:"text,omitempty" example:"Hello"`
	IsFinal   bool   `json:"is_final,omitempty" example:"false"`
	UserID    string `json:"user_id,omitempty" example:"uuid"`
	Timestamp int64  `json:"timestamp,omitempty" example:"1640995200000"`
	Error     string `json:"error,omitempty" example:"Recognition failed"`
}

type SpeechStreamStartReq struct {
	Type string `json:"type" example:"start" binding:"required"`
	Format string `json:"format,omitempty" example:"pcm" enums:"pcm,wav,ogg,mp3"`
	Disfluency bool `json:"disfluency,omitempty" example:"false"`
}

type SpeechStreamControl struct {
	Type string `json:"type" example:"stop" enums:"stop"`
}

type SpeechStreamError struct {
	Code int `json:"code" example:"45000001"`
	Message string `json:"message" example:"Invalid request parameters"`
	RequestID string `json:"request_id,omitempty" example:"67ee89ba-7050-4c04-a3d7-ac61a63499b3"`
	Logid string `json:"logid,omitempty" example:"202407261553070FACFE6D19421815D605"`
}

type SpeechStreamEvent struct {
	Type string `json:"type" example:"partial" enums:"ready,partial,final,done,error"`
	Index int `json:"index,omitempty" example:"1"`
	Text string `json:"text,omitempty" example:"The weather is nice today."`
	Logid string `json:"logid,omitempty" example:"202407261553070FACFE6D19421815D605"`
	Error *SpeechStreamError `json:"error,omitempty"`
	Timestamp int64 `json:"timestamp" example:"1733299200000"`
}
