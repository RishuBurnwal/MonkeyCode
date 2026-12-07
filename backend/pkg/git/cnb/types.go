package cnb

const (
	DefaultAPIHost = "api.cnb.cool"
	DefaultWebHost = "cnb.cool"
)

//
type Repository struct {
	ID              string `json:"id,omitempty"`
	Name            string `json:"name,omitempty"`
	Path            string `json:"path,omitempty"`
	Description     string `json:"description,omitempty"`
	WebURL          string `json:"web_url,omitempty"`
	VisibilityLevel string `json:"visibility_level,omitempty"` // public / internal / private
	DefaultBranch   string `json:"default_branch,omitempty"`
	Site            string `json:"site,omitempty"`
}

type User struct {
	ID       string `json:"id,omitempty"`
	Username string `json:"username,omitempty"`
	Nickname string `json:"nickname,omitempty"`
	Email    string `json:"email,omitempty"`
	Avatar   string `json:"avatar,omitempty"`
}

type Branch struct {
	Name      string         `json:"name,omitempty"`
	Protected bool           `json:"protected,omitempty"`
	Locked    bool           `json:"locked,omitempty"`
	Commit    *CommitSummary `json:"commit,omitempty"`
}

type CommitSummary struct {
	SHA     string `json:"sha,omitempty"`
	Message string `json:"message,omitempty"`
}

type CommitUser struct {
	Name  string `json:"name,omitempty"`
	Email string `json:"email,omitempty"`
	Date  string `json:"date,omitempty"`
}

type CommitDetail struct {
	Author    *CommitUser `json:"author,omitempty"`
	Committer *CommitUser `json:"committer,omitempty"`
	Message   string      `json:"message,omitempty"`
	Tree      *TreeRef    `json:"tree,omitempty"`
}

type TreeRef struct {
	SHA string `json:"sha,omitempty"`
}

type CommitParent struct {
	SHA string `json:"sha,omitempty"`
}

type Commit struct {
	SHA       string          `json:"sha,omitempty"`
	Commit    *CommitDetail   `json:"commit,omitempty"`
	Author    *CommitUser     `json:"author,omitempty"`
	Committer *CommitUser     `json:"committer,omitempty"`
	Parents   []*CommitParent `json:"parents,omitempty"`
}

//
type Content struct {
	Name            string       `json:"name,omitempty"`
	Path            string       `json:"path,omitempty"`
	SHA             string       `json:"sha,omitempty"`
	Type            string       `json:"type,omitempty"`     // tree / blob / lfs / empty
	Size            int64        `json:"size,omitempty"`
	Content         string       `json:"content,omitempty"`
	Encoding        string       `json:"encoding,omitempty"` // base64
	Entries         []*TreeEntry `json:"entries,omitempty"`
	LFSDownloadURL  string       `json:"lfs_download_url,omitempty"`
	LFSOID          string       `json:"lfs_oid,omitempty"`
	LFSSize         int64        `json:"lfs_size,omitempty"`
}

type TreeEntry struct {
	Name string `json:"name,omitempty"`
	Path string `json:"path,omitempty"`
	SHA  string `json:"sha,omitempty"`
	Type string `json:"type,omitempty"` // tree / blob
	Size int64  `json:"size,omitempty"`
}

//
type errorResponse struct {
	Code    int    `json:"code,omitempty"`
	Message string `json:"message,omitempty"`
	Msg     string `json:"msg,omitempty"`
	Error   string `json:"error,omitempty"`
}
