package atomgit

const (
	DefaultAPIHost = "api.atomgit.com"
	DefaultWebHost = "atomgit.com"

	//
	//   GET /user/info        → 404 openresty
	//   GET /api/v5/user      → 200 {login,name,id,avatar_url,...}
	APIPrefix = "/api/v5"
)

//
type User struct {
	Login     string `json:"login,omitempty"`
	ID        string `json:"id,omitempty"`
	Name      string `json:"name,omitempty"`
	Email     string `json:"email,omitempty"`
	AvatarURL string `json:"avatar_url,omitempty"`
	HTMLURL   string `json:"html_url,omitempty"`
}

//
//
//	{"id":10085664,"full_name":"caiqj/test","name":"test","path":"test",
//	 "description":"","ssh_url_to_repo":"git@gitcode.com:caiqj/test.git",
//	 "http_url_to_repo":"https://atomgit.com/caiqj/test.git",
//	 "web_url":"https://atomgit.com/caiqj/test","default_branch":"...","private":...}
//
type Repository struct {
	ID            int64  `json:"id,omitempty"`
	Name          string `json:"name,omitempty"`
	Path          string `json:"path,omitempty"`
	FullName      string `json:"full_name,omitempty"`
	Description   string `json:"description,omitempty"`
	DefaultBranch string `json:"default_branch,omitempty"`
	Private       bool   `json:"private,omitempty"`
	SSHURL        string `json:"ssh_url_to_repo,omitempty"`  // SSH clone URL
	HTTPURL       string `json:"http_url_to_repo,omitempty"` // HTTP clone URL
	WebURL        string `json:"web_url,omitempty"`
}

type Branch struct {
	Name      string         `json:"name,omitempty"`
	Protected bool           `json:"protected,omitempty"`
	Commit    *CommitSummary `json:"commit,omitempty"`
}

type CommitSummary struct {
	SHA string `json:"sha,omitempty"`
}

//
type TreeNode struct {
	Mode string `json:"mode,omitempty"`
	Path string `json:"path,omitempty"`
	SHA  string `json:"sha,omitempty"`
	Type string `json:"type,omitempty"`
	Size int64  `json:"size,omitempty"`
}

//
type TreeResp struct {
	SHA  string      `json:"sha,omitempty"`
	Tree []*TreeNode `json:"tree,omitempty"`
}

//
type Content struct {
	Name     string         `json:"name,omitempty"`
	Path     string         `json:"path,omitempty"`
	SHA      string         `json:"sha,omitempty"`
	Size     int64          `json:"size,omitempty"`
	Type     string         `json:"type,omitempty"`
	Encoding string         `json:"encoding,omitempty"` // base64
	Content  string         `json:"content,omitempty"`
	Entries  []*ContentItem `json:"entries,omitempty"`
}

type ContentItem struct {
	Name     string `json:"name,omitempty"`
	Path     string `json:"path,omitempty"`
	SHA      string `json:"sha,omitempty"`
	Size     int64  `json:"size,omitempty"`
	Type     string `json:"type,omitempty"`
	Encoding string `json:"encoding,omitempty"`
}

//
type errorResponse struct {
	Code             int    `json:"code,omitempty"`
	Message          string `json:"message,omitempty"`
	Msg              string `json:"msg,omitempty"`
	Error            string `json:"error,omitempty"`
	ErrorDescription string `json:"error_description,omitempty"`
}
