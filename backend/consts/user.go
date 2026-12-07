package consts

type UserPlatform string

const (
	UserPlatformBaizhi UserPlatform = "baizhi"
	UserPlatformGoogle UserPlatform = "google"
	UserPlatformGithub UserPlatform = "github"
	UserPlatformGitLab UserPlatform = "gitlab"
	UserPlatformGitea  UserPlatform = "gitea"
	UserPlatformGitee  UserPlatform = "gitee"
	UserPlatformOIDC   UserPlatform = "oidc"
)

type UserStatus string

const (
	UserStatusActive   UserStatus = "active"
	UserStatusInactive UserStatus = "inactive"
	UserStatusBanded   UserStatus = "banded"
)

type UserRole string

const (
	UserRoleIndividual UserRole = "individual"
	UserRoleEnterprise UserRole = "enterprise"
	UserRoleSubAccount UserRole = "subaccount"
	UserRoleAdmin      UserRole = "admin"
)

type RedisKey string

const (
	UserActiveKey RedisKey = "monkeycode_ai:user:active"
)

type DefaultConfigType string

const (
	DefaultConfigTypeModel DefaultConfigType = "model"
	DefaultConfigTypeImage DefaultConfigType = "image"
	DefaultConfigTypeHost  DefaultConfigType = "host"
	UserRoleGitTask        UserRole          = "gittask"
)
