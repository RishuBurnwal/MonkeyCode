package config

import (
	"fmt"
	"strings"
	"time"

	"github.com/spf13/viper"

	"github.com/chaitin/MonkeyCode/backend/consts"
	"github.com/chaitin/MonkeyCode/backend/pkg/logger"
	"github.com/chaitin/MonkeyCode/backend/pkg/telemetry"
)

type Config struct {
	Debug bool `mapstructure:"debug"`

	Server struct {
		Addr    string `mapstructure:"addr"`
		BaseURL string `mapstructure:"base_url"`
	} `mapstructure:"server"`

	Database Database `mapstructure:"database"`

	Redis struct {
		Host string `mapstructure:"host"`
		Port int    `mapstructure:"port"`
		Pass string `mapstructure:"pass"`
		DB   int    `mapstructure:"db"`
	} `mapstructure:"redis"`

	Session Session `mapstructure:"session"`
	SMTP    SMTP    `mapstructure:"smtp"`

	LLMProxy struct {
		Addr                 string `mapstructure:"addr"`
		BaseURL              string `mapstructure:"base_url"`
		Timeout              string `mapstructure:"timeout"`
		KeepAlive            string `mapstructure:"keep_alive"`
		ClientPoolSize       int    `mapstructure:"client_pool_size"`
		StreamClientPoolSize int    `mapstructure:"stream_client_pool_size"`
		RequestLogPath       string `mapstructure:"request_log_path"`
	} `mapstructure:"llm_proxy"`

	RootPath   string           `mapstructure:"root_path"`
	Logger     logger.Config    `mapstructure:"logger"`
	Telemetry  telemetry.Config `mapstructure:"telemetry"`
	AdminToken string           `mapstructure:"admin_token"`
	Proxies    []string         `mapstructure:"proxies"`

	TaskFlow      TaskFlow            `mapstructure:"taskflow"`
	MCPHub        MCPHub              `mapstructure:"mcp_hub"`
	PublicHost    PublicHost          `mapstructure:"public_host"`
	Task          Task                `mapstructure:"task"`
	TaskSummary   TaskSummary         `mapstructure:"task_summary"`
	Loki          Loki                `mapstructure:"loki"`
	ClickHouse    ClickHouse          `mapstructure:"clickhouse"`
	LLM           LLM                 `mapstructure:"llm"`
	Notify        Notify              `mapstructure:"notify"`
	VMIdle        VMIdle              `mapstructure:"vm_idle"`
	Attachment    Attachment          `mapstructure:"attachment"`
	ObjectStorage ObjectStorageConfig `mapstructure:"object_storage"`
	// Aliyun mirrors mcai-backend's aliyun.public_oss block so the agent-
	// resources Resolver can fall back to that bucket when ObjectStorage is
	// disabled (the same OSS that admin-new writes assets into). Optional.
	Aliyun        AliyunConfig      `mapstructure:"aliyun"`
	StaticFiles   StaticFilesConfig `mapstructure:"static_files"`
	HostInstaller HostInstaller     `mapstructure:"host_installer"`

	Context7ApiKey string `mapstructure:"context7_api_key"`

	Github  GithubConfig  `mapstructure:"github"`
	Gitlab  GitlabConfig  `mapstructure:"gitlab"`
	Gitea   GiteaConfig   `mapstructure:"gitea"`
	Gitee   GiteeConfig   `mapstructure:"gitee"`
	Codeup  CodeupConfig  `mapstructure:"codeup"`
	Cnb     CnbConfig     `mapstructure:"cnb"`
	Atomgit AtomgitConfig `mapstructure:"atomgit"`

	Wechat WechatConfig `mapstructure:"wechat"`

	OAuthLogin OAuthLoginConfig `mapstructure:"oauth_login"`

	InitTeam InitTeam `mapstructure:"init_team"`

	NLS NLS `mapstructure:"nls"`

	Doubao Doubao `mapstructure:"doubao"`

	ReviewAgent ReviewAgent `mapstructure:"review_agent"`
	Security    Security    `mapstructure:"security"`
}

type Security struct {
	BlockPrivateNetwork bool `mapstructure:"block_private_network"`
}

type ReviewAgent struct {
	ModelID string `mapstructure:"model_id"`
	Image   string `mapstructure:"image"`
}

type OAuthLoginConfig struct {
	Google OAuthLoginProviderConfig `mapstructure:"google"`
	Github OAuthLoginProviderConfig `mapstructure:"github"`
}

type OAuthLoginProviderConfig struct {
	Enabled      bool   `mapstructure:"enabled"`
	ClientID     string `mapstructure:"client_id"`
	ClientSecret string `mapstructure:"client_secret"`
	RedirectURL  string `mapstructure:"redirect_url"`
}

// AliyunOSSConfig is structurally identical to mcai-backend's config.OSSConfig
// so the same aliyun.public_oss yaml block can be pasted into mcai-gh/backend
// deploys. Only Endpoint / Bucket / AccessKey / AccessKeySecret / Region are
// read by the agent-resources Resolver; the *Prefix fields are accepted for
// shape parity but unused on this side.
type AliyunOSSConfig struct {
	AvatarPrefix    string `mapstructure:"avatar_prefix"`
	SpecPrefix      string `mapstructure:"spec_prefix"`
	RepoPrefix      string `mapstructure:"repo_prefix"`
	TempPrefix      string `mapstructure:"temp_prefix"`
	Endpoint        string `mapstructure:"endpoint"`
	AccessEndpoint  string `mapstructure:"access_endpoint"`
	AccessKey       string `mapstructure:"access_key"`
	AccessKeySecret string `mapstructure:"access_key_secret"`
	Bucket          string `mapstructure:"bucket"`
	Region          string `mapstructure:"region"`
	MaxSize         int64  `mapstructure:"max_size"`
}

// AliyunConfig mirrors mcai-backend's config.AliyunConfig.
type AliyunConfig struct {
	PublicOSS  AliyunOSSConfig `mapstructure:"public_oss"`
	PrivateOSS AliyunOSSConfig `mapstructure:"private_oss"`
}

type NLS struct {
	AppKey string `mapstructure:"app_key"`
	AkID   string `mapstructure:"ak_id"`
	AkKey  string `mapstructure:"ak_key"`
}

type Doubao struct {
	AppKey string `mapstructure:"app_key"`
	ResourceID string `mapstructure:"resource_id"`
	URL string `mapstructure:"url"`
	BoostingTableID string `mapstructure:"boosting_table_id"`
	BoostingTableName string `mapstructure:"boosting_table_name"`
}

type InitTeam struct {
	Email               string `mapstructure:"email"`
	Password            string `mapstructure:"password"`
	Name                string `mapstructure:"name"`
	Image               string `mapstructure:"image"`
	ExtensionPackageDir string `mapstructure:"extension_package_dir"`
}

type TaskFlow struct {
	GrpcHost string `mapstructure:"grpc_host"`
	GrpcPort int    `mapstructure:"grpc_port"`
	GrpcURL  string `mapstructure:"grpc_url"`
}

type MCPHub struct {
	Enabled         bool   `mapstructure:"enabled"`
	URL             string `mapstructure:"url"`
	Token           string `mapstructure:"token"`
	UpstreamTimeout string `mapstructure:"upstream_timeout"`
}

func (c MCPHub) UpstreamTimeoutDuration() time.Duration {
	timeout := strings.TrimSpace(c.UpstreamTimeout)
	if timeout == "" {
		return 60 * time.Second
	}
	d, err := time.ParseDuration(timeout)
	if err != nil || d <= 0 {
		return 60 * time.Second
	}
	return d
}

type PublicHost struct {
	CountLimit int   `mapstructure:"count_limit"`
	TTLLimit   int64 `mapstructure:"ttl_limit"`
}

type Attachment struct {
	AllowedURLPrefixes []string `mapstructure:"allowed_url_prefixes"`
}

type ObjectStorageConfig struct {
	Enabled         bool   `mapstructure:"enabled"`
	Provider        string `mapstructure:"provider"`
	ForcePathStyle  bool   `mapstructure:"force_path_style"`
	InitBucket      bool   `mapstructure:"init_bucket"`
	PresignExpires  string `mapstructure:"presign_expires"`
	Endpoint        string `mapstructure:"endpoint"`
	AccessEndpoint  string `mapstructure:"access_endpoint"`
	AccessKey       string `mapstructure:"access_key"`
	AccessKeySecret string `mapstructure:"access_key_secret"`
	Bucket          string `mapstructure:"bucket"`
	Region          string `mapstructure:"region"`
	MaxSize         int64  `mapstructure:"max_size"`
	AvatarPrefix    string `mapstructure:"avatar_prefix"`
	SpecPrefix      string `mapstructure:"spec_prefix"`
	RepoPrefix      string `mapstructure:"repo_prefix"`
	TempPrefix      string `mapstructure:"temp_prefix"`
}

type StaticFilesConfig struct {
	Enabled     bool   `mapstructure:"enabled"`
	Dir         string `mapstructure:"dir"`
	RoutePrefix string `mapstructure:"route_prefix"`
}

type HostInstaller struct {
	Mode       string `mapstructure:"mode"`
	BundlePath string `mapstructure:"bundle_path"`
}

type Task struct {
	LogLimit            int    `mapstructure:"log_limit"`
	TaskerTTLSeconds    int    `mapstructure:"tasker_ttl_seconds"`
	CreateReqTTLSeconds int    `mapstructure:"create_req_ttl_seconds"`
	ImageID             string `mapstructure:"image_id"`
	Core                int    `mapstructure:"core"`
	Memory              uint64 `mapstructure:"memory"`
}

type TaskSummary struct {
	Enabled       bool   `mapstructure:"enabled"`
	Model         string `mapstructure:"model"`
	BaseURL       string `mapstructure:"base_url"`       // API Base URL
	ApiKey        string `mapstructure:"api_key"`        // API Key // nolint:revive
	InterfaceType string `mapstructure:"interface_type"`
	Delay         int    `mapstructure:"delay"`
	MaxChars      int    `mapstructure:"max_chars"`
	MaxRounds     int    `mapstructure:"max_rounds"`
	MaxWorkers    int    `mapstructure:"max_workers"`
}

type Loki struct {
	Addr string `mapstructure:"addr"`
}

type ClickHouse struct {
	Addr            string `mapstructure:"addr"`
	Database        string `mapstructure:"database"`
	Table           string `mapstructure:"table"`
	ModelUsageTable string `mapstructure:"model_usage_table"`
	InitEnabled     bool   `mapstructure:"init_enabled"`
	Username        string `mapstructure:"username"`
	Password        string `mapstructure:"password"`
	ReadUsername    string `mapstructure:"read_username"`
	ReadPassword    string `mapstructure:"read_password"`
	MaxOpenConns    int    `mapstructure:"max_open_conns"`
	MaxIdleConns    int    `mapstructure:"max_idle_conns"`
	ConnMaxLifetime int    `mapstructure:"conn_max_lifetime"`
}

type LLM struct {
	BaseURL       string `mapstructure:"base_url"`
	APIKey        string `mapstructure:"api_key"`
	Model         string `mapstructure:"model"`
	InterfaceType string `mapstructure:"interface_type"` // openai_chat, openai_responses, anthropic
}

type Notify struct {
	VMExpireWarningMinutes int `mapstructure:"vm_expire_warning_minutes"`
}

type VMIdle struct {
	SleepSeconds                  int   `mapstructure:"sleep_seconds"`
	RecycleSeconds                int   `mapstructure:"recycle_seconds"`
	RecycleWarnWechatLeadSeconds  []int `mapstructure:"recycle_warn_wechat_lead_seconds"`
	RecycleWarnDefaultLeadSeconds int   `mapstructure:"recycle_warn_default_lead_seconds"`
}

type Session struct {
	ExpireDay int `mapstructure:"expire_day"`
}

type SMTP struct {
	Host     string `mapstructure:"host"`
	Port     string `mapstructure:"port"`
	Username string `mapstructure:"username"`
	Password string `mapstructure:"password"`
	From     string `mapstructure:"from"`
	TLS      bool   `mapstructure:"tls"`
}

type Database struct {
	Master          string `mapstructure:"master"`
	Slave           string `mapstructure:"slave"`
	MaxOpenConns    int    `mapstructure:"max_open_conns"`
	MaxIdleConns    int    `mapstructure:"max_idle_conns"`
	ConnMaxLifetime int    `mapstructure:"conn_max_lifetime"`
}

func Init(dir string) (*Config, error) {
	v := viper.New()
	v.AutomaticEnv()
	v.SetEnvPrefix("MCAI")
	v.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))

	v.SetDefault("debug", false)
	v.SetDefault("server.addr", ":8888")
	v.SetDefault("server.base_url", "")
	v.SetDefault("security.block_private_network", false)
	v.SetDefault("loki.addr", "http://monkeycode-ai-loki:3100")
	v.SetDefault("clickhouse.addr", "")
	v.SetDefault("clickhouse.database", "")
	v.SetDefault("clickhouse.table", "task_logs")
	v.SetDefault("clickhouse.model_usage_table", "model_usage_events")
	v.SetDefault("clickhouse.init_enabled", false)
	v.SetDefault("clickhouse.username", "")
	v.SetDefault("clickhouse.password", "")
	v.SetDefault("clickhouse.read_username", "")
	v.SetDefault("clickhouse.read_password", "")
	v.SetDefault("clickhouse.max_open_conns", 64)
	v.SetDefault("clickhouse.max_idle_conns", 32)
	v.SetDefault("clickhouse.conn_max_lifetime", 3600)
	v.SetDefault("database.master", "")
	v.SetDefault("database.slave", "")
	v.SetDefault("database.max_open_conns", 100)
	v.SetDefault("database.max_idle_conns", 50)
	v.SetDefault("database.conn_max_lifetime", 30)
	v.SetDefault("root_path", "/app")
	v.SetDefault("logger.level", "info")
	v.SetDefault("telemetry.enabled", false)
	v.SetDefault("telemetry.endpoint", "")
	v.SetDefault("telemetry.insecure", true)
	v.SetDefault("telemetry.service_name", "monkeycode-backend")
	v.SetDefault("telemetry.service_version", "")
	v.SetDefault("telemetry.environment", "")
	v.SetDefault("session.expire_day", 30)
	v.SetDefault("smtp.host", "")
	v.SetDefault("smtp.port", 587)
	v.SetDefault("smtp.username", "")
	v.SetDefault("smtp.password", "")
	v.SetDefault("smtp.from", "")
	v.SetDefault("smtp.tls", false)
	v.SetDefault("redis.host", "")
	v.SetDefault("redis.port", 6379)
	v.SetDefault("redis.pass", "")
	v.SetDefault("redis.db", 0)
	v.SetDefault("vm_idle.sleep_seconds", 900)
	v.SetDefault("vm_idle.recycle_seconds", 259200)
	v.SetDefault("init_team.email", "")
	v.SetDefault("init_team.name", "")
	v.SetDefault("init_team.password", "")
	v.SetDefault("init_team.image", "")
	v.SetDefault("init_team.extension_package_dir", "/app/extensions/packages")
	v.SetDefault("taskflow.grpc_url", "")
	v.SetDefault("task.at_keyword", "")
	v.SetDefault("task.host_ids", []string{})
	v.SetDefault("task.create_req_ttl_seconds", 600)
	v.SetDefault("mcp_hub.enabled", false)
	v.SetDefault("mcp_hub.url", "")
	v.SetDefault("mcp_hub.token", "")
	v.SetDefault("mcp_hub.upstream_timeout", "60s")
	v.SetDefault("attachment.allowed_url_prefixes", []string{})
	v.SetDefault("object_storage.enabled", false)
	v.SetDefault("object_storage.provider", "s3")
	v.SetDefault("object_storage.force_path_style", true)
	v.SetDefault("object_storage.init_bucket", false)
	v.SetDefault("object_storage.presign_expires", "168h")
	v.SetDefault("object_storage.endpoint", "http://monkeycode-ai-rustfs:9000")
	v.SetDefault("object_storage.access_endpoint", "")
	v.SetDefault("object_storage.access_key", "")
	v.SetDefault("object_storage.access_key_secret", "")
	v.SetDefault("object_storage.bucket", "monkeycode-ai")
	v.SetDefault("object_storage.region", "us-east-1")
	v.SetDefault("object_storage.max_size", 50<<20)
	v.SetDefault("object_storage.avatar_prefix", "avatar")
	v.SetDefault("object_storage.spec_prefix", "spec")
	v.SetDefault("object_storage.repo_prefix", "repo")
	v.SetDefault("object_storage.temp_prefix", "temp")
	v.SetDefault("static_files.enabled", true)
	v.SetDefault("static_files.dir", "/app/static")
	v.SetDefault("static_files.route_prefix", "/static")
	v.SetDefault("host_installer.mode", "online")
	v.SetDefault("host_installer.bundle_path", "installer/{{.arch}}/host.tgz")
	v.SetDefault("llm_proxy.base_url", "")
	v.SetDefault("wechat.open.app_id", "")
	v.SetDefault("wechat.open.app_secret", "")
	v.SetDefault("wechat.open.scope", "snsapi_login")
	v.SetDefault("wechat.mp.app_id", "")
	v.SetDefault("wechat.mp.app_secret", "")
	v.SetDefault("wechat.mp.token", "")
	v.SetDefault("wechat.mp.templates", map[string]string{})
	v.SetDefault("wechat.mp.mirror_mode", false)
	v.SetDefault("wechat.mp.qa.enabled", false)
	v.SetDefault("wechat.mp.qa.base_url", "")
	v.SetDefault("wechat.mp.qa.api_key", "")
	v.SetDefault("wechat.mp.qa.model", "deepseek-v3.2")
	v.SetDefault("oauth_login.google.enabled", false)
	v.SetDefault("oauth_login.google.client_id", "")
	v.SetDefault("oauth_login.google.client_secret", "")
	v.SetDefault("oauth_login.google.redirect_url", "")
	v.SetDefault("oauth_login.github.enabled", false)
	v.SetDefault("oauth_login.github.client_id", "")
	v.SetDefault("oauth_login.github.client_secret", "")
	v.SetDefault("oauth_login.github.redirect_url", "")

	v.SetConfigType("yaml")
	v.AddConfigPath(dir)
	v.SetConfigName("config")
	v.ReadInConfig()

	if err := normalizeWechatMPTemplates(v); err != nil {
		return nil, err
	}

	c := Config{}
	if err := v.Unmarshal(&c); err != nil {
		return nil, err
	}

	return &c, nil
}

func normalizeWechatMPTemplates(v *viper.Viper) error {
	raw := v.GetStringMap("wechat.mp.templates")
	if len(raw) == 0 {
		return nil
	}

	flat := make(map[string]string, len(raw))
	for key, value := range raw {
		valueStr, ok := value.(string)
		if !ok {
			return fmt.Errorf("invalid wechat.mp.templates value type at %s: %T", key, value)
		}

		normalizedKey := normalizeWechatMPTemplateKey(key)
		if _, exists := flat[normalizedKey]; exists && normalizedKey != key {
			continue
		}
		flat[normalizedKey] = valueStr
	}

	v.Set("wechat.mp.templates", flat)
	return nil
}

func normalizeWechatMPTemplateKey(key string) string {
	switch key {
	case "vm_expiring_soon":
		return string(consts.NotifyEventVMExpiringSoon)
	case "quota_refreshed":
		return string(consts.NotifyEventQuotaRefreshed)
	case "quota_basic_exhausted":
		return string(consts.NotifyEventQuotaBasicExhausted)
	case "quota_pro_exhausted":
		return string(consts.NotifyEventQuotaProExhausted)
	case "quota_ultra_exhausted":
		return string(consts.NotifyEventQuotaUltraExhausted)
	default:
		return key
	}
}

type GithubConfig struct {
	Token   string            `mapstructure:"token"`
	Enabled bool              `mapstructure:"enabled"`
	App     GithubAppConfig   `mapstructure:"app"`
	OAuth   GithubOAuthConfig `mapstructure:"oauth"`
}

type GithubAppConfig struct {
	ID            int64  `mapstructure:"id"`
	WebhookSecret string `mapstructure:"webhook_secret"`
	PrivateKey    string `mapstructure:"private_key"`
	RedirectURL   string `mapstructure:"redirect_url"`
}

type GithubOAuthConfig struct {
	ClientID     string `mapstructure:"client_id"`
	ClientSecret string `mapstructure:"client_secret"`
	RedirectURL  string `mapstructure:"redirect_url"`
}

type GitlabConfig struct {
	Default        string                    `mapstructure:"default"`
	Instances      map[string]GitlabInstance `mapstructure:"instances"`
	WebhookSecret  string                    `mapstructure:"webhook_secret"`
	AllowedDomains []string                  `mapstructure:"allowed_domains"`
}

type GitlabInstance struct {
	Token   string            `mapstructure:"token"`
	BaseURL string            `mapstructure:"base_url"`
	Enabled bool              `mapstructure:"enabled"`
	OAuth   GitlabOAuthConfig `mapstructure:"oauth"`
}

type GitlabOAuthConfig struct {
	ClientID     string   `mapstructure:"client_id"`
	ClientSecret string   `mapstructure:"client_secret"`
	RedirectURL  string   `mapstructure:"redirect_url"`
	Scope        []string `mapstructure:"scope"`
}

type GiteaConfig struct {
	BaseURL string           `mapstructure:"base_url"`
	Token   string           `mapstructure:"token"`
	Enabled bool             `mapstructure:"enabled"`
	OAuth   GiteaOAuthConfig `mapstructure:"oauth"`
}

type GiteaOAuthConfig struct {
	ClientID     string `mapstructure:"client_id"`
	ClientSecret string `mapstructure:"client_secret"`
	RedirectURL  string `mapstructure:"redirect_url"`
}

type GiteeConfig struct {
	BaseURL string           `mapstructure:"base_url"`
	Token   string           `mapstructure:"token"`
	Enabled bool             `mapstructure:"enabled"`
	OAuth   GiteeOAuthConfig `mapstructure:"oauth"`
}

type GiteeOAuthConfig struct {
	ClientID     string `mapstructure:"client_id"`
	ClientSecret string `mapstructure:"client_secret"`
	RedirectURL  string `mapstructure:"redirect_url"`
}

type CodeupConfig struct {
	BaseURL string            `mapstructure:"base_url"`
	Enabled bool              `mapstructure:"enabled"`
	OAuth   CodeupOAuthConfig `mapstructure:"oauth"`
}

//
type CodeupOAuthConfig struct {
	ClientID     string `mapstructure:"client_id"`
	ClientSecret string `mapstructure:"client_secret"`
	RedirectURL  string `mapstructure:"redirect_url"`
	TokenURL string `mapstructure:"token_url"`
	AuthorizeURL string `mapstructure:"authorize_url"`
}

type CnbConfig struct {
	BaseURL string `mapstructure:"base_url"`
	WebBaseURL string         `mapstructure:"web_base_url"`
	Enabled    bool           `mapstructure:"enabled"`
	OAuth      CnbOAuthConfig `mapstructure:"oauth"`
}

type CnbOAuthConfig struct {
	ClientID     string `mapstructure:"client_id"`
	ClientSecret string `mapstructure:"client_secret"`
	RedirectURL  string `mapstructure:"redirect_url"`
	Scope string `mapstructure:"scope"`
}

//
type AtomgitConfig struct {
	BaseURL string `mapstructure:"base_url"`
	Enabled bool   `mapstructure:"enabled"`
}

func (c *Config) IsGithubEnabled() bool {
	return c.Github.Enabled
}

func (c *Config) GetGitlabToken(instanceName string) string {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return ""
	}
	return instance.Token
}

func (c *Config) GetGitlabBaseURL(instanceName string) string {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return ""
	}
	return instance.BaseURL
}

func (c *Config) IsGitlabInstanceEnabled(instanceName string) bool {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return false
	}
	return instance.Enabled
}

func (c *Config) GetGiteaBaseURL() string {
	return c.Gitea.BaseURL
}

func (c *Config) GetGiteaToken() string {
	return c.Gitea.Token
}

func (c *Config) IsGiteaEnabled() bool {
	return c.Gitea.Enabled
}

func (c *Config) GetGiteeBaseURL() string {
	return c.Gitee.BaseURL
}

func (c *Config) GetGiteeToken() string {
	return c.Gitee.Token
}

func (c *Config) IsGiteeEnabled() bool {
	return c.Gitee.Enabled
}

func (c *Config) GetGitlabOAuthClientID(instanceName string) string {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return ""
	}
	return instance.OAuth.ClientID
}

func (c *Config) GetGitlabOAuthClientSecret(instanceName string) string {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return ""
	}
	return instance.OAuth.ClientSecret
}

func (c *Config) GetGitlabOAuthRedirectURL(instanceName string) string {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return ""
	}
	if instance.OAuth.RedirectURL != "" {
		return instance.OAuth.RedirectURL
	}
	return c.Server.BaseURL + "/api/v1/oauth/gitlab/callback"
}

func (c *Config) GetGitlabOAuthScope(instanceName string) string {
	instance, exists := c.Gitlab.Instances[instanceName]
	if !exists {
		return "api"
	}
	if len(instance.OAuth.Scope) > 0 {
		return strings.Join(instance.OAuth.Scope, " ")
	}
	return "api"
}

func (c *Config) GetGiteaOAuthClientID() string {
	return c.Gitea.OAuth.ClientID
}

func (c *Config) GetGiteaOAuthClientSecret() string {
	return c.Gitea.OAuth.ClientSecret
}

func (c *Config) GetGiteaOAuthRedirectURL() string {
	if c.Gitea.OAuth.RedirectURL != "" {
		return c.Gitea.OAuth.RedirectURL
	}
	return c.Server.BaseURL + "/api/v1/oauth/gitea/callback"
}

func (c *Config) GetGiteeOAuthClientID() string {
	return c.Gitee.OAuth.ClientID
}

func (c *Config) GetGiteeOAuthClientSecret() string {
	return c.Gitee.OAuth.ClientSecret
}

func (c *Config) GetGiteeOAuthRedirectURL() string {
	if c.Gitee.OAuth.RedirectURL != "" {
		return c.Gitee.OAuth.RedirectURL
	}
	return c.Server.BaseURL + "/api/v1/oauth/gitee/callback"
}

func (c *Config) IsCodeupEnabled() bool {
	return c.Codeup.Enabled
}

func (c *Config) GetCodeupBaseURL() string {
	if c.Codeup.BaseURL != "" {
		return c.Codeup.BaseURL
	}
	return "https://openapi-rdc.aliyuncs.com"
}

func (c *Config) GetCodeupOAuthClientID() string {
	return c.Codeup.OAuth.ClientID
}

func (c *Config) GetCodeupOAuthClientSecret() string {
	return c.Codeup.OAuth.ClientSecret
}

func (c *Config) GetCodeupOAuthRedirectURL() string {
	if c.Codeup.OAuth.RedirectURL != "" {
		return c.Codeup.OAuth.RedirectURL
	}
	return c.Server.BaseURL + "/api/v1/oauth/codeup/callback"
}

func (c *Config) GetCodeupOAuthTokenURL() string {
	if c.Codeup.OAuth.TokenURL != "" {
		return c.Codeup.OAuth.TokenURL
	}
	return "https://account.aliyun.com/oauth2/v1/token"
}

func (c *Config) GetCodeupOAuthAuthorizeURL() string {
	if c.Codeup.OAuth.AuthorizeURL != "" {
		return c.Codeup.OAuth.AuthorizeURL
	}
	return "https://account.aliyun.com/oauth2/v1/auth"
}

func (c *Config) IsCnbEnabled() bool {
	return c.Cnb.Enabled
}

func (c *Config) GetCnbBaseURL() string {
	if c.Cnb.BaseURL != "" {
		return c.Cnb.BaseURL
	}
	return "https://api.cnb.cool"
}

func (c *Config) GetCnbWebBaseURL() string {
	if c.Cnb.WebBaseURL != "" {
		return c.Cnb.WebBaseURL
	}
	return "https://cnb.cool"
}

func (c *Config) GetCnbOAuthClientID() string {
	return c.Cnb.OAuth.ClientID
}

func (c *Config) GetCnbOAuthClientSecret() string {
	return c.Cnb.OAuth.ClientSecret
}

func (c *Config) GetCnbOAuthRedirectURL() string {
	if c.Cnb.OAuth.RedirectURL != "" {
		return c.Cnb.OAuth.RedirectURL
	}
	return c.Server.BaseURL + "/api/v1/oauth/cnb/callback"
}

func (c *Config) GetCnbOAuthScope() string {
	if c.Cnb.OAuth.Scope != "" {
		return c.Cnb.OAuth.Scope
	}
	return "repo-basic-info repo-code account-profile"
}

func (c *Config) IsAtomgitEnabled() bool {
	return c.Atomgit.Enabled
}

func (c *Config) GetAtomgitBaseURL() string {
	if c.Atomgit.BaseURL != "" {
		return c.Atomgit.BaseURL
	}
	return "https://api.atomgit.com"
}

type WechatConfig struct {
	Open WechatOpenConfig `mapstructure:"open"`
	MP   WechatMPConfig   `mapstructure:"mp"`
}

type WechatOpenConfig struct {
	AppID       string `mapstructure:"app_id"`
	AppSecret   string `mapstructure:"app_secret"`
	CallbackURL string `mapstructure:"callback_url"`
	Scope       string `mapstructure:"scope"`
	Debug       bool   `mapstructure:"debug"`
}

type WechatMPConfig struct {
	AppID          string            `mapstructure:"app_id"`
	AppSecret      string            `mapstructure:"app_secret"`
	Token          string            `mapstructure:"token"`
	EncodingAESKey string            `mapstructure:"encoding_aes_key"`
	Templates      map[string]string `mapstructure:"templates"`
	MirrorMode     bool              `mapstructure:"mirror_mode"`
	QA             WechatMPQAConfig  `mapstructure:"qa"`
}

type WechatMPQAConfig struct {
	Enabled bool   `mapstructure:"enabled"`
	BaseURL string `mapstructure:"base_url"`
	APIKey  string `mapstructure:"api_key"`
	Model   string `mapstructure:"model"`
}
