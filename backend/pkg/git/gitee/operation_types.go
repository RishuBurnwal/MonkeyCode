package gitee

import (
	"io"
)

type BranchInfo struct {
	Name string `json:"name"`
}

type TreeEntry struct {
	Mode int    `json:"mode"`
	Name string `json:"name"`
	Path string `json:"path"`
	Sha  string `json:"sha"`
	Size int    `json:"size"`
}

type GetRepoTreeResp struct {
	Entries []*TreeEntry `json:"entries"`
	SHA     string       `json:"sha"`
}

type GetBlobResp struct {
	Content  []byte `json:"content"`
	IsBinary bool   `json:"is_binary"`
	Sha      string `json:"sha"`
	Size     int    `json:"size"`
}

type GitUser struct {
	Email string `json:"email"`
	Name  string `json:"name"`
	When  int64  `json:"when"`
}

type GitCommit struct {
	Author     *GitUser `json:"author"`
	Committer  *GitUser `json:"committer"`
	Message    string   `json:"message"`
	ParentShas []string `json:"parent_shas"`
	Sha        string   `json:"sha"`
	TreeSha    string   `json:"tree_sha"`
}

type GitCommitEntry struct {
	Commit *GitCommit `json:"commit"`
}

type GetGitLogsResp struct {
	Count   int               `json:"count"`
	Entries []*GitCommitEntry `json:"entries"`
}

type GetRepoArchiveResp struct {
	ContentLength int64
	ContentType   string
	Reader        io.ReadCloser
}

type AuthRepository struct {
	FullName    string `json:"full_name"`
	URL         string `json:"url"`
	Description string `json:"description"`
}
