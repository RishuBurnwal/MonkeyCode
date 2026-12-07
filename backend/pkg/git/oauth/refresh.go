package oauth

import (
	"encoding/base64"
	"fmt"
	"net/http"
	"net/url"
	"strings"
	"time"
)


type GitlabTokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
	CreatedAt    int64  `json:"created_at"`
	Scope        string `json:"scope"`
}

func (r *GitlabTokenResponse) ExpiresAt() int64 {
	base := r.CreatedAt
	if base <= 0 {
		base = time.Now().Unix()
	}
	return base + int64(r.ExpiresIn)
}

type GiteaTokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
	Scope        string `json:"scope"`
}

func (r *GiteaTokenResponse) ExpiresAt() int64 {
	return time.Now().Unix() + int64(r.ExpiresIn)
}

type GiteeTokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
	Scope        string `json:"scope"`
	CreatedAt    int64  `json:"created_at"`
}

func (r *GiteeTokenResponse) ExpiresAt() int64 {
	if r.CreatedAt > 0 && r.ExpiresIn > 0 {
		return r.CreatedAt + int64(r.ExpiresIn)
	}
	return time.Now().Unix() + int64(r.ExpiresIn)
}


func RefreshGitlab(baseURL, clientID, clientSecret, refreshToken string, proxies ...string) (*GitlabTokenResponse, error) {
	params := url.Values{}
	params.Add("grant_type", "refresh_token")
	params.Add("refresh_token", refreshToken)
	params.Add("client_id", clientID)
	params.Add("client_secret", clientSecret)

	tokenURL := fmt.Sprintf("%s/oauth/token", strings.TrimSuffix(baseURL, "/"))

	result, err := fetchWithProxyAndBody[GitlabTokenResponse](
		http.MethodPost, tokenURL,
		map[string]string{"Content-Type": "application/x-www-form-urlencoded"},
		strings.NewReader(params.Encode()), proxies...,
	)
	if err != nil {
		return nil, fmt.Errorf("refresh gitlab token: %w", err)
	}
	if result.AccessToken == "" {
		return nil, fmt.Errorf("refreshed gitlab access token is empty")
	}
	return result, nil
}

func RefreshGitea(baseURL, clientID, clientSecret, refreshToken string, proxies ...string) (*GiteaTokenResponse, error) {
	params := url.Values{}
	params.Add("grant_type", "refresh_token")
	params.Add("refresh_token", refreshToken)
	params.Add("client_id", clientID)
	params.Add("client_secret", clientSecret)

	tokenURL := fmt.Sprintf("%s/login/oauth/access_token", strings.TrimSuffix(baseURL, "/"))

	result, err := fetchWithProxyAndBody[GiteaTokenResponse](
		http.MethodPost, tokenURL,
		map[string]string{"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"},
		strings.NewReader(params.Encode()), proxies...,
	)
	if err != nil {
		return nil, fmt.Errorf("refresh gitea token: %w", err)
	}
	if result.AccessToken == "" {
		return nil, fmt.Errorf("refreshed gitea access token is empty")
	}
	return result, nil
}

//
//
type CodeupTokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
	Scope        string `json:"scope"`
}

func (r *CodeupTokenResponse) ExpiresAt() int64 {
	return time.Now().Unix() + int64(r.ExpiresIn)
}

//
//
func RefreshCodeup(tokenURL, clientID, clientSecret, refreshToken string, proxies ...string) (*CodeupTokenResponse, error) {
	if tokenURL == "" {
		tokenURL = "https://account.aliyun.com/oauth2/v1/token"
	}
	params := url.Values{}
	params.Add("grant_type", "refresh_token")
	params.Add("refresh_token", refreshToken)
	params.Add("client_id", clientID)
	params.Add("client_secret", clientSecret)

	result, err := fetchWithProxyAndBody[CodeupTokenResponse](
		http.MethodPost, tokenURL,
		map[string]string{"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"},
		strings.NewReader(params.Encode()), proxies...,
	)
	if err != nil {
		return nil, fmt.Errorf("refresh codeup token: %w", err)
	}
	if result.AccessToken == "" {
		return nil, fmt.Errorf("refreshed codeup access token is empty")
	}
	return result, nil
}

//
type CnbTokenResponse struct {
	AccessToken  string `json:"access_token"`
	TokenType    string `json:"token_type"`
	ExpiresIn    int    `json:"expires_in"`
	RefreshToken string `json:"refresh_token"`
	Scope        string `json:"scope"`
}

func (r *CnbTokenResponse) ExpiresAt() int64 {
	return time.Now().Unix() + int64(r.ExpiresIn)
}

//
// POST {webBaseURL}/oauth2/token
// Header: Authorization: Basic b64(client_id:client_secret)
// Body:   grant_type=refresh_token&refresh_token=<token>
//
func RefreshCnb(webBaseURL, clientID, clientSecret, refreshToken string, proxies ...string) (*CnbTokenResponse, error) {
	if webBaseURL == "" {
		webBaseURL = "https://cnb.cool"
	}
	tokenURL := strings.TrimSuffix(webBaseURL, "/") + "/oauth2/token"

	params := url.Values{}
	params.Add("grant_type", "refresh_token")
	params.Add("refresh_token", refreshToken)

	basic := base64.StdEncoding.EncodeToString([]byte(clientID + ":" + clientSecret))
	result, err := fetchWithProxyAndBody[CnbTokenResponse](
		http.MethodPost, tokenURL,
		map[string]string{
			"Content-Type":  "application/x-www-form-urlencoded",
			"Accept":        "application/json",
			"Authorization": "Basic " + basic,
		},
		strings.NewReader(params.Encode()), proxies...,
	)
	if err != nil {
		return nil, fmt.Errorf("refresh cnb token: %w", err)
	}
	if result.AccessToken == "" {
		return nil, fmt.Errorf("refreshed cnb access token is empty")
	}
	return result, nil
}

//
func ExchangeCnbCode(webBaseURL, clientID, clientSecret, code, redirectURI string, proxies ...string) (*CnbTokenResponse, error) {
	if webBaseURL == "" {
		webBaseURL = "https://cnb.cool"
	}
	tokenURL := strings.TrimSuffix(webBaseURL, "/") + "/oauth2/token"

	params := url.Values{}
	params.Add("grant_type", "authorization_code")
	params.Add("code", code)
	if redirectURI != "" {
		params.Add("redirect_uri", redirectURI)
	}

	basic := base64.StdEncoding.EncodeToString([]byte(clientID + ":" + clientSecret))
	result, err := fetchWithProxyAndBody[CnbTokenResponse](
		http.MethodPost, tokenURL,
		map[string]string{
			"Content-Type":  "application/x-www-form-urlencoded",
			"Accept":        "application/json",
			"Authorization": "Basic " + basic,
		},
		strings.NewReader(params.Encode()), proxies...,
	)
	if err != nil {
		return nil, fmt.Errorf("exchange cnb code: %w", err)
	}
	if result.AccessToken == "" {
		return nil, fmt.Errorf("exchanged cnb access token is empty")
	}
	return result, nil
}

func RefreshGitee(refreshToken string) (*GiteeTokenResponse, error) {
	params := url.Values{}
	params.Add("grant_type", "refresh_token")
	params.Add("refresh_token", refreshToken)

	result, err := fetchWithProxyAndBody[GiteeTokenResponse](
		http.MethodPost, "https://gitee.com/oauth/token",
		map[string]string{"Content-Type": "application/x-www-form-urlencoded"},
		strings.NewReader(params.Encode()),
	)
	if err != nil {
		return nil, fmt.Errorf("refresh gitee token: %w", err)
	}
	if result.AccessToken == "" {
		return nil, fmt.Errorf("refreshed gitee access token is empty")
	}
	return result, nil
}
