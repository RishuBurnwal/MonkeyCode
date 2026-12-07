package giturl

import (
	"fmt"
	"net/url"
	"strings"
)

type GitURL struct {
	Host  string
	Owner string
	Repo  string
}

func Parse(raw string) (*GitURL, error) {
	if raw == "" {
		return nil, fmt.Errorf("empty url")
	}

	u, err := url.Parse(raw)
	if err != nil {
		return nil, fmt.Errorf("invalid url: %w", err)
	}

	parts := strings.Split(strings.Trim(u.Path, "/"), "/")
	if len(parts) < 2 {
		return nil, fmt.Errorf("invalid git url %s", u.Path)
	}
	return &GitURL{
		Host:  u.Host,
		Owner: parts[0],
		Repo:  strings.TrimSuffix(parts[1], ".git"),
	}, nil
}

func RepoFullName(raw string) (string, error) {
	u, err := Parse(raw)
	if err != nil {
		return "", err
	}
	return u.Owner + "/" + u.Repo, nil
}

func ParseBranchFromURL(gitURL string) string {
	const treeSegment = "/tree/"
	if _, after, ok := strings.Cut(gitURL, treeSegment); ok {
		branchPart := after
		if slashIdx := strings.Index(branchPart, "/"); slashIdx != -1 {
			branchPart = branchPart[:slashIdx]
		}
		if branchPart != "" {
			return branchPart
		}
	}
	return "main"
}

func ResolveBranch(configuredBranch, repoURL string) string {
	branch := strings.TrimSpace(configuredBranch)
	if branch == "" {
		branch = ParseBranchFromURL(repoURL)
	}
	return branch
}

//
//
func NormalizeCloneURL(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return raw
	}
	if strings.HasSuffix(raw, ".git") {
		return raw
	}
	if !strings.Contains(strings.ToLower(raw), "codeup.aliyun.com") {
		return raw
	}
	return raw + ".git"
}
