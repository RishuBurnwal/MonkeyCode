# Git platform interface abstract design

## Background

Currently, there is a lot of redundancy in the client implementations of the four Git platforms: GitHub, GitLab, and Gitea (and Gitee):

1. **Type duplication** — `TreeEntry`, `GetBlobResp`, `GitCommit`, `BranchInfo`, `PlatformUserInfo`, `BindRepository`, etc. are repeatedly defined field by field in four packages.
2. **Calling layer switch expansion** — In `ProjectUsecase`, each method of `GetProjectTree`, `GetProjectBlob`, `GetProjectLogs`, and `GetProjectArchive` has a 4-way switch, and the logic is almost the same. The four function bodies of `githubLogsToProjectLogs` / `gitlabLogsToProjectLogs` / `giteaLogsToProjectLogs` / `giteeLogsToProjectLogs` are exactly the same.
3. **Webhook handler duplication** — The three handler structure fields are the same and the process is the same (parse ID → get bot → read body → verify signature → distribute event → construct task). Only the signature verification method, event header name, and payload structure are different.

## Design goals

- Eliminate duplicate type definitions and unify them to the domain layer
- Define `GitPlatformClient` interface, each platform implements this interface
- Use Options struct to unify method parameters, and platform-specific configurations are injected during construction
- Webhook handler extracts common processes, and platform differences are injected through strategy mode
- Maintain API routing compatibility without changing external behavior

## Design Decisions

| Decision items | Choice | Reasons |
|--------|------|------|
| Abstract scope | Comprehensive abstraction (authentication + warehouse operation + Webhook) | All three types of methods have obvious redundancy |
| Parameter unification method | Hybrid method: platform configuration is injected during construction + Options struct carries common parameters | Taking into account type safety and interface simplicity |
| Duplicate type processing | Unified to domain layer | domain already has `AuthRepository`, natural expansion |
| Webhook processing | All abstracted, strategy pattern | The handler process is highly consistent, and differences can be encapsulated |

## Detailed design

### 1. Unified type definition (domain/gitplatform.go)

Unify the repeated types in each platform package to `domain/gitplatform.go`:```go
package domain

import "io"

//TreeEntry file tree node
typeTreeEntry struct {
    Mode int
    Name string
    Path string
    Sha string
    Size int
    LastModifiedAt int64 // GitHub specific, 0 on other platforms
}

// GetRepoTreeResp gets the warehouse file tree response
type GetRepoTreeResp struct {
    Entries[]*TreeEntry
    SHA string
}

// GetBlobResp gets the single file content response
type GetBlobResp struct {
    Content[]byte
    IsBinary bool
    Sha string
    Size int
}

// GitUser submits user information
type GitUser struct {
    Email string
    Name string
    When int64
}

// GitCommit commit information
type GitCommit struct {
    Author *GitUser
    Committer *GitUser
    Message string
    ParentShas[]string
    Sha string
    TreeSha string
}

// GitCommitEntry wraps the commit object
type GitCommitEntry struct {
    Commit *GitCommit
}// GetGitLogsResp Gets the commit history response
type GetGitLogsResp struct {
    Count int
    Entries []*GitCommitEntry
}

// GetRepoArchiveResp Gets the warehouse compressed package response
type GetRepoArchiveResp struct {
    ContentLength int64
    ContentType string
    Readerio.ReadCloser
}

// BranchInfo branch information
type BranchInfo struct {
    Name string
}

// PlatformUserInfo platform user information (merge duplicate definitions for each platform)
type PlatformUserInfo struct {
    Name string
}

// BindRepository binds warehouse information (merges duplicate definitions on each platform)
type BindRepository struct {
    RepoID string
    RepoName string
    FullName string
    RepoURL string
    RepoDescription string
    IsPrivate bool
    Platform string
}
```Removed duplicate definitions in `backend/pkg/git/{github,gitlab,gitea,gitee}/types.go`, and `PlatformUserInfo` and `BindRepository` in `github.go`/`gitlab.go`/`gitea.go` on each platform.### 2. Unified interface definition (domain/gitplatform.go)

Replaces the existing `GitPlatformClient[T]` generic interface:```go
// GitPlatformClient Git platform unified client interface
type GitPlatformClient interface {
    // Authentication
    CheckPAT(ctx context.Context, token, repoURL string) (bool, *BindRepository, error)
    UserInfo(ctx context.Context, token string) (*PlatformUserInfo, error)
    Repositories(ctx context.Context, token string) ([]AuthRepository, error)

    // warehouse operations
    Tree(ctx context.Context, opts *TreeOptions) (*GetRepoTreeResp, error)
    Blob(ctx context.Context, opts *BlobOptions) (*GetBlobResp, error)
    Logs(ctx context.Context, opts *LogsOptions) (*GetGitLogsResp, error)
    Archive(ctx context.Context, opts *ArchiveOptions) (*GetRepoArchiveResp, error)
    Branches(ctx context.Context, opts *BranchesOptions) ([]*BranchInfo, error)// Webhook
    DeleteWebhook(ctx context.Context, opts *WebhookOptions) error
    CreateWebhook(ctx context.Context, opts *CreateWebhookOptions) error
}
```Options structure definition:```go
//TreeOptions gets file tree parameters
typeTreeOptions struct {
    Token string
    Owner string
    Repo string
    Ref string
    Path string
    Recursive bool
    InstallID int64 // GitHub App mode, ignored by other platforms
    IsOAuth bool // GitLab/Gitea OAuth mode, ignored by other platforms
}

// BlobOptions gets file content parameters
typeBlobOptions struct {
    Token string
    Owner string
    Repo string
    Ref string
    Path string
    InstallID int64
    IsOAuth bool
}

//LogsOptions Get submission history parameters
type LogsOptions struct {
    Token string
    Owner string
    Repo string
    Ref string
    Path string
    Limit int
    Offset int
    InstallID int64
    IsOAuth bool
}// ArchiveOptions gets archive parameters
type ArchiveOptions struct {
    Token string
    Owner string
    Repo string
    Ref string
    InstallID int64
    IsOAuth bool
}

// BranchesOptions lists branch parameters
type BranchesOptions struct {
    Token string
    Owner string
    Repo string
    Page int
    PerPage int
    InstallID int64
    IsOAuth bool
}

// WebhookOptions Webhook operation parameters
type WebhookOptions struct {
    Token string
    RepoURL string
    WebhookURL string
    IsOAuth bool
}

// CreateWebhookOptions creates Webhook parameters
typeCreateWebhookOptions struct {
    Token string
    RepoURL string
    WebhookURL string
    SecretToken string
    Events[]string
    IsOAuth bool
}
```### 3. Platform implementationEach platform injects platform-specific configuration (baseURL, isOAuth, etc.) during construction, and the interface method only receives general Options parameters.

**GitHub** (`pkg/git/github/github.go`):
- Structure: `NewGithub(logger, cfg)` unchanged
- `installID` obtained from Options
- Implement the `GitPlatformClient` interface and internally call go-github SDK

**GitLab** (`pkg/git/gitlab/gitlab.go`):
- Structure: `NewGitlab(baseURL, token, logger)` unchanged
- `isOAuth` is set via construction parameters or `WithOAuth(bool)` method
- `Owner`/`Repo` is internally spliced to `projectPath`

**Gitea** (`pkg/git/gitea/gitea.go`):
- Structure: `NewGitea(logger, baseURL)` unchanged
- `baseURL` has been injected during construction and no longer needs to be passed in the method.

### 4. Simplify the call layer (ProjectUsecase)

**Factory Method**:```go
// ClientContext platform client context
typeClientContext struct {
    Owner string
    Repo string
    DefaultBranch string
    InstallID int64
    Token string
}

// getClient returns the corresponding client and context according to the project platform
func (u *ProjectUsecase) getClient(p *db.Project) (domain.GitPlatformClient, *ClientContext, error) {
    gi := p.Edges.GitIdentity
    if gi == nil {
        return nil, nil, errcode.ErrGitOperation.Wrap(fmt.Errorf("project has no git identity"))
    }
    token := gi.AccessToken

    switch p.Platform {
    case consts.GitPlatformGithub:
        parsed, err := giturl.Parse(p.RepoURL)
        if err != nil {
            return nil, nil, err
        }
        return u.gh, &ClientContext{
            Owner: parsed.Owner, Repo: parsed.Repo,
            DefaultBranch: p.Branch, InstallID: gi.InstallationID, Token: token,
        }, nil    case consts.GitPlatformGitLab:
        gl := u.getGitlabClientByBaseURL(gi.BaseURL)
        projectPath, _ := gitlab.ParseProjectPath(p.RepoURL)
        return gl, &ClientContext{
            Owner: projectPath, DefaultBranch: p.Branch, Token: token,
        }, nil

    case consts.GitPlatformGitea:
        owner, repo, _ := gitea.ParseRepoPath(p.RepoURL)
        return u.gta, &ClientContext{
            Owner: owner, Repo: repo, DefaultBranch: p.Branch, Token: token,
        }, nil

default:
        return nil, nil, errcode.ErrGitOperation.Wrap(fmt.Errorf("unsupported platform: %s", p.Platform))
    }
}
```**Simplified example of calling** (take GetProjectTree as an example):```go
func (u *ProjectUsecase) GetProjectTree(ctx context.Context, uid uuid.UUID, req *domain.GetProjectTreeReq) (domain.ProjectTree, error) {
    p, err := u.repo.Get(ctx, uid, req.ID)
    if err != nil {
        return nil, err
    }
    client, cc, err := u.getClient(p)
    if err != nil {
        return nil, err
    }
    ref := req.Ref
    if ref == "" {
        ref = cc.DefaultBranch
    }
    resp, err := client.Tree(ctx, &domain.TreeOptions{
        Token: cc.Token, Owner: cc.Owner, Repo: cc.Repo,
        Ref: ref, Path: req.Path, Recursive: req.Recursive,
        InstallID:cc.InstallID,
    })
    if err != nil {
        return nil, errcode.ErrGitOperation.Wrap(err)
    }
    // Convert domain.TreeEntry → domain.ProjectTreeEntry directly, no platform-specific conversion functions are needed
    return cvt.Iter(resp.Entries, func(_ int, e *domain.TreeEntry) *domain.ProjectTreeEntry {
        return &domain.ProjectTreeEntry{
            Mode: e.Mode, Name: e.Name, Path: e.Path,
            Sha: e.Sha, Size: e.Size, LastModifiedAt: e.LastModifiedAt,
        }
    }), nil
}
```In the same way, `GetProjectBlob`, `GetProjectLogs`, and `GetProjectArchive` all become unified modes, and four repeated conversion functions such as `githubLogsToProjectLogs` are deleted.### 5. Webhook Handler Unification

**Strategy Interface** (`biz/git/handler/v1/webhook_strategy.go`):```go
// WebhookStrategy platform Webhook strategy
type WebhookStrategy interface {
    ValidateSignature(secret string, r *http.Request, body []byte) error
    EventType(r *http.Request) string
    IsPREvent(eventType string) bool
    ParsePREvent(payload []byte) (*PREvent, error)
    Platform() consts.GitPlatform
    TokenEnvKey() string
}// PREvent unified PR/MR event
type PREvent struct {
    Action string
    ID int
    Number int
    Title string
    Body string
    URL string
    Branch string
    Repo domain.Repo
    User domain.User
}
```**Unified handler** (`biz/git/handler/v1/webhook.go`):```go
type WebhookHandler struct {
    cfg *config.Config
    logger *slog.Logger
    redis *redis.Client
    gitbotUsecase domain.GitBotUsecase
    gitTaskUsecase domain.GitTaskUsecase
}func (h *WebhookHandler) Handle(s WebhookStrategy) web.HandlerFunc {
    return func(c *web.Context) error {
        ctx := c.Request().Context()
        id, err := uuid.Parse(c.Param("id"))
        if err != nil {
            return c.String(http.StatusBadRequest, "invalid id")
        }
        bot, err := h.gitbotUsecase.GetByID(ctx, id)
        if err != nil {
            return c.String(http.StatusNotFound, "bot not found")
        }
        body, err := io.ReadAll(c.Request().Body)
        if err != nil {
            return err
        }
        if err := s.ValidateSignature(bot.SecretToken, c.Request(), body); err != nil {
            return c.String(http.StatusUnauthorized, "invalid signature")
        }
        if s.IsPREvent(s.EventType(c.Request())) {
            h.handlePR(ctx, s, bot, body)
        }
        return c.String(http.StatusOK, "ok")
    }
}

func (h *WebhookHandler) handlePR(ctx context.Context, s WebhookStrategy, bot *domain.GitBot, body []byte) {
    ev, err := s.ParsePREvent(body)
    if err != nil {
        h.logger.With("error", err).ErrorContext(ctx, "failed to parse PR event")
        return
    }
    // Unify action filtering
    switch strings.ToLower(ev.Action) {
    case "opened", "synchronize", "synchronized", "reopened", "open", "reopen", "update":
    default:
        return
    }
    token := resolveToken(ctx, h.gitbotUsecase, bot, h.logger)
    if token == "" {
        return
    }
    if !dedup(ctx, h.redis, ev.URL, h.logger) {
        return
    }
    h.gitTaskUsecase.Create(ctx, domain.CreateGitTaskReq{
        HostID: bot.Host.ID,
        ImageID: uuid.MustParse(h.cfg.Task.ImageID),
        Prompt: ev.URL,
        Git: taskflow.Git{Token: token},
        Subject: domain.Subject{ID: fmt.Sprintf("%d", ev.ID), Type: "PullRequest", Title: ev.Title, URL: ev.URL, Number: ev.Number},
        Repo: ev.Repo,
        Platform: s.Platform(),
        User: ev.User,
        Body: ev.Body,
        Time: time.Now(),
        Env: map[string]string{s.TokenEnvKey(): token},
        Bot: bot,
    })
}
```**Strategy implementation for each platform** (lightweight file):

- `webhook_strategy_github.go` — HMAC-SHA256 verification, `X-Github-Event` header, parsing GitHub PR payload
- `webhook_strategy_gitlab.go` — Token direct comparison, `X-Gitlab-Event` header, parsing GitLab MR payload
- `webhook_strategy_gitea.go` — HMAC-SHA256 verification, `X-Gitea-Event` header, parsing Gitea PR payload
- `webhook_strategy_gitee.go` — HMAC-SHA256 verification, `X-Gitee-Event` header, parsing Gitee PR payload

**Route Registration** (to maintain API compatibility):```go
w.Group("/api/v1").POST("/github/webhook/:id", web.BaseHandler(h.Handle(githubStrategy)))
w.Group("/api/v1").POST("/gitlab/webhook/:id", web.BaseHandler(h.Handle(gitlabStrategy)))
w.Group("/api/v1").POST("/gitea/webhook/:id", web.BaseHandler(h.Handle(giteaStrategy)))
w.Group("/api/v1").POST("/gitee/webhook/:id", web.BaseHandler(h.Handle(giteeStrategy)))
```## File change list

### New
- `domain/gitplatform.go` — unified type + interface + Options definition
- `biz/git/handler/v1/webhook.go` — unified webhook handler
- `biz/git/handler/v1/webhook_strategy.go` — WebhookStrategy interface + PREvent
-`biz/git/handler/v1/webhook_strategy_github.go`
-`biz/git/handler/v1/webhook_strategy_gitlab.go`
-`biz/git/handler/v1/webhook_strategy_gitea.go`
-`biz/git/handler/v1/webhook_strategy_gitee.go`

### Modify
- `pkg/git/github/github.go` — implement `GitPlatformClient`, return domain type; delete the definitions of `PlatformUserInfo` and `BindRepository` in the package
- `pkg/git/github/operation.go` — The method signature is changed to an interface method, returning domain type
- `pkg/git/gitlab/gitlab.go` — Same as above
- `pkg/git/gitlab/operation.go` — Same as above
- `pkg/git/gitea/gitea.go` — Same as above
- `pkg/git/gitea/operation.go` — Same as above
- `pkg/git/gitee/gitee.go` — Same as above
- `pkg/git/gitee/operation.go` — Same as above
- `biz/project/usecase/project.go` — Use `getClient()` factory to replace switch and delete the four repeated conversion functions `githubLogsToProjectLogs`/`gitlabLogsToProjectLogs`/`giteaLogsToProjectLogs`/`giteeLogsToProjectLogs` (directly replaced by a unified domain type)
- `biz/git/usecase/identity.go` — uses new interface
- `domain/gitidentity.go` — Remove old `GitPlatformClient[T]` and `AuthRepositoryInterface`

### Delete
-`pkg/git/github/types.go`
-`pkg/git/gitlab/types.go`
-`pkg/git/gitea/types.go`
-`pkg/git/gitee/operation_types.go`
-`biz/git/handler/v1/webhook_github.go`
-`biz/git/handler/v1/webhook_gitlab.go`
-`biz/git/handler/v1/webhook_gitea.go`
-`biz/git/handler/v1/webhook_gitee.go`

## isOAuth handling

Some methods in GitLab and Gitea require the `isOAuth` parameter to distinguish PAT and OAuth tokens. Processing method: Through option injection when constructing the client:```go
// GitLab
gl := gitlab.NewGitlab(baseURL, token, logger, gitlab.WithOAuth(true))

// Or carried in ClientContext
typeClientContext struct {
    Owner string
    Repo string
    DefaultBranch string
    InstallID int64
    Token string
    IsOAuth bool // GitLab/Gitea use
}
```It is recommended to use the `ClientContext` method because `isOAuth` depends on the specific GitIdentity rather than the platform client instance. Each platform implements the unified addition of the `IsOAuth bool` field in Options, and GitHub can ignore it.

## Compatibility

- API routing path remains unchanged
- Webhook signature verification logic remains unchanged
- No change in external behavior
- All four platforms (GitHub, GitLab, Gitea, Gitee) are included in the abstract scope