package domain

import (
	"context"
	"io"

	"github.com/google/uuid"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/pkg/cvt"
)

type ProjectUsecase interface {
	Get(ctx context.Context, uid, id uuid.UUID) (*Project, error)
	List(ctx context.Context, uid uuid.UUID, cursor CursorReq) (*ListProjectResp, error)
	Create(ctx context.Context, uid uuid.UUID, req *CreateProjectReq) (*Project, error)
	Update(ctx context.Context, user *User, req *UpdateProjectReq) (*Project, error)
	Delete(ctx context.Context, uid, id uuid.UUID) error
	ListIssues(ctx context.Context, uid uuid.UUID, req *ListIssuesReq) (*ListIssuesResp, error)
	CreateIssue(ctx context.Context, uid uuid.UUID, req *CreateIssueReq) (*ProjectIssue, error)
	UpdateIssue(ctx context.Context, uid uuid.UUID, req *UpdateIssueReq) (*ProjectIssue, error)
	DeleteIssue(ctx context.Context, uid uuid.UUID, req *DeleteIssueReq) error
	UpdateIssueDoc(ctx context.Context, req *UpdateIssueDocReq) (*ProjectIssue, error)
	ListCollaborators(ctx context.Context, uid uuid.UUID, req *ListCollaboratorsReq) (*ListCollaboratorsResp, error)
	ListIssueComments(ctx context.Context, uid uuid.UUID, req *ListIssueCommentsReq) (*ListIssueCommentsResp, error)
	CreateIssueComment(ctx context.Context, uid uuid.UUID, req *CreateIssueCommentReq) (*ProjectIssueComment, error)
	GetProjectIDByTask(ctx context.Context, taskID string) (*Project, error)
	GetIssueByTaskID(ctx context.Context, taskID string) (*ProjectIssue, error)
	GetProjectTree(ctx context.Context, uid uuid.UUID, req *GetProjectTreeReq) (ProjectTree, error)
	GetProjectBlob(ctx context.Context, uid uuid.UUID, req *GetProjectBlobReq) (*ProjectBlob, error)
	GetProjectLogs(ctx context.Context, uid uuid.UUID, req *GetProjectLogsReq) (*ProjectLogs, error)
	GetProjectArchive(ctx context.Context, uid uuid.UUID, req *GetProjectArchiveReq) (*GetProjectArchiveResp, error)
	GetRepoToken(ctx context.Context, userID, projectID, gitIdentityID uuid.UUID, platform consts.GitPlatform) (string, error)
}

type ProjectRepo interface {
	Get(ctx context.Context, uid, id uuid.UUID) (*db.Project, error)
	GetByID(ctx context.Context, id uuid.UUID) (*db.Project, error)
	List(ctx context.Context, uid uuid.UUID, cursor CursorReq) ([]*db.Project, *db.Cursor, error)
	Create(ctx context.Context, uid uuid.UUID, req *CreateProjectReq) (*db.Project, error)
	Update(ctx context.Context, user *User, req *UpdateProjectReq) (*db.Project, error)
	Delete(ctx context.Context, uid, id uuid.UUID) error
	ListIssues(ctx context.Context, uid uuid.UUID, req *ListIssuesReq) ([]*db.ProjectIssue, *db.Cursor, error)
	CreateIssue(ctx context.Context, uid uuid.UUID, req *CreateIssueReq) (*db.ProjectIssue, error)
	UpdateIssue(ctx context.Context, uid uuid.UUID, req *UpdateIssueReq) (*db.ProjectIssue, error)
	DeleteIssue(ctx context.Context, uid uuid.UUID, req *DeleteIssueReq) error
	UpdateIssueDoc(ctx context.Context, req *UpdateIssueDocReq) (*db.ProjectIssue, error)
	GetIssue(ctx context.Context, uid uuid.UUID, projectID, issueID uuid.UUID) (*db.ProjectIssue, error)
	UpdateIssueSummary(ctx context.Context, issueID uuid.UUID, summary string) error
	ListCollaborators(ctx context.Context, uid uuid.UUID, req *ListCollaboratorsReq) ([]*db.ProjectCollaborator, error)
	ListIssueComments(ctx context.Context, uid uuid.UUID, req *ListIssueCommentsReq) ([]*db.ProjectIssueComment, *db.Cursor, error)
	CreateIssueComment(ctx context.Context, uid uuid.UUID, req *CreateIssueCommentReq) (*db.ProjectIssueComment, error)
	HasReadWritePerm(ctx context.Context, uid uuid.UUID, projectID uuid.UUID) bool
	GetProjectIDByTask(ctx context.Context, taskID string) (*db.Project, error)
	GetIssueByTaskID(ctx context.Context, taskID string) (*db.ProjectIssue, error)
	GetUserProjectPerm(ctx context.Context, uid uuid.UUID, projectID uuid.UUID) (consts.ProjectCollaboratorRole, error)
}

type ListProjectResp struct {
	Projects []*Project `json:"projects"`
	Page     *db.Cursor `json:"page"`
}

type ListIssuesResp struct {
	Issues []*ProjectIssue `json:"issues"`
	Page   *db.Cursor      `json:"page"`
}

type ListCollaboratorsResp struct {
	Collaborators []*Collaborator `json:"collaborators"`
}

type ListIssueCommentsResp struct {
	Comments []*ProjectIssueComment `json:"comments"`
	Page     *db.Cursor             `json:"page"`
}

type ProjectIssueComment struct {
	ID        uuid.UUID              `json:"id"`
	Comment   string                 `json:"comment"`
	Parent    *ProjectIssueComment   `json:"parent"`
	Replies   []*ProjectIssueComment `json:"replies"`
	Creator   *User                  `json:"creator"`
	CreatedAt int64                  `json:"created_at"`
}

func (p *ProjectIssueComment) From(src *db.ProjectIssueComment) *ProjectIssueComment {
	if src == nil {
		return p
	}
	p.ID = src.ID
	p.Comment = src.Comment
	if src.Edges.User != nil {
		p.Creator = cvt.From(src.Edges.User, &User{})
	}
	if src.Edges.Parent != nil {
		p.Parent = cvt.From(src.Edges.Parent, &ProjectIssueComment{})
	}
	p.Replies = cvt.Iter(src.Edges.Replies, func(_ int, r *db.ProjectIssueComment) *ProjectIssueComment {
		return cvt.From(r, &ProjectIssueComment{})
	})
	p.CreatedAt = src.CreatedAt.Unix()
	return p
}

type ProjectIssue struct {
	ID                  uuid.UUID                   `json:"id"`
	Title               string                      `json:"title"`
	RequirementDocument string                      `json:"requirement_document"`
	DesignDocument      string                      `json:"design_document"`
	Summary             string                      `json:"summary"`
	Status              consts.ProjectIssueStatus   `json:"status"`
	Priority            consts.ProjectIssuePriority `json:"priority"`
	CreatedAt           int64                       `json:"created_at"`
	User                *User                       `json:"user"`
	Assignee            *User                       `json:"assignee"`
}

func (p *ProjectIssue) From(src *db.ProjectIssue) *ProjectIssue {
	if src == nil {
		return p
	}
	p.ID = src.ID
	p.Title = src.Title
	p.RequirementDocument = src.RequirementDocument
	p.DesignDocument = src.DesignDocument
	p.Summary = src.Summary
	p.Status = src.Status
	p.Priority = src.Priority
	p.CreatedAt = src.CreatedAt.Unix()
	if src.Edges.User != nil {
		p.User = cvt.From(src.Edges.User, &User{})
	}
	if src.Edges.Assignee != nil {
		p.Assignee = cvt.From(src.Edges.Assignee, &User{})
	}
	return p
}

type Collaborator struct {
	User
	Permission consts.ProjectCollaboratorRole `json:"permission"`
}

func (c *Collaborator) From(src *db.ProjectCollaborator) *Collaborator {
	if src == nil {
		return c
	}
	c.Permission = src.Role
	if src.Edges.User != nil {
		user := cvt.From(src.Edges.User, &User{})
		if user != nil {
			c.User = *user
		}
	}
	return c
}

type Project struct {
	ID                uuid.UUID          `json:"id"`
	Name              string             `json:"name"`
	RepoURL           string             `json:"repo_url"`
	FullName          string             `json:"full_name"`
	Description       string             `json:"description"`
	Platform          consts.GitPlatform `json:"platform"`
	CreatedAt         int64              `json:"created_at"`
	UpdatedAt         int64              `json:"updated_at"`
	User              *User              `json:"user"`
	Issues            []*ProjectIssue    `json:"issues"`
	Collaborators     []*Collaborator    `json:"collaborators"`
	ImageID           uuid.UUID          `json:"image_id"`
	GitIdentityID     uuid.UUID          `json:"git_identity_id"`
	EnvVariables      map[string]any     `json:"env_variables"`
	Tasks             []*ProjectTask     `json:"tasks"`
	AutoReviewEnabled bool               `json:"auto_review_enabled"`
}

func (p *Project) From(src *db.Project) *Project {
	if src == nil {
		return p
	}
	p.ID = src.ID
	p.Name = src.Name
	p.RepoURL = src.RepoURL
	p.FullName = repoFullName(src.RepoURL)
	p.Description = src.Description
	p.Platform = src.Platform
	p.CreatedAt = src.CreatedAt.Unix()
	p.UpdatedAt = src.UpdatedAt.Unix()
	p.GitIdentityID = src.GitIdentityID
	p.ImageID = src.ImageID
	p.EnvVariables = src.EnvVariables
	p.User = cvt.From(src.Edges.User, &User{})
	p.Issues = cvt.Iter(src.Edges.Issues, func(_ int, i *db.ProjectIssue) *ProjectIssue {
		return cvt.From(i, &ProjectIssue{})
	})
	p.Collaborators = cvt.Iter(src.Edges.Collaborators, func(_ int, c *db.ProjectCollaborator) *Collaborator {
		return cvt.From(c, &Collaborator{})
	})
	p.Tasks = cvt.Iter(src.Edges.ProjectTasks, func(_ int, pt *db.ProjectTask) *ProjectTask {
		return cvt.From(pt, &ProjectTask{})
	})
	p.AutoReviewEnabled = len(src.Edges.GitBots) > 0
	return p
}

type GetProjectTreeReq struct {
	ID        uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Recursive bool      `query:"recursive" validate:"omitempty"`
	Ref       string    `query:"ref" validate:"omitempty"`
	Path      string    `query:"path" validate:"omitempty"`
}

type GetProjectBlobReq struct {
	ID   uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Path string    `query:"path" validate:"required"`
	Ref  string    `query:"ref" validate:"omitempty"`
}

type GetProjectLogsReq struct {
	ID     uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Ref    string    `query:"ref" validate:"omitempty"`
	Path   string    `query:"path" validate:"omitempty"`
	Limit  int       `query:"limit" validate:"omitempty"`
	Offset int       `query:"offset" validate:"omitempty"`
}

type GetProjectArchiveReq struct {
	ID  uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Ref string    `query:"ref" validate:"omitempty"`
}

type GetProjectArchiveResp struct {
	ContentLength int64
	ContentType   string
	Reader        io.ReadCloser
}

type TreeEntryAdapter struct {
	Mode           int
	Name           string
	Path           string
	Sha            string
	Size           int
	LastModifiedAt int64
}

type ProjectTreeEntry struct {
	Mode           int    `json:"mode"`
	Name           string `json:"name"`
	Path           string `json:"path"`
	Sha            string `json:"sha"`
	Size           int    `json:"size"`
	LastModifiedAt int64  `json:"last_modified_at"`
}

func (p *ProjectTreeEntry) From(src *TreeEntryAdapter) *ProjectTreeEntry {
	if src == nil {
		return p
	}
	p.Mode = src.Mode
	p.Name = src.Name
	p.Path = src.Path
	p.Sha = src.Sha
	p.Size = src.Size
	p.LastModifiedAt = src.LastModifiedAt
	return p
}

type ProjectTree []*ProjectTreeEntry

type ProjectBlob struct {
	Content  []byte `json:"content"`
	IsBinary bool   `json:"is_binary"`
	Sha      string `json:"sha"`
	Size     int    `json:"size"`
}

type CommitUserAdapter struct {
	Email string
	Name  string
	When  int64
}

type ProjectCommitUser struct {
	Email string `json:"email"`
	Name  string `json:"name"`
	When  int64  `json:"when"`
}

func (p *ProjectCommitUser) From(src *CommitUserAdapter) *ProjectCommitUser {
	if src == nil {
		return p
	}
	p.Email = src.Email
	p.Name = src.Name
	p.When = src.When
	return p
}

type CommitAdapter struct {
	Author     *CommitUserAdapter
	Committer  *CommitUserAdapter
	Message    string
	ParentShas []string
	Sha        string
	TreeSha    string
}

type ProjectCommit struct {
	Author     *ProjectCommitUser `json:"author"`
	Committer  *ProjectCommitUser `json:"committer"`
	Message    string             `json:"message"`
	ParentShas []string           `json:"parent_shas"`
	Sha        string             `json:"sha"`
	TreeSha    string             `json:"tree_sha"`
}

func (p *ProjectCommit) From(src *CommitAdapter) *ProjectCommit {
	if src == nil {
		return p
	}
	p.Message = src.Message
	p.ParentShas = src.ParentShas
	p.Sha = src.Sha
	p.TreeSha = src.TreeSha
	if src.Author != nil {
		p.Author = cvt.From(src.Author, &ProjectCommitUser{})
	}
	if src.Committer != nil {
		p.Committer = cvt.From(src.Committer, &ProjectCommitUser{})
	}
	return p
}

type CommitEntryAdapter struct {
	Commit *CommitAdapter
}

type ProjectCommitEntry struct {
	Commit *ProjectCommit `json:"commit"`
}

func (p *ProjectCommitEntry) From(src *CommitEntryAdapter) *ProjectCommitEntry {
	if src == nil {
		return p
	}
	if src.Commit != nil {
		p.Commit = cvt.From(src.Commit, &ProjectCommit{})
	}
	return p
}

type ProjectLogs struct {
	Count   int                   `json:"count"`
	Entries []*ProjectCommitEntry `json:"entries"`
}

type CreateProjectReq struct {
	Name          string             `json:"name"`
	Description   string             `json:"description"`
	Platform      consts.GitPlatform `json:"platform"`
	RepoURL       string             `json:"repo_url"`
	GitIdentityID uuid.UUID          `json:"git_identity_id"`
	ImageID       uuid.UUID          `json:"image_id,omitempty"`
	EnvVariables  map[string]any     `json:"env_variables,omitempty"`
}

type CreateCollaboratorItem struct {
	UserID     uuid.UUID                      `json:"user_id"`
	Permission consts.ProjectCollaboratorRole `json:"permission"`
}

type UpdateProjectReq struct {
	ID           uuid.UUID                 `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Name         string                    `json:"name,omitempty"`
	Description  string                    `json:"description,omitempty"`
	Collaborator []*CreateCollaboratorItem `json:"collaborators,omitempty"`
	ImageID      uuid.UUID                 `json:"image_id,omitempty"`
	EnvVariables map[string]any            `json:"env_variables,omitempty"`
}

type ListIssuesReq struct {
	ID uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	CursorReq
}

type CreateIssueReq struct {
	ID                  uuid.UUID                   `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	Title               string                      `json:"title"`
	RequirementDocument string                      `json:"requirement_document"`
	AssigneeID          *uuid.UUID                  `json:"assignee_id,omitempty"`
	Priority            consts.ProjectIssuePriority `json:"priority,omitempty"`
}

type UpdateIssueDocReq struct {
	IssueID             uuid.UUID `json:"issue_id" validate:"required"`
	RequirementDocument string    `json:"requirement_document,omitempty"`
	DesignDocument      string    `json:"design_document,omitempty"`
}

type DeleteIssueReq struct {
	ID      uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	IssueID uuid.UUID `param:"issue_id" validate:"required" json:"-" swaggerignore:"true"`
}

type UpdateIssueReq struct {
	ID                  uuid.UUID                   `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	IssueID             uuid.UUID                   `param:"issue_id" validate:"required" json:"-" swaggerignore:"true"`
	Title               string                      `json:"title,omitempty"`
	RequirementDocument string                      `json:"requirement_document,omitempty"`
	DesignDocument      string                      `json:"design_document,omitempty"`
	Status              consts.ProjectIssueStatus   `json:"status,omitempty"`
	AssigneeID          *uuid.UUID                  `json:"assignee_id,omitempty"`
	Priority            consts.ProjectIssuePriority `json:"priority,omitempty"`
}

type ListCollaboratorsReq struct {
	ID uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
}

type ListIssueCommentsReq struct {
	ID      uuid.UUID `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	IssueID uuid.UUID `param:"issue_id" validate:"required" json:"-" swaggerignore:"true"`
	CursorReq
}

type CreateIssueCommentReq struct {
	ID       uuid.UUID  `param:"id" validate:"required" json:"-" swaggerignore:"true"`
	IssueID  uuid.UUID  `param:"issue_id" validate:"required" json:"-" swaggerignore:"true"`
	Comment  string     `json:"comment" validate:"required"`
	ParentID *uuid.UUID `json:"parent_id,omitempty"`
}
