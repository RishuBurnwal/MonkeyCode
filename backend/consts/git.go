package consts

type GitPlatform string

const (
	GitPlatformGithub GitPlatform = "github"
	GitPlatformGitLab GitPlatform = "gitlab"
	GitPlatformGitea  GitPlatform = "gitea"
	GitPlatformGitee  GitPlatform = "gitee"
	GitPlatformCodeup  GitPlatform = "codeup"
	GitPlatformCnb     GitPlatform = "cnb"
	GitPlatformAtomgit GitPlatform = "atomgit"
)
