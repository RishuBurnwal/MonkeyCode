package consts

type TaskStatus string

const (
	TaskStatusPending    TaskStatus = "pending"
	TaskStatusProcessing TaskStatus = "processing"
	TaskStatusError      TaskStatus = "error"
	TaskStatusFinished   TaskStatus = "finished"
)

type TaskStreamType string

const (
	TaskStreamTypePing               TaskStreamType = "ping"
	TaskStreamTypeError              TaskStreamType = "error"
	TaskStreamTypeTaskRunning        TaskStreamType = "task-running"
	TaskStreamTypeTaskEvent          TaskStreamType = "task-event"
	TaskStreamTypePermissionResp     TaskStreamType = "permission-resp"
	TaskStreamTypeUserInput          TaskStreamType = "user-input"
	TaskStreamTypeUserStop           TaskStreamType = "user-stop"
	TaskStreamTypeUserCancel         TaskStreamType = "user-cancel"
	TaskStreamTypeAutoApprove        TaskStreamType = "auto-approve"
	TaskStreamTypeDisableAutoApprove TaskStreamType = "disable-auto-approve"
	TaskStreamTypeReplyQuestion      TaskStreamType = "reply-question"
	TaskStreamTypeCall               TaskStreamType = "call"
	TaskStreamTypeCallResponse       TaskStreamType = "call-response"
	TaskStreamTypeSyncWebClientIP    TaskStreamType = "sync-my-ip"
	TaskStreamTypeCursor             TaskStreamType = "cursor"
)

type CliName string

const (
	CliNameCodex    CliName = "codex"
	CliNameClaude   CliName = "claude"
	CliNameOpencode CliName = "opencode"
)

type TaskType string

const (
	TaskTypeDevelop TaskType = "develop"
	TaskTypeDesign  TaskType = "design"
	TaskTypeReview  TaskType = "review"
)

type TaskSubType string

const (
	TaskSubTypeGenerateDocs        TaskSubType = "generate_docs"
	TaskSubTypeGenerateRequirement TaskSubType = "generate_requirement"
	TaskSubTypeGenerateDesign      TaskSubType = "generate_design"
	TaskSubTypeGenerateTasklist    TaskSubType = "generate_tasklist"
	TaskSubTypeExecuteTask         TaskSubType = "execute_task"
	TaskSubTypePrReview            TaskSubType = "pr_review"
)

const TaskSummaryQueueKey = "tasksummary:queue"
