package domain

import (
	"context"
	"io"
	"strings"

	"github.com/GoYoko/web"
)

type GitClienter interface {
	CheckPAT(ctx context.Context, token, repoURL string) (bool, *BindRepository, error)
	UserInfo(ctx context.Context, token string) (*PlatformUserInfo, error)
	Repositories(ctx context.Context, opts *RepositoryOptions) (*RepositoryPage, error)

	Tree(ctx context.Context, opts *TreeOptions) (*GetRepoTreeResp, error)
	Blob(ctx context.Context, opts *BlobOptions) (*GetBlobResp, error)
	Logs(ctx context.Context, opts *LogsOptions) (*GetGitLogsResp, error)
	Archive(ctx context.Context, opts *ArchiveOptions) (*GetRepoArchiveResp, error)
	Branches(ctx context.Context, opts *BranchesOptions) ([]*BranchInfo, error)

	// Webhook
	DeleteWebhook(ctx context.Context, opts *WebhookOptions) error
	CreateWebhook(ctx context.Context, opts *CreateWebhookOptions) error
}

type TreeEntry struct {
	Mode           int
	Name           string
	Path           string
	Sha            string
	Size           int
	LastModifiedAt int64
}

type GetRepoTreeResp struct {
	Entries []*TreeEntry
	SHA     string
}

type GetBlobResp struct {
	Content  []byte
	IsBinary bool
	Sha      string
	Size     int
}

type GitUser struct {
	Email string
	Name  string
	When  int64
}

type GitCommit struct {
	Author     *GitUser
	Committer  *GitUser
	Message    string
	ParentShas []string
	Sha        string
	TreeSha    string
}

type GitCommitEntry struct {
	Commit *GitCommit
}

type GetGitLogsResp struct {
	Count   int
	Entries []*GitCommitEntry
}

type GetRepoArchiveResp struct {
	ContentLength int64
	ContentType   string
	Reader        io.ReadCloser
}

type BranchInfo struct {
	Name string
}

type PlatformUserInfo struct {
	Name string
}

type BindRepository struct {
	RepoID          string
	RepoName        string
	FullName        string
	RepoURL         string
	RepoDescription string
	IsPrivate       bool
	Platform        string
}

type RepositoryOptions struct {
	Token     string
	InstallID int64
	IsOAuth   bool
	Flush     bool

	Page    int
	Size    int
	Keyword string
}

type RepositoryPage struct {
	Repositories []AuthRepository
	PageInfo     *web.PageInfo
}

func PaginateRepos(all []AuthRepository, keyword string, page, size int) *RepositoryPage {
	if keyword != "" {
		kw := strings.ToLower(keyword)
		var filtered []AuthRepository
		for _, r := range all {
			if strings.Contains(strings.ToLower(r.FullName), kw) {
				filtered = append(filtered, r)
			}
		}
		all = filtered
	}
	total := len(all)
	start := min(max((page-1)*size, 0), total)
	end := min(start+size, total)
	return &RepositoryPage{
		Repositories: all[start:end],
		PageInfo: &web.PageInfo{
			TotalCount:  int64(total),
			HasNextPage: end < total,
		},
	}
}

type TreeOptions struct {
	Token     string
	Owner     string
	Repo      string
	Ref       string
	Path      string
	Recursive bool
	InstallID int64
	IsOAuth   bool
}

type BlobOptions struct {
	Token     string
	Owner     string
	Repo      string
	Ref       string
	Path      string
	InstallID int64
	IsOAuth   bool
}

type LogsOptions struct {
	Token     string
	Owner     string
	Repo      string
	Ref       string
	Path      string
	Limit     int
	Offset    int
	InstallID int64
	IsOAuth   bool
}

type ArchiveOptions struct {
	Token     string
	Owner     string
	Repo      string
	Ref       string
	InstallID int64
	IsOAuth   bool
}

type BranchesOptions struct {
	Token     string
	Owner     string
	Repo      string
	Page      int
	PerPage   int
	InstallID int64
	IsOAuth   bool
}

type WebhookOptions struct {
	Token      string
	RepoURL    string
	WebhookURL string
	IsOAuth    bool
}

type CreateWebhookOptions struct {
	Token       string
	RepoURL     string
	WebhookURL  string
	SecretToken string
	Events      []string
	IsOAuth     bool
}
