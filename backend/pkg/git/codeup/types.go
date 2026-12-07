package codeup

import (
	"bytes"
	"strconv"
)

const DefaultOpenAPIHost = "openapi-rdc.aliyuncs.com"

type flexibleInt int

func (f *flexibleInt) UnmarshalJSON(data []byte) error {
	data = bytes.TrimSpace(data)
	if len(data) == 0 || bytes.Equal(data, []byte("null")) {
		return nil
	}
	if data[0] == '"' && data[len(data)-1] == '"' {
		data = data[1 : len(data)-1]
	}
	if len(data) == 0 {
		return nil
	}
	n, err := strconv.ParseInt(string(data), 10, 64)
	if err != nil {
		return err
	}
	*f = flexibleInt(n)
	return nil
}

//
type Repository struct {
	ID            int64    `json:"id,omitempty"`
	Name          string   `json:"name,omitempty"`
	Path          string   `json:"path,omitempty"`
	NameWithNs    string   `json:"nameWithNamespace,omitempty"`
	PathWithNs    string   `json:"pathWithNamespace,omitempty"`
	Description   string   `json:"description,omitempty"`
	Visibility    string   `json:"visibility,omitempty"` // private / internal
	WebURL        string   `json:"webUrl,omitempty"`
	HTTPCloneURL  string   `json:"httpCloneUrl,omitempty"`
	SSHCloneURL   string   `json:"sshCloneUrl,omitempty"`
	DefaultBranch string   `json:"defaultBranch,omitempty"`
	Permissions   []string `json:"permissions,omitempty"`
	Archived      bool     `json:"archived,omitempty"`
}

type Branch struct {
	Name      string         `json:"name,omitempty"`
	Protected bool           `json:"protected,omitempty"`
	Commit    *CommitSummary `json:"commit,omitempty"`
}

type CommitSummary struct {
	ID        string `json:"id,omitempty"`
	ShortID   string `json:"shortId,omitempty"`
	Title     string `json:"title,omitempty"`
	AuthoredAt string `json:"authoredDate,omitempty"`
}

type TreeNode struct {
	ID    string `json:"id,omitempty"`
	Name  string `json:"name,omitempty"`
	Type  string `json:"type,omitempty"` // tree / blob / commit
	Path  string `json:"path,omitempty"`
	Mode  string `json:"mode,omitempty"`
	IsLFS bool   `json:"isLFS,omitempty"`
}

//
type FileBlob struct {
	FileName    string       `json:"fileName,omitempty"`
	FilePath    string       `json:"filePath,omitempty"`
	Size        flexibleInt  `json:"size,omitempty"`
	Encoding    string       `json:"encoding,omitempty"` // base64 / text
	Content     string       `json:"content,omitempty"`
	CommitID    string       `json:"commitId,omitempty"`
	LastCommitID string      `json:"lastCommitId,omitempty"`
	Ref         string       `json:"ref,omitempty"`
	BlobID      string       `json:"blobId,omitempty"`
}

type CommitStats struct {
	Additions int `json:"additions,omitempty"`
	Deletions int `json:"deletions,omitempty"`
	Total     int `json:"total,omitempty"`
}

type CommitItem struct {
	ID             string       `json:"id,omitempty"`
	ShortID        string       `json:"shortId,omitempty"`
	Title          string       `json:"title,omitempty"`
	Message        string       `json:"message,omitempty"`
	ParentIDs      []string     `json:"parentIds,omitempty"`
	AuthorName     string       `json:"authorName,omitempty"`
	AuthorEmail    string       `json:"authorEmail,omitempty"`
	AuthoredDate   string       `json:"authoredDate,omitempty"`
	CommitterName  string       `json:"committerName,omitempty"`
	CommitterEmail string       `json:"committerEmail,omitempty"`
	CommittedDate  string       `json:"committedDate,omitempty"`
	Stats          *CommitStats `json:"stats,omitempty"`
	WebURL         string       `json:"webUrl,omitempty"`
}

type OrganizationItem struct {
	ID          string `json:"id,omitempty"`
	Name        string `json:"name,omitempty"`
	Description string `json:"description,omitempty"`
	CreatorID   string `json:"creatorId,omitempty"`
	DefaultRole string `json:"defaultRole,omitempty"`
	CreatedAt   string `json:"createdAt,omitempty"`
	UpdateAt    string `json:"updateAt,omitempty"`
}

type WebhookItem struct {
	ID          int64  `json:"id,omitempty"`
	URL         string `json:"url,omitempty"`
	Description string `json:"description,omitempty"`
}

type errorResponse struct {
	ErrorCode    string `json:"errorCode,omitempty"`
	ErrorMessage string `json:"errorMessage,omitempty"`
	Message      string `json:"message,omitempty"`
	RequestID    string `json:"requestId,omitempty"`
}
