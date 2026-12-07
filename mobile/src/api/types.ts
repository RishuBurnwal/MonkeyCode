/**
 */

export type TaskStatus = 'pending' | 'processing' | 'error' | 'finished';
export type TaskType = 'develop' | 'design' | 'review';

export interface ApiEnvelope<T = unknown> {
  code: number;
  message?: string;
  data?: T;
}

export interface ModelBrief {
  id?: string;
  model?: string;
  remark?: string;
  provider?: string;
}

export interface TaskStats {
  input_tokens?: number;
  output_tokens?: number;
  total_tokens?: number;
  llm_requests?: number;
}

export type ConditionType =
  | 'Scheduled' | 'ImagePulled' | 'ProjectCloned' | 'ImageBuilt'
  | 'ContainerCreated' | 'ContainerStarted' | 'Ready' | 'Failed';
export interface Condition {
  type?: ConditionType;
  status?: number;
  reason?: string;
  message?: string;
  progress?: number; // 0-100
  last_transition_time?: number;
}

export interface ProjectTask {
  id: string;
  title?: string;
  content?: string;
  summary?: string;
  status?: TaskStatus;
  type?: TaskType;
  sub_type?: string;
  cli_name?: string;
  repo_url?: string;
  repo_filename?: string;
  branch?: string;
  full_name?: string;
  model?: ModelBrief;
  stats?: TaskStats;
  virtualmachine?: { id?: string; conditions?: Condition[] };
  created_at?: number;
  completed_at?: number;
}

export interface Project {
  id?: string;
  name?: string;
  description?: string;
  full_name?: string;
  repo_url?: string;
  platform?: string;
  auto_review_enabled?: boolean;
  created_at?: number;
  updated_at?: number;
  tasks?: ProjectTask[];
  issues?: { id?: string; status?: string }[];
}

export interface PageInfo {
  page?: number;
  size?: number;
  total?: number;
  total_count?: number;
  has_next_page?: boolean;
}

export interface ListTaskResp {
  tasks?: ProjectTask[];
  page_info?: PageInfo;
}

export interface Cursor {
  cursor?: string;
  has_more?: boolean;
}

export interface ListProjectResp {
  projects?: Project[];
  page?: Cursor;
}

export interface TaskChunkEntry {
  event?: string;
  kind?: string;
  data?: string;
  labels?: Record<string, string>;
  timestamp?: number;
}

export interface TaskRoundsResp {
  chunks?: TaskChunkEntry[];
  has_more?: boolean;
  next_cursor?: string;
}

export interface UserStatus {
  id?: string;
  name?: string;
  username?: string;
  email?: string;
  avatar?: string;
  avatar_url?: string;
  role?: string;
  team?: { id?: string; name?: string };
}

export interface Wallet {
  balance?: number;
  daily_token_balance?: number;
  daily_token_limit?: number;
}

export interface Subscription {
  /** "basic" | "pro" | "ultra" | "flagship" */
  plan?: string;
  expires_at?: string;
  auto_renew?: boolean;
  source?: string;
}

export interface InvitationItem {
  id?: string;
  name?: string;
  avatar_url?: string;
  credits?: number;
  invited_at?: number;
}

export interface InvitationListResp {
  count?: number;
  items?: InvitationItem[];
}

export type OwnerType = 'private' | 'public' | 'team';

export interface Model {
  id?: string;
  model?: string;
  remark?: string;
  provider?: string;
  is_default?: boolean;
  is_free?: boolean;
  is_hidden?: boolean;
  access_level?: string;
  weight?: number;
  owner?: { id?: string; name?: string; type?: OwnerType };
  base_url?: string;
  api_key?: string;
  interface_type?: ModelInterfaceType;
  context_limit?: number;
  output_limit?: number;
  thinking_enabled?: boolean;
  support_image?: boolean;
}

export type ModelInterfaceType = 'openai_chat' | 'openai_responses' | 'anthropic';

export interface CreateModelReq {
  provider: string;
  model: string;
  base_url: string;
  api_key: string;
  interface_type: ModelInterfaceType;
  remark?: string;
  context_limit?: number;
  output_limit?: number;
  thinking_enabled?: boolean;
  support_image?: boolean;
  is_default?: boolean;
}

export interface CheckModelResp {
  success?: boolean;
  error?: string;
}

export type UpdateModelReq = Partial<CreateModelReq>;

export interface ProviderModelItem {
  model?: string;
}

export interface Image {
  id?: string;
  name?: string;
  remark?: string;
  is_default?: boolean;
  owner?: { id?: string; name?: string; type?: OwnerType };
}

export interface Skill {
  id?: string;
  skill_id?: string;
  name?: string;
  description?: string;
  tags?: string[];
}

export type GitPlatform = 'github' | 'gitlab' | 'gitea' | 'gitee' | 'codeup' | 'cnb' | 'atomgit' | 'internal';

export interface AuthRepository {
  url?: string;
  full_name?: string;
  description?: string;
}

export interface GitIdentity {
  id?: string;
  platform?: GitPlatform;
  base_url?: string;
  username?: string;
  email?: string;
  access_token?: string;
  remark?: string;
  organization_id?: string;
  is_installation_app?: boolean;
  created_at?: string;
  authorized_repositories?: AuthRepository[];
}

export interface AddGitIdentityReq {
  platform: GitPlatform;
  base_url: string;
  access_token: string;
  username: string;
  email: string;
  remark?: string;
  organization_id?: string;
}

export interface UpdateGitIdentityReq {
  platform?: GitPlatform;
  base_url?: string;
  access_token?: string;
  username?: string;
  email?: string;
  remark?: string;
  organization_id?: string;
}

export interface OAuthURLResp {
  url?: string;
}

export interface CreateProjectReq {
  name?: string;
  description?: string;
  platform?: GitPlatform;
  git_identity_id?: string;
  repo_url?: string;
}

export interface CreateTaskReq {
  content: string;
  cli_name: string;
  model_id: string;
  host_id: string;
  image_id: string;
  task_type: TaskType;
  repo: { repo_url?: string; branch?: string; zip_url?: string; repo_filename?: string };
  resource: { core: number; memory: number; life: number };
  extra?: { skill_ids?: string[]; project_id?: string; issue_id?: string };
  git_identity_id?: string;
}
