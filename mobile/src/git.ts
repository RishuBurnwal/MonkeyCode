/**
 */
import { getBaseUrl } from '@/api/client';
import type { GitPlatform } from '@/api/types';

export interface GitPlatformDef {
  key: GitPlatform;
  label: string;
  defaultBaseUrl: string;
  oauth: boolean;
}

export const GIT_PLATFORMS: GitPlatformDef[] = [
  { key: 'github', label: 'GitHub', defaultBaseUrl: 'https://github.com', oauth: true },
  { key: 'gitlab', label: 'GitLab', defaultBaseUrl: 'https://gitlab.com', oauth: true },
  { key: 'gitee', label: 'Gitee', defaultBaseUrl: 'https://gitee.com', oauth: true },
  { key: 'gitea', label: 'Gitea', defaultBaseUrl: 'https://gitea.com', oauth: true },
  { key: 'codeup', label: 'Codeup', defaultBaseUrl: 'https://openapi-rdc.aliyuncs.com', oauth: false },
  { key: 'cnb', label: 'CNB', defaultBaseUrl: 'https://api.cnb.cool', oauth: false },
  { key: 'atomgit', label: 'GitCode', defaultBaseUrl: 'https://api.atomgit.com', oauth: false },
];

export const OAUTH_PLATFORMS = GIT_PLATFORMS.filter((p) => p.oauth);

export function gitPlatformDef(platform?: string): GitPlatformDef | undefined {
  return GIT_PLATFORMS.find((p) => p.key === platform);
}

export function gitPlatformLabel(platform?: string): string {
  return gitPlatformDef(platform)?.label ?? (platform || 'Unknown platform');
}

export const GITLAB_DEFAULT_BASE = 'https://gitlab.com';

/**
 */
export function githubAppInstallUrl(): string {
  return getBaseUrl() === 'https://monkeycode-ai.com'
    ? 'https://github.com/apps/monkeycode-ai/installations/new'
    : 'https://github.com/apps/mcai-dev-nb/installations/new';
}
