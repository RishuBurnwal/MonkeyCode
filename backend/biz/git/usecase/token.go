package usecase

import (
	"context"
	"fmt"
	"log/slog"
	"net/url"
	"time"

	"github.com/google/uuid"
	"github.com/patrickmn/go-cache"
	"github.com/samber/do"

	"github.com/chaitin/MonkeyCode/backend/config"
	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/db"
	"github.com/chaitin/MonkeyCode/backend/domain"
	"github.com/chaitin/MonkeyCode/backend/pkg/git/github"
	"github.com/chaitin/MonkeyCode/backend/pkg/git/oauth"
	"github.com/chaitin/MonkeyCode/backend/pkg/netguard"
)

const tokenCacheTTL = 50 * time.Minute
const tokenExpiryBuffer = 5 * time.Minute

type TokenProvider struct {
	repo         domain.GitIdentityRepo
	gh           *github.Github
	siteResolver domain.SiteResolver
	proxies      []string
	tokenCache   *cache.Cache
	logger       *slog.Logger
	guard        *netguard.Guard
}

func NewTokenProvider(i *do.Injector) (*TokenProvider, error) {
	cfg := do.MustInvoke[*config.Config](i)
	logger := do.MustInvoke[*slog.Logger](i)
	tp := &TokenProvider{
		repo:       do.MustInvoke[domain.GitIdentityRepo](i),
		gh:         github.NewGithub(logger, cfg),
		proxies:    cfg.Proxies,
		tokenCache: cache.New(tokenCacheTTL, 10*time.Minute),
		logger:     logger.With("module", "TokenProvider"),
		guard:      netguard.New(cfg.Security.BlockPrivateNetwork),
	}
	if sr, err := do.Invoke[domain.SiteResolver](i); err == nil {
		tp.siteResolver = sr
	}
	return tp, nil
}

func (p *TokenProvider) GetToken(ctx context.Context, identityID uuid.UUID) (string, error) {
	cacheKey := identityID.String()
	if tok, ok := p.tokenCache.Get(cacheKey); ok {
		return tok.(string), nil
	}

	gi, err := p.repo.Get(ctx, identityID)
	if err != nil {
		return "", fmt.Errorf("get git identity: %w", err)
	}

	token, ttl, err := p.resolveToken(ctx, gi)
	if err != nil {
		return "", err
	}

	if ttl <= 0 {
		ttl = tokenCacheTTL
	}
	p.tokenCache.Set(cacheKey, token, ttl)
	return token, nil
}

func (p *TokenProvider) resolveToken(ctx context.Context, gi *db.GitIdentity) (string, time.Duration, error) {
	switch gi.Platform {
	case consts.GitPlatformGithub:
		return p.resolveGithub(ctx, gi)
	case consts.GitPlatformGitLab:
		return p.resolveOAuth(ctx, gi, p.refreshGitlab)
	case consts.GitPlatformGitea:
		return p.resolveOAuth(ctx, gi, p.refreshGitea)
	case consts.GitPlatformGitee:
		return p.resolveOAuth(ctx, gi, p.refreshGitee)
	case consts.GitPlatformCnb:
		return p.resolveOAuth(ctx, gi, p.refreshCnb)
	default:
		if gi.AccessToken == "" {
			return "", 0, fmt.Errorf("git identity %s has no access token", gi.ID)
		}
		return gi.AccessToken, tokenCacheTTL, nil
	}
}

// ── GitHub ─────────────────────────────────────────────────────

func (p *TokenProvider) resolveGithub(ctx context.Context, gi *db.GitIdentity) (string, time.Duration, error) {
	if gi.InstallationID > 0 {
		token, err := p.gh.GetInstallationToken(ctx, gi.InstallationID)
		if err != nil {
			return "", 0, fmt.Errorf("get github installation token: %w", err)
		}
		return token, tokenCacheTTL, nil
	}
	// PAT
	if gi.AccessToken == "" {
		return "", 0, fmt.Errorf("github identity %s has no access token", gi.ID)
	}
	return gi.AccessToken, tokenCacheTTL, nil
}


type refreshFunc func(ctx context.Context, gi *db.GitIdentity) (newToken, newRefresh string, expiresAt time.Time, err error)

func (p *TokenProvider) resolveOAuth(ctx context.Context, gi *db.GitIdentity, refresh refreshFunc) (string, time.Duration, error) {
	if gi.OauthRefreshToken != "" && p.isTokenExpired(gi) {
		token, newRefresh, expiresAt, err := refresh(ctx, gi)
		if err != nil {
			p.logger.WarnContext(ctx, "oauth refresh failed, fallback to stored token",
				"identity_id", gi.ID, "platform", gi.Platform, "error", err)
			if gi.AccessToken != "" {
				return gi.AccessToken, time.Minute, nil
			}
			return "", 0, fmt.Errorf("oauth refresh failed and no stored token: %w", err)
		}

		newTokenPtr := &token
		newRefreshPtr := &newRefresh
		expiresAtPtr := &expiresAt
		if err := p.repo.Update(ctx, gi.UserID, gi.ID, &domain.UpdateGitIdentityReq{
			ID:                gi.ID,
			AccessToken:       newTokenPtr,
			OAuthRefreshToken: newRefreshPtr,
			OAuthExpiresAt:    expiresAtPtr,
		}); err != nil {
			p.logger.ErrorContext(ctx, "failed to persist refreshed token", "identity_id", gi.ID, "error", err)
		}

		ttl := p.calcCacheTTL(expiresAt)
		return token, ttl, nil
	}

	if gi.AccessToken == "" {
		return "", 0, fmt.Errorf("git identity %s has no access token", gi.ID)
	}

	ttl := tokenCacheTTL
	if gi.OauthExpiresAt != nil {
		ttl = p.calcCacheTTL(*gi.OauthExpiresAt)
	}
	return gi.AccessToken, ttl, nil
}

func (p *TokenProvider) isTokenExpired(gi *db.GitIdentity) bool {
	if gi.OauthExpiresAt == nil {
		return true
	}
	return time.Until(*gi.OauthExpiresAt) < tokenExpiryBuffer
}

func (p *TokenProvider) calcCacheTTL(expiresAt time.Time) time.Duration {
	remaining := time.Until(expiresAt) - tokenExpiryBuffer
	if remaining <= 0 {
		return time.Minute
	}
	if remaining > tokenCacheTTL {
		return tokenCacheTTL
	}
	return remaining
}


func (p *TokenProvider) refreshGitlab(ctx context.Context, gi *db.GitIdentity) (string, string, time.Time, error) {
	if err := p.guard.ValidateURL(ctx, gi.BaseURL); err != nil {
		return "", "", time.Time{}, err
	}
	site, err := p.resolveSiteConfig(ctx, gi.BaseURL)
	if err != nil {
		return "", "", time.Time{}, fmt.Errorf("resolve gitlab site: %w", err)
	}
	resp, err := oauth.RefreshGitlab(gi.BaseURL, site.ClientID, site.ClientSecret, gi.OauthRefreshToken, p.proxies...)
	if err != nil {
		return "", "", time.Time{}, err
	}
	return resp.AccessToken, resp.RefreshToken, time.Unix(resp.ExpiresAt(), 0), nil
}

func (p *TokenProvider) refreshGitea(ctx context.Context, gi *db.GitIdentity) (string, string, time.Time, error) {
	if err := p.guard.ValidateURL(ctx, gi.BaseURL); err != nil {
		return "", "", time.Time{}, err
	}
	site, err := p.resolveSiteConfig(ctx, gi.BaseURL)
	if err != nil {
		return "", "", time.Time{}, fmt.Errorf("resolve gitea site: %w", err)
	}
	resp, err := oauth.RefreshGitea(gi.BaseURL, site.ClientID, site.ClientSecret, gi.OauthRefreshToken, p.proxies...)
	if err != nil {
		return "", "", time.Time{}, err
	}
	return resp.AccessToken, resp.RefreshToken, time.Unix(resp.ExpiresAt(), 0), nil
}

func (p *TokenProvider) refreshGitee(_ context.Context, gi *db.GitIdentity) (string, string, time.Time, error) {
	resp, err := oauth.RefreshGitee(gi.OauthRefreshToken)
	if err != nil {
		return "", "", time.Time{}, err
	}
	return resp.AccessToken, resp.RefreshToken, time.Unix(resp.ExpiresAt(), 0), nil
}

//
//
func (p *TokenProvider) refreshCodeup(ctx context.Context, gi *db.GitIdentity) (string, string, time.Time, error) {
	site, err := p.resolveSiteConfig(ctx, gi.BaseURL)
	if err != nil {
		return "", "", time.Time{}, fmt.Errorf("resolve codeup site: %w", err)
	}
	resp, err := oauth.RefreshCodeup(site.BaseURL, site.ClientID, site.ClientSecret, gi.OauthRefreshToken, p.proxies...)
	if err != nil {
		return "", "", time.Time{}, err
	}
	return resp.AccessToken, resp.RefreshToken, time.Unix(resp.ExpiresAt(), 0), nil
}

//
func (p *TokenProvider) refreshCnb(ctx context.Context, gi *db.GitIdentity) (string, string, time.Time, error) {
	if err := p.guard.ValidateURL(ctx, gi.BaseURL); err != nil {
		return "", "", time.Time{}, err
	}
	site, err := p.resolveSiteConfig(ctx, gi.BaseURL)
	if err != nil {
		return "", "", time.Time{}, fmt.Errorf("resolve cnb site: %w", err)
	}
	resp, err := oauth.RefreshCnb(site.BaseURL, site.ClientID, site.ClientSecret, gi.OauthRefreshToken, p.proxies...)
	if err != nil {
		return "", "", time.Time{}, err
	}
	return resp.AccessToken, resp.RefreshToken, time.Unix(resp.ExpiresAt(), 0), nil
}

func (p *TokenProvider) ClearCache(identityID uuid.UUID) {
	p.tokenCache.Delete(identityID.String())
}

func (p *TokenProvider) resolveSiteConfig(ctx context.Context, baseURL string) (*domain.OAuthSiteConfig, error) {
	if p.siteResolver == nil {
		return nil, fmt.Errorf("site resolver not available")
	}
	u, err := url.Parse(baseURL)
	if err != nil {
		return nil, fmt.Errorf("parse base url %q: %w", baseURL, err)
	}
	return p.siteResolver.ResolveByHost(ctx, u.Host)
}
