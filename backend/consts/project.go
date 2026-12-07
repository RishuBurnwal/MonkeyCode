package consts

type ProjectCollaboratorRole string

const (
	ProjectCollaboratorRoleReadOnly  ProjectCollaboratorRole = "read_only"
	ProjectCollaboratorRoleReadWrite ProjectCollaboratorRole = "read_write"
)

type ProjectIssueStatus string

const (
	ProjectIssueStatusOpen      ProjectIssueStatus = "open"
	ProjectIssueStatusClosed    ProjectIssueStatus = "closed"
	ProjectIssueStatusCompleted ProjectIssueStatus = "completed"
)

type ProjectIssuePriority int

const (
	ProjectIssuePriorityOne   ProjectIssuePriority = 1
	ProjectIssuePriorityTwo   ProjectIssuePriority = 2
	ProjectIssuePriorityThree ProjectIssuePriority = 3
)
