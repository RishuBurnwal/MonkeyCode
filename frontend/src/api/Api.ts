/* eslint-disable */
/* tslint:disable */
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export enum ConstsCliName {
  CliNameCodex = "codex",
  CliNameClaude = "claude",
  CliNameOpencode = "opencode",
}

export enum ConstsGitPlatform {
  GitPlatformGithub = "github",
  GitPlatformGitLab = "gitlab",
  GitPlatformGitea = "gitea",
  GitPlatformGitee = "gitee",
  GitPlatformCodeup = "codeup",
  GitPlatformCnb = "cnb",
  GitPlatformAtomgit = "atomgit",
  GitPlatformInternal = "internal",
}

export enum ConstsHostStatus {
  HostStatusOnline = "online",
  HostStatusOffline = "offline",
}

export enum ConstsInterfaceType {
  InterfaceTypeOpenAIChat = "openai_chat",
  InterfaceTypeOpenAIResponse = "openai_responses",
  InterfaceTypeAnthropic = "anthropic",
}

export enum ConstsModelProvider {
  ModelProviderSiliconFlow = "SiliconFlow",
  ModelProviderOpenAI = "OpenAI",
  ModelProviderOllama = "Ollama",
  ModelProviderDeepSeek = "DeepSeek",
  ModelProviderMoonshot = "Moonshot",
  ModelProviderAzureOpenAI = "AzureOpenAI",
  ModelProviderBaiZhiCloud = "BaiZhiCloud",
  ModelProviderHunyuan = "Hunyuan",
  ModelProviderBaiLian = "BaiLian",
  ModelProviderVolcengine = "Volcengine",
  ModelProviderGoogle = "Gemini",
}

export enum ConstsNotifyChannelKind {
  NotifyChannelDingTalk = "dingtalk",
  NotifyChannelFeishu = "feishu",
  NotifyChannelWeCom = "wecom",
  NotifyChannelWebhook = "webhook",
  NotifyChannelWechatMP = "wechat_mp",
}

export enum ConstsNotifyEventType {
  NotifyEventTaskCreated = "task.created",
  NotifyEventTaskEnded = "task.ended",
  NotifyEventVMExpiringSoon = "vm.expiring_soon",
  NotifyEventQuotaRefreshed = "quota.refreshed",
  NotifyEventQuotaBasicExhausted = "quota.basic_exhausted",
  NotifyEventQuotaProExhausted = "quota.pro_exhausted",
  NotifyEventQuotaUltraExhausted = "quota.ultra_exhausted",
}

export interface ConstsNotifyEventTypeInfo {
  description?: string;
  name?: string;
  type?: ConstsNotifyEventType;
}

export enum ConstsNotifyOwnerType {
  NotifyOwnerUser = "user",
  NotifyOwnerTeam = "team",
}

export enum ConstsOwnerType {
  OwnerTypePrivate = "private",
  OwnerTypePublic = "public",
  OwnerTypeTeam = "team",
}

export enum ConstsPlaygroundAuditStatus {
  AuditStatusSubmit = "submit",
  AuditStatusApproved = "approved",
  AuditStatusRejected = "rejected",
  AuditStatusWithdraw = "withdraw",
}

export enum ConstsPlaygroundItemStatus {
  PlaygroundItemStatusUnPublish = "unpublish",
  PlaygroundItemStatusPublished = "published",
}

export enum ConstsPortStatus {
  PortStatusReversed = "reserved",
  PortStatusConnected = "connected",
}

export enum ConstsPostKind {
  PostKindTask = "task",
  PostKindProject = "project",
  PostKindNormal = "normal",
}

export enum ConstsProjectCollaboratorRole {
  ProjectCollaboratorRoleReadOnly = "read_only",
  ProjectCollaboratorRoleReadWrite = "read_write",
}

export enum ConstsProjectIssuePriority {
  ProjectIssuePriorityOne = 1,
  ProjectIssuePriorityTwo = 2,
  ProjectIssuePriorityThree = 3,
}

export enum ConstsProjectIssueStatus {
  ProjectIssueStatusOpen = "open",
  ProjectIssueStatusClosed = "closed",
  ProjectIssueStatusCompleted = "completed",
}

export enum ConstsSubscriptionPeriodUnit {
  PeriodMonth = "month",
  PeriodYear = "year",
}

export enum ConstsSubscriptionPlan {
  PlanBasic = "basic",
  PlanPro = "pro",
  PlanUltra = "ultra",
}

export enum ConstsTaskStatus {
  TaskStatusPending = "pending",
  TaskStatusProcessing = "processing",
  TaskStatusError = "error",
  TaskStatusFinished = "finished",
}

export enum ConstsTaskSubType {
  TaskSubTypeGenerateDocs = "generate_docs",
  TaskSubTypeGenerateRequirement = "generate_requirement",
  TaskSubTypeGenerateDesign = "generate_design",
  TaskSubTypeGenerateTasklist = "generate_tasklist",
  TaskSubTypeExecuteTask = "execute_task",
  TaskSubTypePrReview = "pr_review",
}

export enum ConstsTaskType {
  TaskTypeDevelop = "develop",
  TaskTypeDesign = "design",
  TaskTypeReview = "review",
}

export enum ConstsTeamMemberRole {
  TeamMemberRoleAdmin = "admin",
  TeamMemberRoleUser = "user",
}

export enum ConstsTerminalMode {
  TerminalModeReadOnly = "read_only",
  TerminalModeReadWrite = "read_write",
}

export enum ConstsTransactionInoutType {
  TransactionInoutTypeIn = "in",
  TransactionInoutTypeOut = "out",
}

export enum ConstsTransactionKind {
  TransactionKindSignupBonus = "signup_bonus",
  TransactionKindVoucherExchange = "voucher_exchange",
  TransactionKindVMConsumption = "vm_consumption",
  TransactionKindModelConsumption = "model_consumption",
  TransactionKindInvitationReward = "invitation_reward",
  TransactionKindProSubscription = "pro_subscription",
  TransactionKindProAutoRenew = "pro_auto_renew",
  TransactionKindUltraSubscription = "ultra_subscription",
  TransactionKindUltraAutoRenew = "ultra_auto_renew",
  TransactionKindProUpgradeRefund = "pro_upgrade_refund",
  TransactionKindDailyGrant = "daily_grant",
  TransactionKindMCPToolConsumption = "mcp_tool_consumption",
  TransactionKindTopUp = "top_up",
  TransactionKindCheckin = "checkin",
  TransactionKindViolationFine = "violation_fine",
  TransactionKindSubscriptionPurchase = "subscription_purchase",
  TransactionKindSubscriptionGrant = "subscription_grant",
  TransactionKindDailyBalanceMigration = "daily_balance_migration",
}

export enum ConstsUserPlatform {
  UserPlatformBaizhi = "baizhi",
  UserPlatformApple = "apple",
  UserPlatformGithub = "github",
  UserPlatformGitLab = "gitlab",
  UserPlatformGitea = "gitea",
  UserPlatformGitee = "gitee",
}

export enum ConstsUserRole {
  UserRoleIndividual = "individual",
  UserRoleEnterprise = "enterprise",
  UserRoleSubAccount = "subaccount",
  UserRoleAdmin = "admin",
  UserRoleGitTask = "gittask",
}

export enum ConstsUserStatus {
  UserStatusActive = "active",
  UserStatusInactive = "inactive",
  UserStatusBanned = "banned",
}

export interface Dbv2Cursor {
  cursor?: string;
  has_next_page?: boolean;
}

export interface Dbv2PageInfo {
  has_next_page?: boolean;
  next_token?: string;
  total_count?: number;
}

export interface DomainAddGitIdentityReq {
  access_token: string;
  base_url: string;
  email: string;
  oauth_site_id?: string;
  platform: ConstsGitPlatform;
  remark?: string;
  username: string;
}

export interface DomainAddTeamAdminReq {
  email: string;
  name: string;
}

export interface DomainAddTeamAdminResp {
  user?: DomainTeamUser;
}

export interface DomainAddTeamGroupReq {
  name: string;
}

export interface DomainAddTeamGroupUsersReq {
  user_ids: string[];
}

export interface DomainAddTeamGroupUsersResp {
  users?: DomainUser[];
}

export interface DomainAddTeamImageReq {
  group_ids: string[];
  name: string;
  remark?: string;
}

export interface DomainAddTeamModelReq {
  api_key: string;
  base_url: string;
  group_ids: string[];
  interface_type: "openai_chat" | "openai_responses" | "anthropic";
  model: string;
  provider: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
}

export interface DomainAddTeamOAuthSiteReq {
  base_url: string;
  client_id: string;
  client_secret: string;
  name: string;
  platform: "gitlab" | "gitea";
  proxy_url?: string;
}

export interface DomainAddTeamUserReq {
  emails: string[];
  group_id?: string;
}

export interface DomainAddTeamUserResp {
  users?: DomainTeamUser[];
}

export interface DomainAddTeamUserWithPasswordResp {
  passwords?: DomainTeamUserPassword[];
  users?: DomainTeamUser[];
}

export interface DomainAppleLoginReq {
  authorization_code?: string;
  full_name?: string;
  identity_token: string;
}

export interface DomainApplyPortReq {
  forward_id?: string;
  /**
   * @min 1
   * @max 65535
   */
  port: number;
  white_list: string[];
}

export interface DomainAudit {
  created_at?: string;
  id?: string;
  operation?: string;
  request?: string;
  response?: string;
  source_ip?: string;
  user?: DomainUser;
  user_agent?: string;
}

export interface DomainAuthRepository {
  description?: string;
  full_name?: string;
  url?: string;
}

export interface DomainAutoRenewReq {
  auto_renew?: boolean;
}

export interface DomainAvailableModelResp {
  access_level?: string;
  id?: string;
  input_price?: number;
  is_free?: boolean;
  is_hidden?: boolean;
  name?: string;
  output_price?: number;
  support_image?: boolean;
}

export interface DomainBranch {
  name?: string;
}

export interface DomainChangePasswordReq {
  current_password?: string;
  /**
   * @minLength 8
   * @maxLength 32
   */
  new_password: string;
}

export interface DomainCheckByConfigReq {
  api_key: string;
  base_url: string;
  interface_type?: "openai_chat" | "openai_responses" | "anthropic";
  model: string;
  provider: ConstsModelProvider;
}

export interface DomainCheckInReq {
  captcha_token: string;
}

export interface DomainCheckInResp {
  checked_in?: boolean;
}

export interface DomainCheckModelResp {
  error?: string;
  success?: boolean;
}

export interface DomainCollaborator {
  avatar_url?: string;
  email?: string;
  enable_credit_consumption?: boolean;
  has_password?: boolean;
  id?: string;
  identities?: DomainUserIdentity[];
  is_blocked?: boolean;
  name?: string;
  permission?: ConstsProjectCollaboratorRole;
  read_only?: boolean;
  role?: ConstsUserRole;
  status?: ConstsUserStatus;
  team?: DomainTeam;
  token?: string;
  wechat_mp_bound?: boolean;
}

export interface DomainCreateCollaboratorItem {
  permission?: ConstsProjectCollaboratorRole;
  user_id?: string;
}

export interface DomainCreateGitBotReq {
  host_id: string;
  name?: string;
  platform: ConstsGitPlatform;
  token: string;
}

export interface DomainCreateImageReq {
  image_name: string;
  is_default?: boolean;
  remark?: string;
}

export interface DomainCreateIssueCommentReq {
  comment: string;
  parent_id?: string;
}

export interface DomainCreateIssueReq {
  assignee_id?: string;
  priority?: ConstsProjectIssuePriority;
  requirement_document?: string;
  title?: string;
}

export interface DomainCreateModelReq {
  api_key: string;
  base_url: string;
  /** @min 1 */
  context_limit?: number;
  interface_type: "openai_chat" | "openai_responses" | "anthropic";
  is_default?: boolean;
  model: string;
  /** @min 1 */
  output_limit?: number;
  provider: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
  thinking_enabled?: boolean;
}

export interface DomainCreateNotifyChannelReq {
  /**
   * @minItems 1
   */
  event_types: ConstsNotifyEventType[];
  headers?: Record<string, string>;
  kind: "dingtalk" | "feishu" | "wecom" | "webhook";
  /** @maxLength 64 */
  name: string;
  secret?: string;
  webhook_url: string;
}

export interface DomainCreateProjectReq {
  description?: string;
  env_variables?: Record<string, any>;
  git_identity_id?: string;
  image_id?: string;
  name?: string;
  platform?: ConstsGitPlatform;
  repo_url?: string;
}

export interface DomainCreateTaskReq {
  cli_name?: ConstsCliName;
  content: string;
  extra?: DomainTaskExtraConfig;
  git_identity_id?: string;
  host_id: string;
  image_id: string;
  model_id: string;
  repo: DomainTaskRepoReq;
  resource: DomainVMResource;
  sub_type?: ConstsTaskSubType;
  system_prompt?: string;
  task_type?: ConstsTaskType;
}

export interface DomainCreateVMReq {
  git_identity_id?: string;
  host_id: string;
  image_id: string;
  install_coding_agents?: boolean;
  life?: number;
  model_id: string;
  name: string;
  repo?: DomainTaskRepoReq;
  resource: DomainResource;
}

export interface DomainCreditConsumptionReq {
  enable_credit_consumption?: boolean;
}

export interface DomainDeleteImageReq {
  id: string;
}

export interface DomainExchangeReq {
  code?: string;
}

export interface DomainFileChangeReq {
  id: string;
  source: string;
  target: string;
}

export interface DomainFilePathReq {
  id: string;
  path: string;
}

export interface DomainFileSaveReq {
  content?: string;
  id: string;
  path: string;
}

export interface DomainGetProviderModelListResp {
  error?: DomainOpenAIError;
  models?: DomainProviderModelListItem[];
}

export interface DomainGitBot {
  created_at?: number;
  host?: DomainHost;
  id?: string;
  name?: string;
  platform?: ConstsGitPlatform;
  /** secret token */
  secret_token?: string;
  /** access token */
  token?: string;
  users?: DomainUser[];
  /** webhook */
  webhook_url?: string;
}

export interface DomainGitBotTask {
  bot?: DomainGitBot;
  created_at?: number;
  /** id */
  id?: string;
  pull_request?: DomainPullRequest;
  repo?: DomainGitRepository;
  status?: ConstsTaskStatus;
}

export interface DomainGitIdentity {
  access_token?: string;
  authorized_repositories?: DomainAuthRepository[];
  base_url?: string;
  created_at?: string;
  email?: string;
  id?: string;
  is_installation_app?: boolean;
  oauth_site_id?: string;
  platform?: ConstsGitPlatform;
  remark?: string;
  repo_page_info?: Dbv2PageInfo;
  username?: string;
}

export interface DomainGitRepository {
  owner?: string;
  platform?: ConstsGitPlatform;
  repo_name?: string;
  url?: string;
}

export interface DomainHost {
  arch?: string;
  cores?: number;
  default?: boolean;
  external_ip?: string;
  groups?: DomainTeamGroup[];
  id?: string;
  is_default?: boolean;
  memory?: number;
  name?: string;
  os?: string;
  owner?: DomainOwner;
  remark?: string;
  status?: ConstsHostStatus;
  version?: string;
  virtualmachines?: DomainVirtualMachine[];
  weight?: number;
}

export interface DomainHostListResp {
  hosts?: DomainHost[];
}

export interface DomainImage {
  created_at?: number;
  id?: string;
  is_default?: boolean;
  name?: string;
  owner?: DomainOwner;
  remark?: string;
}

export interface DomainImportLicenseResp {
  license_id?: string;
  state?: DomainLicenseState;
}

export interface DomainInstallCommand {
  command?: string;
}

export interface DomainInvitationItem {
  avatar_url?: string;
  credits?: number;
  id?: string;
  invited_at?: number;
  name?: string;
}

export interface DomainInvitationListResp {
  count?: number;
  items?: DomainInvitationItem[];
  page?: Dbv2PageInfo;
}

export interface DomainLicenseMachineCodeResp {
  generated_at?: string;
  installation_id?: string;
  product?: DomainLicenseProduct;
  product_version?: string;
  version?: number;
}

export enum DomainLicenseProduct {
  LicenseProductMonkeyCodeEnterprise = "monkeycode-enterprise",
}

export enum DomainLicenseState {
  LicenseStateMissing = "missing",
  LicenseStateActive = "active",
  LicenseStateExpired = "expired",
  LicenseStateInvalid = "invalid",
}

export interface DomainLicenseStatusResp {
  customer_name?: string;
  expires_at?: string;
  license_id?: string;
  seats?: number;
  state?: DomainLicenseState;
  used_seats?: number;
}

export interface DomainListAuditsResponse {
  audits?: DomainAudit[];
  page?: Dbv2Cursor;
}

export interface DomainListCollaboratorsResp {
  collaborators?: DomainCollaborator[];
}

export interface DomainListGitBotResp {
  bots?: DomainGitBot[];
}

export interface DomainListGitBotTaskResp {
  page_info?: Dbv2PageInfo;
  tasks?: DomainGitBotTask[];
}

export interface DomainListImageResp {
  images?: DomainImage[];
  page?: Dbv2Cursor;
}

export interface DomainListIssueCommentsResp {
  comments?: DomainProjectIssueComment[];
  page?: Dbv2Cursor;
}

export interface DomainListIssuesResp {
  issues?: DomainProjectIssue[];
  page?: Dbv2Cursor;
}

export interface DomainAdminPanel {
  admin_email?: string;
  admin_password?: string;
  edition?: string;
  manager_path?: string;
}

export interface DomainAgentSettings {
  default_system_prompt?: string;
  fallback_enabled?: boolean;
  fallback_model_id?: string;
  system_prompt?: string;
}

export interface DomainUpdateAgentSettingsReq {
  fallback_enabled?: boolean;
  fallback_model_id?: string;
  system_prompt?: string;
}

export interface DomainAgentSoul {
  content?: string;
  created_at?: string;
  id?: string;
  is_default?: boolean;
  is_system?: boolean;
  name?: string;
  updated_at?: string;
}

export interface DomainAgentSoulsResp {
  default_system_prompt?: string;
  max_length?: number;
  souls?: DomainAgentSoul[];
}

export interface DomainCreateAgentSoulReq {
  content: string;
  name: string;
}

export interface DomainUpdateAgentSoulReq {
  content?: string;
  name?: string;
}

export interface DomainListModelResp {
  models?: DomainModel[];
  page?: Dbv2Cursor;
}

export interface DomainListPlaygroundPostResp {
  page?: Dbv2Cursor;
  playground_posts?: DomainPlaygroundPost[];
}

export interface DomainListProjectResp {
  page?: Dbv2Cursor;
  projects?: DomainProject[];
}

export interface DomainListTaskResp {
  page_info?: Dbv2PageInfo;
  tasks?: DomainProjectTask[];
}

export interface DomainListTeamGroupUsersResp {
  users?: DomainUser[];
}

export interface DomainListTeamGroupsResp {
  groups?: DomainTeamGroup[];
}

export interface DomainListTeamHostsResp {
  hosts?: DomainHost[];
}

export interface DomainListTeamImagesResp {
  images?: DomainTeamImage[];
}

export interface DomainListTeamModelsResp {
  models?: DomainTeamModel[];
}

export interface DomainListTeamOAuthSitesResp {
  sites?: DomainTeamOAuthSite[];
}

export interface DomainListTransactionResp {
  page?: Dbv2PageInfo;
  transactions?: DomainTransactionLog[];
}

export interface DomainListUserPlaygroundPostResp {
  page?: Dbv2Cursor;
  playground_posts?: DomainPlaygroundPost[];
}

export interface DomainMemberListResp {
  member_limit?: number;
  members?: DomainTeamMemberInfo[];
}

export interface DomainModel {
  access_level?: string;
  api_key?: string;
  base_url?: string;
  context_limit?: number;
  created_at?: number;
  id?: string;
  interface_type?: ConstsInterfaceType;
  is_default?: boolean;
  is_free?: boolean;
  is_hidden?: boolean;
  last_check_at?: number;
  last_check_error?: string;
  last_check_success?: boolean;
  model?: string;
  output_limit?: number;
  owner?: DomainOwner;
  provider?: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
  thinking_enabled?: boolean;
  updated_at?: number;
  weight?: number;
}

export interface DomainModelBrief {
  access_level?: string;
  context_limit?: number;
  created_at?: number;
  id?: string;
  interface_type?: ConstsInterfaceType;
  is_free?: boolean;
  is_hidden?: boolean;
  last_check_at?: number;
  last_check_error?: string;
  last_check_success?: boolean;
  model?: string;
  output_limit?: number;
  owner?: DomainOwner;
  provider?: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
  thinking_enabled?: boolean;
  updated_at?: number;
  weight?: number;
}

export interface DomainNotifyChannel {
  created_at?: number;
  enabled?: boolean;
  event_types?: ConstsNotifyEventType[];
  id?: string;
  kind?: ConstsNotifyChannelKind;
  name?: string;
  owner_id?: string;
  owner_type?: ConstsNotifyOwnerType;
  scope?: string;
  webhook_url?: string;
}

export enum DomainOAuthSiteType {
  OAuthSiteTypeDomestic = "domestic",
  OAuthSiteTypeInternational = "international",
}

export interface DomainOAuthURLResp {
  url?: string;
}

export interface DomainOpenAIError {
  message?: string;
  type?: string;
}

export interface DomainOwner {
  id?: string;
  name?: string;
  type?: ConstsOwnerType;
}

export interface DomainPlaygroundAuditLog {
  created_at?: number;
  id?: string;
  reason?: string;
  status?: ConstsPlaygroundAuditStatus;
}

export interface DomainPlaygroundNormalPost {
  code?: string;
  content?: string;
  id?: string;
  images?: string[];
  playground_post_id?: string;
  title?: string;
}

export interface DomainPlaygroundPost {
  audit_log?: DomainPlaygroundAuditLog;
  created_at?: number;
  id?: string;
  kind?: ConstsPostKind;
  normal_post?: DomainPlaygroundNormalPost;
  status?: ConstsPlaygroundItemStatus;
  task_post?: DomainPlaygroundTaskPost;
  updated_at?: number;
  user?: DomainUser;
  views?: number;
}

export interface DomainPlaygroundTaskPost {
  cli?: ConstsCliName;
  code?: string;
  content?: string;
  created_at?: number;
  id?: string;
  images?: string[];
  playground_post_id?: string;
  task_id?: string;
  title?: string;
  updated_at?: number;
}

export interface DomainPluginListItem {
  active_version?: string;
  description?: string;
  entry?: string;
  id?: string;
  is_force_delivery?: boolean;
  name?: string;
}

export interface DomainPresignReq {
  filename: string;
}

export interface DomainPresignResp {
  access_url?: string;
  upload_url?: string;
}

export interface DomainProject {
  auto_review_enabled?: boolean;
  collaborators?: DomainCollaborator[];
  created_at?: number;
  description?: string;
  env_variables?: Record<string, any>;
  full_name?: string;
  git_identity_id?: string;
  id?: string;
  image_id?: string;
  issues?: DomainProjectIssue[];
  name?: string;
  platform?: ConstsGitPlatform;
  repo_url?: string;
  tasks?: DomainProjectTask[];
  updated_at?: number;
  user?: DomainUser;
}

export interface DomainProjectBlob {
  content?: number[];
  is_binary?: boolean;
  /** SHA */
  sha?: string;
  size?: number;
}

export interface DomainProjectCommit {
  author?: DomainProjectCommitUser;
  committer?: DomainProjectCommitUser;
  message?: string;
  parent_shas?: string[];
  sha?: string;
  tree_sha?: string;
}

export interface DomainProjectCommitEntry {
  commit?: DomainProjectCommit;
}

export interface DomainProjectCommitUser {
  email?: string;
  name?: string;
  when?: number;
}

export interface DomainProjectIssue {
  assignee?: DomainUser;
  created_at?: number;
  design_document?: string;
  id?: string;
  priority?: ConstsProjectIssuePriority;
  requirement_document?: string;
  status?: ConstsProjectIssueStatus;
  summary?: string;
  title?: string;
  user?: DomainUser;
}

export interface DomainProjectIssueComment {
  comment?: string;
  created_at?: number;
  creator?: DomainUser;
  id?: string;
  parent?: DomainProjectIssueComment;
  replies?: DomainProjectIssueComment[];
}

export interface DomainProjectLogs {
  count?: number;
  entries?: DomainProjectCommitEntry[];
}

export interface DomainProjectTask {
  branch?: string;
  cli_name?: ConstsCliName;
  completed_at?: number;
  content?: string;
  created_at?: number;
  extra?: DomainTaskExtraConfig;
  full_name?: string;
  id: string;
  identity?: DomainGitIdentity;
  image?: DomainImage;
  model?: DomainModelBrief;
  repo_filename?: string;
  repo_url?: string;
  stats?: DomainTaskStats;
  status?: ConstsTaskStatus;
  sub_type?: ConstsTaskSubType;
  summary?: string;
  title?: string;
  type?: ConstsTaskType;
  virtualmachine?: DomainVirtualMachine;
}

export interface DomainProjectTreeEntry {
  last_modified_at?: number;
  mode?: number;
  name?: string;
  path?: string;
  sha?: string;
  size?: number;
}

export interface DomainProviderModelListItem {
  model?: string;
}

export interface DomainPullRequest {
  title?: string;
  url?: string;
}

export interface DomainRechargeReq {
  credits?: number;
  period_count?: number;
  period_unit?: ConstsSubscriptionPeriodUnit;
  plan?: ConstsSubscriptionPlan;
}

export interface DomainRechargeResp {
  url?: string;
}

export interface DomainRecyclePortReq {
  forward_id: string;
}

export interface DomainRedeemCaptchaReq {
  solutions?: number[];
  token?: string;
}

export interface DomainRepositoryItem {
  repo_filename?: string;
  repo_name?: string;
  repo_url?: string;
}

export interface DomainResetUserPasswordEmailReq {
  captcha_token: string;
  emails: string[];
}

export interface DomainResetUserPasswordReq {
  /**
   * @minLength 8
   * @maxLength 32
   */
  new_password: string;
  token: string;
}

export interface DomainResource {
  cpu?: number;
  memory?: number;
}

export interface DomainSendBindEmailVerificationReq {
  email: string;
}

export interface DomainShareGitBotReq {
  /** git bot ID */
  id?: string;
  user_ids?: string[];
}

export interface DomainSharePostReq {
  code?: string;
  content: string;
  images?: string[];
  title: string;
}

export interface DomainSharePostResp {
  id?: string;
}

export interface DomainShareTaskReq {
  code?: string;
  content: string;
  images?: string[];
  title: string;
}

export interface DomainShareTaskResp {
  id?: string;
}

export interface DomainShareTerminalReq {
  id: string;
  mode?: ConstsTerminalMode;
  terminal_id?: string;
}

export interface DomainShareTerminalResp {
  password?: string;
}

export interface DomainSiteInfo {
  base_url?: string;
  name?: string;
  site_type?: DomainOAuthSiteType;
}

export interface DomainSitesResp {
  sites?: DomainSiteInfo[];
}

export interface DomainSkillListItem {
  active_version?: string;
  description?: string;
  id?: string;
  is_force_delivery?: boolean;
  name?: string;
}

export interface DomainSpeechRecognitionData {
  /**
   */
  error?: string;
  /**
   * @example false
   */
  is_final?: boolean;
  /**
   */
  text?: string;
  /**
   * @example 1640995200000
   */
  timestamp?: number;
  /**
   * @example "result"
   */
  type?: string;
  /**
   * @example "uuid"
   */
  user_id?: string;
}

export interface DomainSpeechRecognitionEvent {
  data?: DomainSpeechRecognitionData;
  event?: string;
}

export interface DomainStats {
  /** @example 5672 */
  repo_stars?: number;
}

export interface DomainSubscribeReq {
  plan: "pro" | "ultra";
}

export interface DomainSubscriptionResp {
  auto_renew?: boolean;
  enable_credit_consumption?: boolean;
  expires_at?: string;
  /** "basic" | "pro" | "ultra" */
  plan?: string;
  /** "purchase" | "team_member" | "admin_grant" | "invitation" */
  source?: string;
}

export interface DomainTask {
  branch?: string;
  cli_name?: ConstsCliName;
  completed_at?: number;
  content?: string;
  created_at?: number;
  extra?: DomainTaskExtraConfig;
  full_name?: string;
  id?: string;
  identity?: DomainGitIdentity;
  image?: DomainImage;
  model?: DomainModelBrief;
  repo_filename?: string;
  repo_url?: string;
  stats?: DomainTaskStats;
  status?: ConstsTaskStatus;
  sub_type?: ConstsTaskSubType;
  summary?: string;
  title?: string;
  type?: ConstsTaskType;
  virtualmachine?: DomainVirtualMachine;
}

export interface DomainTaskExtraConfig {
  issue_id?: string;
  plugin_ids?: string[];
  project_id?: string;
  skill_ids?: string[];
}

export interface DomainTaskRepoReq {
  /** @default "master" */
  branch?: string;
  repo_filename?: string;
  repo_url?: string;
  zip_url?: string;
}

export interface DomainTaskStats {
  input_tokens?: number;
  llm_requests?: number;
  output_tokens?: number;
  total_tokens?: number;
}

export interface DomainTeam {
  id?: string;
  name?: string;
}

export interface DomainTeamGroup {
  created_at?: number;
  id?: string;
  name?: string;
  updated_at?: number;
  users?: DomainUser[];
}

export interface DomainTeamImage {
  created_at?: number;
  groups?: DomainTeamGroup[];
  id?: string;
  name?: string;
  remark?: string;
  updated_at?: number;
}

export interface DomainTeamLoginReq {
  captcha_token: string;
  email: string;
  password: string;
}

export interface DomainTeamMember {
  team_id?: string;
  team_name?: string;
  team_role?: ConstsTeamMemberRole;
  user_id?: string;
}

export interface DomainTeamMemberInfo {
  created_at?: number;
  last_active_at?: number;
  role?: ConstsTeamMemberRole;
  user?: DomainUser;
}

export interface DomainTeamModel {
  api_key?: string;
  base_url?: string;
  created_at?: number;
  groups?: DomainTeamGroup[];
  id?: string;
  interface_type?: ConstsInterfaceType;
  is_hidden?: boolean;
  last_check_at?: number;
  last_check_error?: string;
  last_check_success?: boolean;
  model?: string;
  provider?: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
  updated_at?: number;
}

export interface DomainTeamOAuthSite {
  base_url?: string;
  client_id?: string;
  client_secret?: string;
  created_at?: number;
  id?: string;
  name?: string;
  platform?: string;
  proxy_url?: string;
  site_type?: string;
  updated_at?: number;
}

export interface DomainTeamUser {
  team?: DomainTeam;
  user?: DomainUser;
}

export interface DomainTeamUserInfo {
  teams?: DomainTeamMember[];
  user?: DomainUser;
}

export interface DomainTeamUserPassword {
  email?: string;
  password?: string;
}

export interface DomainTerminal {
  connected_count?: number;
  created_at?: number;
  id?: string;
  title?: string;
}

export interface DomainTransactionLog {
  amount?: number;
  amount_balance?: number;
  amount_daily?: number;
  created_at?: number;
  inout_type?: ConstsTransactionInoutType;
  kind?: ConstsTransactionKind;
  remark?: string;
}

export interface DomainUpdateGitBotReq {
  host_id?: string;
  id: string;
  name?: string;
  platform?: ConstsGitPlatform;
  token?: string;
}

export interface DomainUpdateGitIdentityReq {
  access_token?: string;
  base_url?: string;
  clear_oauth_site_id?: boolean;
  email?: string;
  oauth_site_id?: string;
  platform?: ConstsGitPlatform;
  remark?: string;
  username?: string;
}

export interface DomainUpdateHostReq {
  is_default?: boolean;
  remark?: string;
  /**
   * @min 1
   */
  weight?: number;
}

export interface DomainUpdateImageReq {
  image_name?: string;
  is_default?: boolean;
  remark?: string;
}

export interface DomainUpdateIssueReq {
  assignee_id?: string;
  design_document?: string;
  priority?: ConstsProjectIssuePriority;
  requirement_document?: string;
  status?: ConstsProjectIssueStatus;
  title?: string;
}

export interface DomainUpdateModelReq {
  api_key?: string;
  base_url?: string;
  /** @min 1 */
  context_limit?: number;
  interface_type?: "openai_chat" | "openai_responses" | "anthropic";
  is_default?: boolean;
  model?: string;
  /** @min 1 */
  output_limit?: number;
  provider?: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
  thinking_enabled?: boolean;
}

export interface DomainUpdateNotifyChannelReq {
  enabled?: boolean;
  event_types?: ConstsNotifyEventType[];
  headers?: Record<string, string>;
  name?: string;
  secret?: string;
  webhook_url?: string;
}

export interface DomainUpdateProjectReq {
  collaborators?: DomainCreateCollaboratorItem[];
  description?: string;
  env_variables?: Record<string, any>;
  image_id?: string;
  name?: string;
}

export interface DomainUpdateTeamGroupReq {
  name: string;
}

export interface DomainUpdateTeamHostReq {
  group_ids?: string[];
  remark?: string;
}

export interface DomainUpdateTeamImageReq {
  group_ids?: string[];
  name?: string;
  remark?: string;
}

export interface DomainUpdateTeamModelReq {
  api_key?: string;
  base_url?: string;
  group_ids?: string[];
  interface_type?: "openai_chat" | "openai_responses" | "anthropic";
  model?: string;
  provider?: string;
  remark?: string;
  support_image?: boolean;
  temperature?: number;
}

export interface DomainUpdateTeamOAuthSiteReq {
  base_url?: string;
  client_id?: string;
  client_secret?: string;
  name?: string;
  proxy_url?: string;
}

export interface DomainUpdateTeamUserReq {
  is_blocked?: boolean;
}

export interface DomainUpdateTeamUserResp {
  user?: DomainUser;
}

export interface DomainUpdateUserResp {
  message?: string;
  success?: boolean;
  user?: DomainUser;
}

export interface DomainUpdateVMReq {
  host_id: string;
  id: string;
  /**
   * @min 3600
   */
  life?: number;
}

export interface DomainUser {
  avatar_url?: string;
  email?: string;
  enable_credit_consumption?: boolean;
  has_password?: boolean;
  id?: string;
  identities?: DomainUserIdentity[];
  is_blocked?: boolean;
  name?: string;
  read_only?: boolean;
  role?: ConstsUserRole;
  status?: ConstsUserStatus;
  team?: DomainTeam;
  token?: string;
  wechat_mp_bound?: boolean;
}

export interface DomainUserIdentity {
  avatar_url?: string;
  email?: string;
  id?: string;
  identity_id?: string;
  platform?: ConstsUserPlatform;
  username?: string;
}

export interface DomainVMPort {
  error_message?: string;
  forward_id?: string;
  port?: number;
  preview_url?: string;
  status?: ConstsPortStatus;
  success?: boolean;
  white_list?: string[];
}

export interface DomainVMResource {
  /** @default 1 */
  core?: number;
  life?: number;
  /** @default 1024 */
  memory?: number;
}

export interface DomainVirtualMachine {
  conditions?: GitInChaitinNetAiMonkeycodeMonkeycodeAiEntTypesCondition[];
  cores?: number;
  created_at?: number;
  environment_id?: string;
  git_identity?: DomainGitIdentity;
  host?: DomainHost;
  hostname?: string;
  id?: string;
  life_time_seconds?: number;
  memory?: number;
  name?: string;
  os?: string;
  owner?: DomainUser;
  ports?: DomainVMPort[];
  repo?: DomainRepositoryItem;
  status?: GithubComChaitinMonkeyCodeBackendPkgTaskflowVirtualMachineStatus;
  version?: string;
}

export interface DomainWallet {
  balance?: number;
  daily_token_balance?: number;
  daily_token_limit?: number;
  id?: string;
}

export interface GitInChaitinNetAiMonkeycodeMonkeycodeAiEntTypesCondition {
  /** Timestamp when condition last changed (Unix ms) */
  last_transition_time?: number;
  /** Human-readable message */
  message?: string;
  /** Progress percentage 0-100 (optional, for long operations) */
  progress?: number;
  /** Machine-readable reason code (CamelCase) */
  reason?: string;
  /** Condition status<br> - 0: unknown 1: in progress 2: completed 3: failed */
  status?: GitInChaitinNetAiMonkeycodeMonkeycodeAiEntTypesConditionStatus;
  /** Condition<br> - Scheduled: Task has been scheduled<br>- ImagePulled: Base image has been pulled<br>- ProjectCloned: Project repository has been cloned<br> - ImageBuilt: Agent image has been built<br> - ContainerCreated: Container has been created<br>- ContainerStarted: Container has been started<br>- Ready: Environment is ready<br>- Failed: Environment creation failed */
  type?: GitInChaitinNetAiMonkeycodeMonkeycodeAiEntTypesConditionType;
}

export enum GitInChaitinNetAiMonkeycodeMonkeycodeAiEntTypesConditionStatus {
  ConditionStatusCONDITIONSTATUSUNKNOWN = 0,
  ConditionStatusCONDITIONSTATUSINPROGRESS = 1,
  ConditionStatusCONDITIONSTATUSTRUE = 2,
  ConditionStatusCONDITIONSTATUSFALSE = 3,
}

export enum GitInChaitinNetAiMonkeycodeMonkeycodeAiEntTypesConditionType {
  ConditionTypeScheduled = "Scheduled",
  ConditionTypeImagePulled = "ImagePulled",
  ConditionTypeProjectCloned = "ProjectCloned",
  ConditionTypeImageBuilt = "ImageBuilt",
  ConditionTypeContainerCreated = "ContainerCreated",
  ConditionTypeContainerStarted = "ContainerStarted",
  ConditionTypeReady = "Ready",
  ConditionTypeFailed = "Failed",
}

export interface GitInChaitinNetGoDevWebResp {
  code?: number;
  data?: any;
  message?: string;
}

export interface GithubComGoYokoWebResp {
  code?: number;
  data?: any;
  message?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDbCursor {
  cursor?: string;
  has_next_page?: boolean;
}

export enum GithubComChaitinMonkeyCodeBackendDbMcptoolScope {
  ScopeUser = "user",
  ScopePlatform = "platform",
  ScopeTeam = "team",
}

export enum GithubComChaitinMonkeyCodeBackendDbMcpupstreamScope {
  ScopeUser = "user",
  ScopePlatform = "platform",
  ScopeTeam = "team",
}

export interface GithubComChaitinMonkeyCodeBackendDomainAddTeamSkillReq {
  content: string;
  description: string;
  group_ids?: string[];
  is_force_delivery?: boolean;
  name: string;
  skill_md_path?: string;
  source_label?: string;
  /**
   */
  source_type?: string;
  tags?: string[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainBindQRCodeResp {
  expire_seconds?: number;
  qrcode_url?: string;
  ticket?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainCreateTeamMCPUpstreamReq {
  description?: string;
  enabled?: boolean;
  group_ids?: string[];
  headers?: GithubComChaitinMonkeyCodeBackendDomainMCPHeader[];
  name: string;
  slug: string;
  url: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainCreateUserMCPUpstreamReq {
  description?: string;
  enabled?: boolean;
  headers?: GithubComChaitinMonkeyCodeBackendDomainMCPHeader[];
  name?: string;
  slug?: string;
  url?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainIDReqGithubComGoogleUuidUUID {
  id: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainImportTeamExtensionPackageResp {
  created_images?: number;
  created_rules?: number;
  created_skills?: number;
  package_id?: string;
  updated_images?: number;
  updated_rules?: number;
  updated_skills?: number;
  version?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainListTeamMCPUpstreamsResp {
  items?: GithubComChaitinMonkeyCodeBackendDomainTeamMCPUpstream[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainListTeamSkillsResp {
  skills?: GithubComChaitinMonkeyCodeBackendDomainTeamSkill[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainListUserMCPUpstreamsResp {
  items?: GithubComChaitinMonkeyCodeBackendDomainMCPUpstream[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainMCPHeader {
  name?: string;
  value?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainMCPTool {
  created_at?: number;
  description?: string;
  enabled?: boolean;
  id?: string;
  input_schema?: Record<string, any>;
  name?: string;
  namespaced_name?: string;
  price?: number;
  scope?: GithubComChaitinMonkeyCodeBackendDbMcptoolScope;
}

export interface GithubComChaitinMonkeyCodeBackendDomainMCPUpstream {
  created_at?: number;
  description?: string;
  enabled?: boolean;
  headers?: GithubComChaitinMonkeyCodeBackendDomainMCPHeader[];
  health_checked_at?: number;
  health_status?: string;
  id?: string;
  last_synced_at?: number;
  name?: string;
  scope?: GithubComChaitinMonkeyCodeBackendDbMcpupstreamScope;
  slug?: string;
  sync_status?: string;
  tools?: GithubComChaitinMonkeyCodeBackendDomainMCPTool[];
  type?: string;
  url?: string;
  user?: DomainUser;
}

export interface GithubComChaitinMonkeyCodeBackendDomainOAuthLoginResp {
  auth_url?: string;
}

export enum GithubComChaitinMonkeyCodeBackendDomainProductEdition {
  ProductEditionSaaS = "saas",
  ProductEditionPrivate = "private",
}

export enum GithubComChaitinMonkeyCodeBackendDomainProductRegion {
  ProductRegionCN = "cn",
  ProductRegionGlobal = "global",
}

export interface GithubComChaitinMonkeyCodeBackendDomainSaveTeamOIDCConfigReq {
  allow_password_login?: boolean;
  auto_create_member?: boolean;
  client_id: string;
  client_secret?: string;
  display_name: string;
  email_domain?: string;
  enabled?: boolean;
  issuer: string;
  scopes?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainServerConfig {
  /**
   * @example "v1.2.3"
   */
  current_version?: string;
  /**
   * @example "saas"
   */
  edition?: "saas" | "private";
  /**
   * @example "v1.2.4"
   */
  latest_version?: string;
  /**
   * @example "cn"
   */
  region?: "cn" | "global";
}

export interface GithubComChaitinMonkeyCodeBackendDomainSkillGroupRef {
  id?: string;
  name?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainSpeechStreamError {
  /**
   * @example 45000001
   */
  code?: number;
  /**
   * @example "202407261553070FACFE6D19421815D605"
   */
  logid?: string;
  /**
   */
  message?: string;
  /**
   * @example "67ee89ba-7050-4c04-a3d7-ac61a63499b3"
   */
  request_id?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainSpeechStreamEvent {
  error?: GithubComChaitinMonkeyCodeBackendDomainSpeechStreamError;
  /**
   * @example 1
   */
  index?: number;
  /**
   * @example "202407261553070FACFE6D19421815D605"
   */
  logid?: string;
  /**
   */
  text?: string;
  /**
   * @example 1733299200000
   */
  timestamp?: number;
  /**
   * @example "partial"
   */
  type?: "ready" | "partial" | "final" | "done" | "error";
}

export interface GithubComChaitinMonkeyCodeBackendDomainSpeechStreamStartReq {
  /**
   * @example false
   */
  disfluency?: boolean;
  /**
   * @example "pcm"
   */
  format?: "pcm" | "wav" | "ogg" | "mp3";
  /**
   * @example "start"
   */
  type: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTaskChunkEntry {
  data?: number[];
  event?: string;
  kind?: string;
  labels?: Record<string, string>;
  seq?: number;
  timestamp?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTaskRoundsResp {
  chunks?: GithubComChaitinMonkeyCodeBackendDomainTaskChunkEntry[];
  has_more?: boolean;
  next_cursor?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTaskUserInputItem {
  content?: string;
  id?: string;
  seq?: number;
  timestamp?: number;
  truncated?: boolean;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTaskUserInputsResp {
  has_more?: boolean;
  items?: GithubComChaitinMonkeyCodeBackendDomainTaskUserInputItem[];
  next_cursor?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamConversationItem {
  attachment_count?: number;
  content?: string;
  created_at?: number;
  creator?: DomainUser;
  id?: string;
  project_id?: string;
  project_name?: string;
  task_id?: string;
  task_title?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamConversationListResp {
  conversations?: GithubComChaitinMonkeyCodeBackendDomainTeamConversationItem[];
  page?: GithubComChaitinMonkeyCodeBackendDbCursor;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamConversationStats {
  count_7d?: number;
  count_today?: number;
  daily_created?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint[];
  total?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardConsumptionInsight {
  id?: string;
  llm_requests?: number;
  name?: string;
  percent?: number;
  total_tokens?: number;
  type?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardInsights {
  active_members?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardMemberInsight[];
  high_consumption?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardConsumptionInsight[];
  long_running_tasks?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTaskInsight[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardMemberInsight {
  email?: string;
  group_name?: string;
  last_active_at?: number;
  name?: string;
  task_count?: number;
  user_id?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardMetrics {
  active_members?: number;
  active_rate?: number;
  average_duration?: number;
  cache_hit_rate?: number;
  cached_tokens?: number;
  finished_task_count?: number;
  input_tokens?: number;
  llm_requests?: number;
  output_tokens?: number;
  running_task_count?: number;
  task_count?: number;
  total_members?: number;
  total_tokens?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardResp {
  conversation_stats?: GithubComChaitinMonkeyCodeBackendDomainTeamConversationStats;
  end_at?: number;
  insights?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardInsights;
  metrics?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardMetrics;
  project_stats?: GithubComChaitinMonkeyCodeBackendDomainTeamProjectStats;
  range?: string;
  start_at?: number;
  task_stats?: GithubComChaitinMonkeyCodeBackendDomainTeamTaskStats;
  trends?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrends;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTaskInsight {
  created_at?: number;
  creator?: string;
  duration?: number;
  host_name?: string;
  status?: string;
  task_id?: string;
  title?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint {
  date?: string;
  value?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrends {
  active_members?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint[];
  task_counts?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint[];
  token_usage?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamMCPUpstream {
  created_at?: number;
  description?: string;
  enabled?: boolean;
  groups?: GithubComChaitinMonkeyCodeBackendDomainSkillGroupRef[];
  headers?: GithubComChaitinMonkeyCodeBackendDomainMCPHeader[];
  health_checked_at?: number;
  health_status?: string;
  id?: string;
  last_synced_at?: number;
  name?: string;
  scope?: GithubComChaitinMonkeyCodeBackendDbMcpupstreamScope;
  slug?: string;
  sync_status?: string;
  team_id?: string;
  tools?: GithubComChaitinMonkeyCodeBackendDomainMCPTool[];
  type?: string;
  url?: string;
  user?: DomainUser;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamOIDCConfig {
  allow_password_login?: boolean;
  auto_create_member?: boolean;
  client_id?: string;
  display_name?: string;
  email_domain?: string;
  enabled?: boolean;
  has_client_secret?: boolean;
  id?: string;
  issuer?: string;
  login_url?: string;
  redirect_uri?: string;
  scopes?: string;
  team_id?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamOIDCConfigResp {
  config?: GithubComChaitinMonkeyCodeBackendDomainTeamOIDCConfig;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamOIDCPublicConfigResp {
  display_name?: string;
  enabled?: boolean;
  login_url?: string;
  team_id?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamOIDCTestResp {
  issuer?: string;
  message?: string;
  success?: boolean;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamProjectItem {
  branch?: string;
  created_at?: number;
  creator?: DomainUser;
  id?: string;
  issue_count?: number;
  name?: string;
  repo_url?: string;
  task_count?: number;
  updated_at?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamProjectListResp {
  page?: GithubComChaitinMonkeyCodeBackendDbCursor;
  projects?: GithubComChaitinMonkeyCodeBackendDomainTeamProjectItem[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamProjectStats {
  active_7d?: number;
  active_today?: number;
  daily_created?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint[];
  total?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamSkill {
  active_version?: string;
  categories?: string[];
  content?: string;
  created_at?: number;
  description?: string;
  enabled?: boolean;
  groups?: GithubComChaitinMonkeyCodeBackendDomainSkillGroupRef[];
  id?: string;
  is_force_delivery?: boolean;
  name?: string;
  s3_key?: string;
  skill_md_path?: string;
  source_label?: string;
  source_type?: string;
  tags?: string[];
  updated_at?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamTaskItem {
  content?: string;
  created_at?: number;
  creator?: DomainUser;
  id?: string;
  kind?: string;
  last_active_at?: number;
  project_id?: string;
  project_name?: string;
  status?: string;
  title?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamTaskListResp {
  page?: GithubComChaitinMonkeyCodeBackendDbCursor;
  tasks?: GithubComChaitinMonkeyCodeBackendDomainTeamTaskItem[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamTaskStats {
  active_7d?: number;
  active_today?: number;
  daily_created?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardTrendPoint[];
  total?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainTeamTaskVMIdlePolicy {
  effective_recycle_seconds?: number;
  effective_sleep_seconds?: number;
  recycle_enabled?: boolean;
  recycle_inherited?: boolean;
  recycle_seconds?: number;
  sleep_enabled?: boolean;
  sleep_inherited?: boolean;
  sleep_seconds?: number;
  task_concurrency_limit?: number;
  team_id?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainUpdateTaskReq {
  title?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainUpdateTeamMCPUpstreamReq {
  description?: string;
  enabled?: boolean;
  group_ids?: string[];
  headers?: GithubComChaitinMonkeyCodeBackendDomainMCPHeader[];
  name?: string;
  slug?: string;
  url?: string;
}

export interface GithubComChaitinMonkeyCodeBackendDomainUpdateTeamSkillReq {
  content?: string;
  description?: string;
  group_ids?: string[];
  is_force_delivery?: boolean;
  name?: string;
  skill_md_path?: string;
  source_label?: string;
  source_type?: string;
  tags?: string[];
}

export interface GithubComChaitinMonkeyCodeBackendDomainUpdateTeamTaskVMIdlePolicyReq {
  recycle_enabled?: boolean;
  recycle_seconds?: number;
  sleep_enabled?: boolean;
  sleep_seconds?: number;
  task_concurrency_limit?: number;
}

export interface GithubComChaitinMonkeyCodeBackendDomainUpdateUserMCPToolSettingReq {
  enabled?: boolean;
}

export interface GithubComChaitinMonkeyCodeBackendDomainUpdateUserMCPUpstreamReq {
  description?: string;
  enabled?: boolean;
  headers?: GithubComChaitinMonkeyCodeBackendDomainMCPHeader[];
  name?: string;
  slug?: string;
  url?: string;
}

export interface GithubComChaitinMonkeyCodeBackendPkgTaskflowFile {
  accessed_at?: number;
  created_at?: number;
  kind?: GithubComChaitinMonkeyCodeBackendPkgTaskflowFileKind;
  name?: string;
  size?: number;
  symlink_kind?: GithubComChaitinMonkeyCodeBackendPkgTaskflowFileKind;
  symlink_target?: string;
  unix_mode?: number;
  updated_at?: number;
  user?: string;
}

export enum GithubComChaitinMonkeyCodeBackendPkgTaskflowFileKind {
  FileKindUnknown = "unknown",
  FileKindFile = "file",
  FileKindDir = "dir",
  FileKindSymlink = "symlink",
}

export enum GithubComChaitinMonkeyCodeBackendPkgTaskflowVirtualMachineStatus {
  VirtualMachineStatusUnknown = "unknown",
  VirtualMachineStatusPending = "pending",
  VirtualMachineStatusOnline = "online",
  VirtualMachineStatusOffline = "offline",
  VirtualMachineStatusHibernated = "hibernated",
}

export interface GocapChallengeData {
  challenge?: GocapChallengeItem;
  expires?: number;
  token?: string;
}

export interface GocapChallengeItem {
  c?: number;
  d?: number;
  s?: number;
}

export interface GocapVerificationResult {
  expires?: number;
  message?: string;
  success?: boolean;
  token?: string;
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<FullRequestParams, "body" | "method" | "query" | "path">;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (securityData: SecurityDataType | null) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown> extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) => fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter((key) => "undefined" !== typeof query[key]);
    return keys
      .map((key) => (Array.isArray(query[key]) ? this.addArrayQueryParam(query, key) : this.addQueryParam(query, key)))
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string") ? JSON.stringify(input) : input,
    [ContentType.Text]: (input: any) => (input !== null && typeof input !== "string" ? JSON.stringify(input) : input),
    [ContentType.FormData]: (input: any) =>
      Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
            ? JSON.stringify(property)
            : `${property}`,
        );
        return formData;
      }, new FormData()),
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(params1: RequestParams, params2?: RequestParams): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (cancelToken: CancelToken): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(`${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`, {
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type && type !== ContentType.FormData ? { "Content-Type": type } : {}),
      },
      signal: cancelToken ? this.createAbortSignal(cancelToken) : requestParams.signal,
      body: typeof body === "undefined" || body === null ? null : payloadFormatter(body),
    }).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const data = !responseFormat
        ? r
        : await response[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
    });
  };
}

/**
 * @title MonkeyCode AI
 * @version 1.0
 * @contact
 *
 * MonkeyCode AI
 */
export class Api<SecurityDataType extends unknown> extends HttpClient<SecurityDataType> {
  api = {
    /**
     *
     * @name V1AuthImpersonateList
     * @request GET:/api/v1/auth/impersonate
     */
    v1AuthImpersonateList: (
      query: {
        token: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/auth/impersonate`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1CnbAuthorizeUrlList
     * @request GET:/api/v1/cnb/authorize_url
     * @secure
     */
    v1CnbAuthorizeUrlList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainOAuthURLResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/cnb/authorize_url`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1GiteaAuthorizeUrlList
     * @request GET:/api/v1/gitea/authorize_url
     * @secure
     */
    v1GiteaAuthorizeUrlList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainOAuthURLResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/gitea/authorize_url`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1GiteaSitesList
     * @request GET:/api/v1/gitea/sites
     * @secure
     */
    v1GiteaSitesList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainSitesResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/gitea/sites`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1GiteeAuthorizeUrlList
     * @request GET:/api/v1/gitee/authorize_url
     * @secure
     */
    v1GiteeAuthorizeUrlList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainOAuthURLResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/gitee/authorize_url`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1GitlabAuthorizeUrlList
     * @request GET:/api/v1/gitlab/authorize_url
     * @secure
     */
    v1GitlabAuthorizeUrlList: (
      query: {
        base: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainOAuthURLResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/gitlab/authorize_url`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1GitlabSitesList
     * @request GET:/api/v1/gitlab/sites
     * @secure
     */
    v1GitlabSitesList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainSitesResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/gitlab/sites`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @tags [License] License
     * @name V1LicenseImportCreate
     * @request POST:/api/v1/license/import
     * @secure
     */
    v1LicenseImportCreate: (
      data: {
        /**
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainImportLicenseResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/license/import`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     *
     * @tags [License] License
     * @name V1LicenseMachineCodeList
     * @request GET:/api/v1/license/machine-code
     * @secure
     */
    v1LicenseMachineCodeList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainLicenseMachineCodeResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/license/machine-code`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @tags [License] License
     * @name V1LicenseStatusList
     * @request GET:/api/v1/license/status
     * @secure
     */
    v1LicenseStatusList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainLicenseStatusResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/license/status`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name OauthBindUsers
     * @request GET:/api/v1/oauth/bind
     * @secure
     */
    oauthBindUsers: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainOAuthURLResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/oauth/bind`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name OauthGetBoundUsers
     * @request GET:/api/v1/oauth/bind-users
     * @secure
     */
    oauthGetBoundUsers: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainUser;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/oauth/bind-users`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1OauthCnbCallbackList
     * @request GET:/api/v1/oauth/cnb/callback
     */
    v1OauthCnbCallbackList: (
      query: {
        code: string;
        state: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/oauth/cnb/callback`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1OauthGiteaCallbackList
     * @request GET:/api/v1/oauth/gitea/callback
     */
    v1OauthGiteaCallbackList: (
      query: {
        code: string;
        state: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/oauth/gitea/callback`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1OauthGiteeCallbackList
     * @request GET:/api/v1/oauth/gitee/callback
     */
    v1OauthGiteeCallbackList: (
      query: {
        code: string;
        state: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/oauth/gitee/callback`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1OauthGitlabCallbackList
     * @request GET:/api/v1/oauth/gitlab/callback
     */
    v1OauthGitlabCallbackList: (
      query: {
        code: string;
        state: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/oauth/gitlab/callback`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name OauthUnbind
     * @request DELETE:/api/v1/oauth/unbind
     * @secure
     */
    oauthUnbind: (
      query: {
        platform: "github" | "gitlab" | "gitee" | "gitea";
      },
      params: RequestParams = {},
    ) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/oauth/unbind`,
        method: "DELETE",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1PlaygroundPostsList
     * @request GET:/api/v1/playground-posts
     */
    v1PlaygroundPostsList: (
      query?: {
        content?: string;
        cursor?: string;
        kind?: "task" | "project" | "normal";
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainListPlaygroundPostResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/playground-posts`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1PlaygroundPostsDetail
     * @request GET:/api/v1/playground-posts/{id}
     */
    v1PlaygroundPostsDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainPlaygroundPost;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/playground-posts/${id}`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1PluginsList
     * @request GET:/api/v1/plugins
     * @secure
     */
    v1PluginsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainPluginListItem[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/plugins`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description CreateCaptcha
     *
     * @name V1PublicCaptchaChallengeCreate
     * @summary CreateCaptcha
     * @request POST:/api/v1/public/captcha/challenge
     */
    v1PublicCaptchaChallengeCreate: (params: RequestParams = {}) =>
      this.request<GocapChallengeData, any>({
        path: `/api/v1/public/captcha/challenge`,
        method: "POST",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * @description RedeemCaptcha
     *
     * @name V1PublicCaptchaRedeemCreate
     * @summary RedeemCaptcha
     * @request POST:/api/v1/public/captcha/redeem
     */
    v1PublicCaptchaRedeemCreate: (body: DomainRedeemCaptchaReq, params: RequestParams = {}) =>
      this.request<GocapVerificationResult, any>({
        path: `/api/v1/public/captcha/redeem`,
        method: "POST",
        body: body,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1PublicStatsList
     * @request GET:/api/v1/public/stats
     */
    v1PublicStatsList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainStats;
        },
        any
      >({
        path: `/api/v1/public/stats`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1ServerConfigList
     * @request GET:/api/v1/server/config
     */
    v1ServerConfigList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainServerConfig;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/server/config`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1SkillsList
     * @request GET:/api/v1/skills
     * @secure
     */
    v1SkillsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainSkillListItem[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/skills`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsAdminCreate
     * @request POST:/api/v1/teams/admin
     * @secure
     */
    v1TeamsAdminCreate: (req: DomainAddTeamAdminReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAddTeamAdminResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/admin`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsAuditsList
     * @request GET:/api/v1/teams/audits
     * @secure
     */
    v1TeamsAuditsList: (
      query?: {
        created_at_end?: string;
        created_at_start?: string;
        cursor?: string;
        limit?: number;
        operation?: string;
        request?: string;
        response?: string;
        source_ip?: string;
        user_agent?: string;
        user_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<DomainListAuditsResponse, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/audits`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsConversationsList
     * @request GET:/api/v1/teams/conversations
     * @secure
     */
    v1TeamsConversationsList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamConversationListResp;
        },
        any
      >({
        path: `/api/v1/teams/conversations`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsDashboardList
     * @request GET:/api/v1/teams/dashboard
     * @secure
     */
    v1TeamsDashboardList: (
      query?: {
        range?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamDashboardResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/dashboard`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsExtensionPackagesCreate
     * @request POST:/api/v1/teams/extension-packages
     * @secure
     */
    v1TeamsExtensionPackagesCreate: (
      data: {
        /**
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainImportTeamExtensionPackageResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/extension-packages`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsGroupsList
     * @request GET:/api/v1/teams/groups
     * @secure
     */
    v1TeamsGroupsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListTeamGroupsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/groups`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsGroupsCreate
     * @request POST:/api/v1/teams/groups
     * @secure
     */
    v1TeamsGroupsCreate: (req: DomainAddTeamGroupReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamGroup;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/groups`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsGroupsUpdate
     * @request PUT:/api/v1/teams/groups/{group_id}
     * @secure
     */
    v1TeamsGroupsUpdate: (groupId: string, req: DomainUpdateTeamGroupReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamGroup;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/groups/${groupId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsGroupsDelete
     * @request DELETE:/api/v1/teams/groups/{group_id}
     * @secure
     */
    v1TeamsGroupsDelete: (groupId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/groups/${groupId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsGroupsUsersDetail
     * @request GET:/api/v1/teams/groups/{group_id}/users
     * @secure
     */
    v1TeamsGroupsUsersDetail: (groupId: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListTeamGroupUsersResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/groups/${groupId}/users`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsGroupsUsersUpdate
     * @request PUT:/api/v1/teams/groups/{group_id}/users
     * @secure
     */
    v1TeamsGroupsUsersUpdate: (groupId: string, req: DomainAddTeamGroupUsersReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAddTeamGroupUsersResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/groups/${groupId}/users`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsHostsList
     * @request GET:/api/v1/teams/hosts
     * @secure
     */
    v1TeamsHostsList: (
      query?: {
        next_token?: string;
        page?: number;
        size?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListTeamHostsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/hosts`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsHostsInstallCommandList
     * @request GET:/api/v1/teams/hosts/install-command
     * @secure
     */
    v1TeamsHostsInstallCommandList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainInstallCommand;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/hosts/install-command`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsHostsUpdate
     * @request PUT:/api/v1/teams/hosts/{host_id}
     * @secure
     */
    v1TeamsHostsUpdate: (hostId: string, param: DomainUpdateTeamHostReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/hosts/${hostId}`,
        method: "PUT",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsHostsDelete
     * @request DELETE:/api/v1/teams/hosts/{host_id}
     * @secure
     */
    v1TeamsHostsDelete: (hostId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/hosts/${hostId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsImagesList
     * @request GET:/api/v1/teams/images
     * @secure
     */
    v1TeamsImagesList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListTeamImagesResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/images`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsImagesCreate
     * @request POST:/api/v1/teams/images
     * @secure
     */
    v1TeamsImagesCreate: (req: DomainAddTeamImageReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamImage;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/images`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsImagesUpdate
     * @request PUT:/api/v1/teams/images/{image_id}
     * @secure
     */
    v1TeamsImagesUpdate: (imageId: string, req: DomainUpdateTeamImageReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamImage;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/images/${imageId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsImagesDelete
     * @request DELETE:/api/v1/teams/images/{image_id}
     * @secure
     */
    v1TeamsImagesDelete: (imageId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/images/${imageId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsMcpUpstreamsList
     * @request GET:/api/v1/teams/mcp/upstreams
     * @secure
     */
    v1TeamsMcpUpstreamsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainListTeamMCPUpstreamsResp;
        },
        any
      >({
        path: `/api/v1/teams/mcp/upstreams`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsMcpUpstreamsCreate
     * @request POST:/api/v1/teams/mcp/upstreams
     * @secure
     */
    v1TeamsMcpUpstreamsCreate: (
      req: GithubComChaitinMonkeyCodeBackendDomainCreateTeamMCPUpstreamReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamMCPUpstream;
        },
        any
      >({
        path: `/api/v1/teams/mcp/upstreams`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsMcpUpstreamsUpdate
     * @request PUT:/api/v1/teams/mcp/upstreams/{upstream_id}
     * @secure
     */
    v1TeamsMcpUpstreamsUpdate: (
      upstreamId: string,
      req: GithubComChaitinMonkeyCodeBackendDomainUpdateTeamMCPUpstreamReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamMCPUpstream;
        },
        any
      >({
        path: `/api/v1/teams/mcp/upstreams/${upstreamId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsMcpUpstreamsDelete
     * @request DELETE:/api/v1/teams/mcp/upstreams/{upstream_id}
     * @secure
     */
    v1TeamsMcpUpstreamsDelete: (upstreamId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/teams/mcp/upstreams/${upstreamId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsMcpUpstreamsSyncCreate
     * @request POST:/api/v1/teams/mcp/upstreams/{upstream_id}/sync
     * @secure
     */
    v1TeamsMcpUpstreamsSyncCreate: (upstreamId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/teams/mcp/upstreams/${upstreamId}/sync`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsModelsList
     * @request GET:/api/v1/teams/models
     * @secure
     */
    v1TeamsModelsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListTeamModelsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/models`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsModelsCreate
     * @request POST:/api/v1/teams/models
     * @secure
     */
    v1TeamsModelsCreate: (req: DomainAddTeamModelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamModel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/models`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsModelsHealthCheckCreate
     * @request POST:/api/v1/teams/models/health-check
     * @secure
     */
    v1TeamsModelsHealthCheckCreate: (req: DomainCheckByConfigReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainCheckModelResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/models/health-check`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsModelsHealthCheckDetail
     * @request GET:/api/v1/teams/models/{id}/health-check
     * @secure
     */
    v1TeamsModelsHealthCheckDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainCheckModelResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/models/${id}/health-check`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsModelsUpdate
     * @request PUT:/api/v1/teams/models/{model_id}
     * @secure
     */
    v1TeamsModelsUpdate: (modelId: string, req: DomainUpdateTeamModelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamModel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/models/${modelId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsModelsDelete
     * @request DELETE:/api/v1/teams/models/{model_id}
     * @secure
     */
    v1TeamsModelsDelete: (modelId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/models/${modelId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsNotifyChannelsList
     * @request GET:/api/v1/teams/notify/channels
     * @secure
     */
    v1TeamsNotifyChannelsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainNotifyChannel[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/notify/channels`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsNotifyChannelsCreate
     * @request POST:/api/v1/teams/notify/channels
     * @secure
     */
    v1TeamsNotifyChannelsCreate: (param: DomainCreateNotifyChannelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainNotifyChannel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/notify/channels`,
        method: "POST",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsNotifyChannelsUpdate
     * @request PUT:/api/v1/teams/notify/channels/{id}
     * @secure
     */
    v1TeamsNotifyChannelsUpdate: (id: string, param: DomainUpdateNotifyChannelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainNotifyChannel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/notify/channels/${id}`,
        method: "PUT",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsNotifyChannelsDelete
     * @request DELETE:/api/v1/teams/notify/channels/{id}
     * @secure
     */
    v1TeamsNotifyChannelsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/notify/channels/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsNotifyChannelsTestCreate
     * @request POST:/api/v1/teams/notify/channels/{id}/test
     * @secure
     */
    v1TeamsNotifyChannelsTestCreate: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/notify/channels/${id}/test`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsNotifyEventTypesList
     * @request GET:/api/v1/teams/notify/event-types
     * @secure
     */
    v1TeamsNotifyEventTypesList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: ConstsNotifyEventTypeInfo[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/notify/event-types`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOauthSitesList
     * @request GET:/api/v1/teams/oauth-sites
     * @secure
     */
    v1TeamsOauthSitesList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainListTeamOAuthSitesResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/teams/oauth-sites`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOauthSitesCreate
     * @request POST:/api/v1/teams/oauth-sites
     * @secure
     */
    v1TeamsOauthSitesCreate: (req: DomainAddTeamOAuthSiteReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainTeamOAuthSite;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/teams/oauth-sites`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOauthSitesUpdate
     * @request PUT:/api/v1/teams/oauth-sites/{site_id}
     * @secure
     */
    v1TeamsOauthSitesUpdate: (siteId: string, req: DomainUpdateTeamOAuthSiteReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainTeamOAuthSite;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/teams/oauth-sites/${siteId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOauthSitesDelete
     * @request DELETE:/api/v1/teams/oauth-sites/{site_id}
     * @secure
     */
    v1TeamsOauthSitesDelete: (siteId: string, params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/teams/oauth-sites/${siteId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOidcList
     * @request GET:/api/v1/teams/oidc
     * @secure
     */
    v1TeamsOidcList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamOIDCConfigResp;
        },
        any
      >({
        path: `/api/v1/teams/oidc`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOidcUpdate
     * @request PUT:/api/v1/teams/oidc
     * @secure
     */
    v1TeamsOidcUpdate: (
      req: GithubComChaitinMonkeyCodeBackendDomainSaveTeamOIDCConfigReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamOIDCConfigResp;
        },
        any
      >({
        path: `/api/v1/teams/oidc`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsOidcTestCreate
     * @request POST:/api/v1/teams/oidc/test
     * @secure
     */
    v1TeamsOidcTestCreate: (
      req: GithubComChaitinMonkeyCodeBackendDomainSaveTeamOIDCConfigReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamOIDCTestResp;
        },
        any
      >({
        path: `/api/v1/teams/oidc/test`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsProjectsList
     * @request GET:/api/v1/teams/projects
     * @secure
     */
    v1TeamsProjectsList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamProjectListResp;
        },
        any
      >({
        path: `/api/v1/teams/projects`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsSkillsList
     * @request GET:/api/v1/teams/skills
     * @secure
     */
    v1TeamsSkillsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainListTeamSkillsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/skills`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsSkillsCreate
     * @request POST:/api/v1/teams/skills
     * @secure
     */
    v1TeamsSkillsCreate: (req: GithubComChaitinMonkeyCodeBackendDomainAddTeamSkillReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamSkill;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/skills`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @name V1TeamsSkillsPackageCreate
     * @request POST:/api/v1/teams/skills/package
     * @secure
     */
    v1TeamsSkillsPackageCreate: (
      data: {
        name: string;
        description: string;
        tags?: string;
        content?: string;
        group_ids?: string;
        skill_md_path?: string;
        /**
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamSkill;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/skills/package`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsSkillsUpdate
     * @request PUT:/api/v1/teams/skills/{skill_id}
     * @secure
     */
    v1TeamsSkillsUpdate: (
      skillId: string,
      req: GithubComChaitinMonkeyCodeBackendDomainUpdateTeamSkillReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamSkill;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/skills/${skillId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsSkillsDelete
     * @request DELETE:/api/v1/teams/skills/{skill_id}
     * @secure
     */
    v1TeamsSkillsDelete: (skillId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/skills/${skillId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsTaskVmIdlePolicyList
     * @request GET:/api/v1/teams/task-vm-idle-policy
     * @secure
     */
    v1TeamsTaskVmIdlePolicyList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamTaskVMIdlePolicy;
        },
        any
      >({
        path: `/api/v1/teams/task-vm-idle-policy`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsTaskVmIdlePolicyUpdate
     * @request PUT:/api/v1/teams/task-vm-idle-policy
     * @secure
     */
    v1TeamsTaskVmIdlePolicyUpdate: (
      req: GithubComChaitinMonkeyCodeBackendDomainUpdateTeamTaskVMIdlePolicyReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamTaskVMIdlePolicy;
        },
        any
      >({
        path: `/api/v1/teams/task-vm-idle-policy`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsTasksList
     * @request GET:/api/v1/teams/tasks
     * @secure
     */
    v1TeamsTasksList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamTaskListResp;
        },
        any
      >({
        path: `/api/v1/teams/tasks`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersList
     * @request GET:/api/v1/teams/users
     * @secure
     */
    v1TeamsUsersList: (
      query?: {
        role?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainMemberListResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersCreate
     * @request POST:/api/v1/teams/users
     * @secure
     */
    v1TeamsUsersCreate: (req: DomainAddTeamUserReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAddTeamUserResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersLoginCreate
     * @request POST:/api/v1/teams/users/login
     */
    v1TeamsUsersLoginCreate: (req: DomainTeamLoginReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamUser;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users/login`,
        method: "POST",
        body: req,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersLogoutCreate
     * @request POST:/api/v1/teams/users/logout
     * @secure
     */
    v1TeamsUsersLogoutCreate: (params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/users/logout`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersPasswordsChangeUpdate
     * @request PUT:/api/v1/teams/users/passwords/change
     * @secure
     */
    v1TeamsUsersPasswordsChangeUpdate: (req: DomainChangePasswordReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/teams/users/passwords/change`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersStatusList
     * @request GET:/api/v1/teams/users/status
     * @secure
     */
    v1TeamsUsersStatusList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamUser;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users/status`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersWithPasswordCreate
     * @request POST:/api/v1/teams/users/with-password
     * @secure
     */
    v1TeamsUsersWithPasswordCreate: (req: DomainAddTeamUserReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAddTeamUserWithPasswordResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users/with-password`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersUpdate
     * @request PUT:/api/v1/teams/users/{user_id}
     * @secure
     */
    v1TeamsUsersUpdate: (userId: string, req: DomainUpdateTeamUserReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainUpdateTeamUserResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users/${userId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersDelete
     * @request DELETE:/api/v1/teams/users/{user_id}
     * @secure
     */
    v1TeamsUsersDelete: (userId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/teams/users/${userId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1TeamsUsersPasswordsResetUpdate
     * @request PUT:/api/v1/teams/users/{user_id}/passwords/reset
     * @secure
     */
    v1TeamsUsersPasswordsResetUpdate: (userId: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamUserPassword;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/teams/users/${userId}/passwords/reset`,
        method: "PUT",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UploaderCreate
     * @request POST:/api/v1/uploader
     * @secure
     */
    v1UploaderCreate: (
      data: {
        usage: string;
        /**
         * @format binary
         */
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: string;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/uploader`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UploaderPresignCreate
     * @request POST:/api/v1/uploader/presign
     * @secure
     */
    v1UploaderPresignCreate: (request: DomainPresignReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainPresignResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/uploader/presign`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersUpdate
     * @request PUT:/api/v1/users
     * @secure
     */
    v1UsersUpdate: (
      data: {
        name?: string;
        avatar_url?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainUpdateUserResp;
        },
        any
      >({
        path: `/api/v1/users`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAccountDelete
     * @request DELETE:/api/v1/users/account
     * @secure
     */
    v1UsersAccountDelete: (params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, any>({
        path: `/api/v1/users/account`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAppleLoginCreate
     * @request POST:/api/v1/users/apple-login
     */
    v1UsersAppleLoginCreate: (req: DomainAppleLoginReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainUser;
        },
        any
      >({
        path: `/api/v1/users/apple-login`,
        method: "POST",
        body: req,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersBaizhiCallbackList
     * @request GET:/api/v1/users/baizhi/callback
     */
    v1UsersBaizhiCallbackList: (
      query: {
        code: string;
        state?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/users/baizhi/callback`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersEmailBindRequestUpdate
     * @request PUT:/api/v1/users/email/bind-request
     * @secure
     */
    v1UsersEmailBindRequestUpdate: (req: DomainSendBindEmailVerificationReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/email/bind-request`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFilesDelete
     * @request DELETE:/api/v1/users/files
     * @secure
     */
    v1UsersFilesDelete: (
      query: {
        id: string;
        path: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/files`,
        method: "DELETE",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFilesCopyCreate
     * @request POST:/api/v1/users/files/copy
     * @secure
     */
    v1UsersFilesCopyCreate: (param: DomainFileChangeReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/files/copy`,
        method: "POST",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFilesDownloadList
     * @request GET:/api/v1/users/files/download
     * @secure
     */
    v1UsersFilesDownloadList: (
      query: {
        id: string;
        path: string;
        filename?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/files/download`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFilesMoveUpdate
     * @request PUT:/api/v1/users/files/move
     * @secure
     */
    v1UsersFilesMoveUpdate: (param: DomainFileChangeReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/files/move`,
        method: "PUT",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFilesSaveUpdate
     * @request PUT:/api/v1/users/files/save
     * @secure
     */
    v1UsersFilesSaveUpdate: (param: DomainFileSaveReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/files/save`,
        method: "PUT",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFilesUploadCreate
     * @request POST:/api/v1/users/files/upload
     * @secure
     */
    v1UsersFilesUploadCreate: (
      query: {
        id: string;
        path: string;
      },
      data: {
        file: File;
      },
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/files/upload`,
        method: "POST",
        query: query,
        body: data,
        secure: true,
        type: ContentType.FormData,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFoldersList
     * @request GET:/api/v1/users/folders
     * @secure
     */
    v1UsersFoldersList: (
      query: {
        id: string;
        path: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendPkgTaskflowFile[];
        },
        any
      >({
        path: `/api/v1/users/folders`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersFoldersCreate
     * @request POST:/api/v1/users/folders
     * @secure
     */
    v1UsersFoldersCreate: (param: DomainFilePathReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/folders`,
        method: "POST",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitBotsList
     * @request GET:/api/v1/users/git-bots
     * @secure
     */
    v1UsersGitBotsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListGitBotResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-bots`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitBotsUpdate
     * @request PUT:/api/v1/users/git-bots
     * @secure
     */
    v1UsersGitBotsUpdate: (req: DomainUpdateGitBotReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/git-bots`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitBotsCreate
     * @request POST:/api/v1/users/git-bots
     * @secure
     */
    v1UsersGitBotsCreate: (req: DomainCreateGitBotReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainGitBot;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-bots`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitBotsShareCreate
     * @request POST:/api/v1/users/git-bots/share
     * @secure
     */
    v1UsersGitBotsShareCreate: (req: DomainShareGitBotReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/git-bots/share`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitBotsTasksList
     * @request GET:/api/v1/users/git-bots/tasks
     * @secure
     */
    v1UsersGitBotsTasksList: (
      query?: {
        id?: string;
        next_token?: string;
        page?: number;
        size?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListGitBotTaskResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-bots/tasks`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitBotsDelete
     * @request DELETE:/api/v1/users/git-bots/{id}
     * @secure
     */
    v1UsersGitBotsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/git-bots/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitIdentitiesList
     * @request GET:/api/v1/users/git-identities
     * @secure
     */
    v1UsersGitIdentitiesList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainGitIdentity[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-identities`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitIdentitiesCreate
     * @request POST:/api/v1/users/git-identities
     * @secure
     */
    v1UsersGitIdentitiesCreate: (req: DomainAddGitIdentityReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainGitIdentity;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-identities`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitIdentitiesBranchesDetail
     * @request GET:/api/v1/users/git-identities/{identity_id}/{escaped_repo_full_name}/branches
     * @secure
     */
    v1UsersGitIdentitiesBranchesDetail: (
      identityId: string,
      escapedRepoFullName: string,
      query?: {
        page?: number;
        per_page?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainBranch[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-identities/${identityId}/${escapedRepoFullName}/branches`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitIdentitiesDetail
     * @request GET:/api/v1/users/git-identities/{id}
     * @secure
     */
    v1UsersGitIdentitiesDetail: (
      id: string,
      query?: {
        flush?: boolean;
        page?: number;
        size?: number;
        keyword?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainGitIdentity;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/git-identities/${id}`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitIdentitiesUpdate
     * @request PUT:/api/v1/users/git-identities/{id}
     * @secure
     */
    v1UsersGitIdentitiesUpdate: (id: string, req: DomainUpdateGitIdentityReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/git-identities/${id}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersGitIdentitiesDelete
     * @request DELETE:/api/v1/users/git-identities/{id}
     * @secure
     */
    v1UsersGitIdentitiesDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/git-identities/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsList
     * @request GET:/api/v1/users/hosts
     * @secure
     */
    v1UsersHostsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainHostListResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsInstallCommandList
     * @request GET:/api/v1/users/hosts/install-command
     * @secure
     */
    v1UsersHostsInstallCommandList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainInstallCommand;
        },
        any
      >({
        path: `/api/v1/users/hosts/install-command`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsUpdate
     * @request PUT:/api/v1/users/hosts/vms
     * @secure
     */
    v1UsersHostsVmsUpdate: (req: DomainUpdateVMReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainVirtualMachine;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsCreate
     * @request POST:/api/v1/users/hosts/vms
     * @secure
     */
    v1UsersHostsVmsCreate: (request: DomainCreateVMReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainVirtualMachine;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsTerminalsJoinList
     * @request GET:/api/v1/users/hosts/vms/terminals/join
     * @secure
     */
    v1UsersHostsVmsTerminalsJoinList: (
      query?: {
        col?: number;
        password?: string;
        row?: number;
        terminal_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainShareTerminalResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms/terminals/join`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsDetail
     * @request GET:/api/v1/users/hosts/vms/{id}
     * @secure
     */
    v1UsersHostsVmsDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainVirtualMachine;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms/${id}`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsTerminalsDetail
     * @request GET:/api/v1/users/hosts/vms/{id}/terminals
     * @secure
     */
    v1UsersHostsVmsTerminalsDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTerminal[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms/${id}/terminals`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsTerminalsConnectDetail
     * @request GET:/api/v1/users/hosts/vms/{id}/terminals/connect
     * @secure
     */
    v1UsersHostsVmsTerminalsConnectDetail: (
      id: string,
      query?: {
        terminal_id?: string;
        /**
         * @default 80
         */
        col?: number;
        /**
         * @default 24
         */
        row?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string | GithubComGoYokoWebResp>({
        path: `/api/v1/users/hosts/vms/${id}/terminals/connect`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsTerminalsShareCreate
     * @request POST:/api/v1/users/hosts/vms/{id}/terminals/share
     * @secure
     */
    v1UsersHostsVmsTerminalsShareCreate: (id: string, request: DomainShareTerminalReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainShareTerminalResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms/${id}/terminals/share`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsTerminalsDelete
     * @request DELETE:/api/v1/users/hosts/vms/{id}/terminals/{terminal_id}
     * @secure
     */
    v1UsersHostsVmsTerminalsDelete: (id: string, terminalId: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTerminal[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/vms/${id}/terminals/${terminalId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsDelete
     * @request DELETE:/api/v1/users/hosts/{host_id}/vms/{id}
     * @secure
     */
    v1UsersHostsVmsDelete: (hostId: string, id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/hosts/${hostId}/vms/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsPortsDetail
     * @request GET:/api/v1/users/hosts/{host_id}/vms/{id}/ports
     * @secure
     */
    v1UsersHostsVmsPortsDetail: (hostId: string, id: string, request: DomainApplyPortReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainVMPort[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/${hostId}/vms/${id}/ports`,
        method: "GET",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsPortsCreate
     * @request POST:/api/v1/users/hosts/{host_id}/vms/{id}/ports
     * @secure
     */
    v1UsersHostsVmsPortsCreate: (hostId: string, id: string, request: DomainApplyPortReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainVMPort;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/hosts/${hostId}/vms/${id}/ports`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsVmsPortsDelete
     * @request DELETE:/api/v1/users/hosts/{host_id}/vms/{id}/ports/{port}
     * @secure
     */
    v1UsersHostsVmsPortsDelete: (
      hostId: string,
      id: string,
      port: string,
      request: DomainRecyclePortReq,
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/hosts/${hostId}/vms/${id}/ports/${port}`,
        method: "DELETE",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsUpdate
     * @request PUT:/api/v1/users/hosts/{id}
     * @secure
     */
    v1UsersHostsUpdate: (id: string, request: DomainUpdateHostReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/hosts/${id}`,
        method: "PUT",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersHostsDelete
     * @request DELETE:/api/v1/users/hosts/{id}
     * @secure
     */
    v1UsersHostsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/hosts/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersImagesList
     * @request GET:/api/v1/users/images
     * @secure
     */
    v1UsersImagesList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListImageResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/images`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersImagesCreate
     * @request POST:/api/v1/users/images
     * @secure
     */
    v1UsersImagesCreate: (req: DomainCreateImageReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainImage;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/images`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersImagesUpdate
     * @request PUT:/api/v1/users/images/{id}
     * @secure
     */
    v1UsersImagesUpdate: (id: string, request: DomainUpdateImageReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainImage;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/images/${id}`,
        method: "PUT",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersImagesDelete
     * @request DELETE:/api/v1/users/images/{id}
     * @secure
     */
    v1UsersImagesDelete: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainDeleteImageReq;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/images/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersInvitationsList
     * @request GET:/api/v1/users/invitations
     */
    v1UsersInvitationsList: (
      query?: {
        /**
         * @default 1
         */
        page?: number;
        /**
         * @default 20
         */
        size?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainInvitationListResp;
        },
        any
      >({
        path: `/api/v1/users/invitations`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersLoginList
     * @request GET:/api/v1/users/login
     */
    v1UsersLoginList: (
      query?: {
        redirect?: string;
        inviter_id?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, string>({
        path: `/api/v1/users/login`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersLogoutCreate
     * @request POST:/api/v1/users/logout
     */
    v1UsersLogoutCreate: (params: RequestParams = {}) =>
      this.request<Record<string, string>, any>({
        path: `/api/v1/users/logout`,
        method: "POST",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMcpToolsUpdate
     * @request PUT:/api/v1/users/mcp/tools/{id}
     * @secure
     */
    v1UsersMcpToolsUpdate: (
      id: string,
      req: GithubComChaitinMonkeyCodeBackendDomainUpdateUserMCPToolSettingReq,
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/mcp/tools/${id}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMcpUpstreamsList
     * @request GET:/api/v1/users/mcp/upstreams
     * @secure
     */
    v1UsersMcpUpstreamsList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainListUserMCPUpstreamsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/mcp/upstreams`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMcpUpstreamsCreate
     * @request POST:/api/v1/users/mcp/upstreams
     * @secure
     */
    v1UsersMcpUpstreamsCreate: (
      req: GithubComChaitinMonkeyCodeBackendDomainCreateUserMCPUpstreamReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainMCPUpstream;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/mcp/upstreams`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMcpUpstreamsUpdate
     * @request PUT:/api/v1/users/mcp/upstreams/{id}
     * @secure
     */
    v1UsersMcpUpstreamsUpdate: (
      id: string,
      req: GithubComChaitinMonkeyCodeBackendDomainUpdateUserMCPUpstreamReq,
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/mcp/upstreams/${id}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMcpUpstreamsDelete
     * @request DELETE:/api/v1/users/mcp/upstreams/{id}
     * @secure
     */
    v1UsersMcpUpstreamsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/mcp/upstreams/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMcpUpstreamsSyncCreate
     * @request POST:/api/v1/users/mcp/upstreams/{id}/sync
     * @secure
     */
    v1UsersMcpUpstreamsSyncCreate: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/mcp/upstreams/${id}/sync`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersMembersList
     * @request GET:/api/v1/users/members
     * @secure
     */
    v1UsersMembersList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainUser[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/members`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsList
     * @request GET:/api/v1/users/models
     * @secure
     */
    /**
     *
     * @name V1UsersAgentSettingsList
     * @request GET:/api/v1/users/agent-settings
     * @secure
     */
    v1UsersAgentSettingsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSettings;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-settings`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAgentSettingsUpdate
     * @request PUT:/api/v1/users/agent-settings
     * @secure
     */
    v1UsersAgentSettingsUpdate: (
      req: DomainUpdateAgentSettingsReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSettings;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-settings`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAgentSoulsList
     * @request GET:/api/v1/users/agent-souls
     * @secure
     */
    v1UsersAgentSoulsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSoulsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-souls`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAgentSoulsCreate
     * @request POST:/api/v1/users/agent-souls
     * @secure
     */
    v1UsersAgentSoulsCreate: (req: DomainCreateAgentSoulReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSoulsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-souls`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAgentSoulsUpdate
     * @request PUT:/api/v1/users/agent-souls/{id}
     * @secure
     */
    v1UsersAgentSoulsUpdate: (id: string, req: DomainUpdateAgentSoulReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSoulsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-souls/${id}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAgentSoulsDelete
     * @request DELETE:/api/v1/users/agent-souls/{id}
     * @secure
     */
    v1UsersAgentSoulsDelete: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSoulsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-souls/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAgentSoulsActivate
     * @request POST:/api/v1/users/agent-souls/{id}/activate
     * @secure
     */
    v1UsersAgentSoulsActivate: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAgentSoulsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/agent-souls/${id}/activate`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersAdminPanelList
     * @request GET:/api/v1/users/admin-panel
     * @secure
     */
    v1UsersAdminPanelList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainAdminPanel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/admin-panel`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    v1UsersModelsList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListModelResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/models`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsCreate
     * @request POST:/api/v1/users/models
     * @secure
     */
    v1UsersModelsCreate: (req: DomainCreateModelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainModel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/models`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsAvailableList
     * @request GET:/api/v1/users/models/available
     * @secure
     */
    v1UsersModelsAvailableList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainAvailableModelResp[];
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/models/available`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsHealthCheckCreate
     * @request POST:/api/v1/users/models/health-check
     * @secure
     */
    v1UsersModelsHealthCheckCreate: (req: DomainCheckByConfigReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainCheckModelResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/models/health-check`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name GetProviderModelList
     * @request GET:/api/v1/users/models/providers
     */
    getProviderModelList: (
      query: {
        api_header?: string;
        api_key: string;
        base_url: string;
        provider:
          | "SiliconFlow"
          | "OpenAI"
          | "Ollama"
          | "DeepSeek"
          | "Moonshot"
          | "AzureOpenAI"
          | "BaiZhiCloud"
          | "Hunyuan"
          | "BaiLian"
          | "Volcengine"
          | "Gemini";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainGetProviderModelListResp;
        },
        any
      >({
        path: `/api/v1/users/models/providers`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsUpdate
     * @request PUT:/api/v1/users/models/{id}
     * @secure
     */
    v1UsersModelsUpdate: (id: string, request: DomainUpdateModelReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/models/${id}`,
        method: "PUT",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsDelete
     * @request DELETE:/api/v1/users/models/{id}
     * @secure
     */
    v1UsersModelsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/models/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersModelsHealthCheckDetail
     * @request GET:/api/v1/users/models/{id}/health-check
     * @secure
     */
    v1UsersModelsHealthCheckDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainCheckModelResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/models/${id}/health-check`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersNotifyChannelsList
     * @request GET:/api/v1/users/notify/channels
     * @secure
     */
    v1UsersNotifyChannelsList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainNotifyChannel[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/notify/channels`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersNotifyChannelsCreate
     * @request POST:/api/v1/users/notify/channels
     * @secure
     */
    v1UsersNotifyChannelsCreate: (param: DomainCreateNotifyChannelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainNotifyChannel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/notify/channels`,
        method: "POST",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersNotifyChannelsUpdate
     * @request PUT:/api/v1/users/notify/channels/{id}
     * @secure
     */
    v1UsersNotifyChannelsUpdate: (id: string, param: DomainUpdateNotifyChannelReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainNotifyChannel;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/notify/channels/${id}`,
        method: "PUT",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersNotifyChannelsDelete
     * @request DELETE:/api/v1/users/notify/channels/{id}
     * @secure
     */
    v1UsersNotifyChannelsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/notify/channels/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersNotifyChannelsTestCreate
     * @request POST:/api/v1/users/notify/channels/{id}/test
     * @secure
     */
    v1UsersNotifyChannelsTestCreate: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/notify/channels/${id}/test`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersNotifyEventTypesList
     * @request GET:/api/v1/users/notify/event-types
     * @secure
     */
    v1UsersNotifyEventTypesList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: ConstsNotifyEventTypeInfo[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/notify/event-types`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersOauthLoginDetail
     * @request GET:/api/v1/users/oauth/{provider}/login
     */
    v1UsersOauthLoginDetail: (
      provider: string,
      query?: {
        redirect_url?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainOAuthLoginResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/oauth/${provider}/login`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersOidcCallbackList
     * @request GET:/api/v1/users/oidc/callback
     */
    v1UsersOidcCallbackList: (
      query: {
        code: string;
        state: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, any>({
        path: `/api/v1/users/oidc/callback`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersOidcDefaultTeamList
     * @request GET:/api/v1/users/oidc/default-team
     */
    v1UsersOidcDefaultTeamList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamOIDCPublicConfigResp;
        },
        any
      >({
        path: `/api/v1/users/oidc/default-team`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersOidcLoginList
     * @request GET:/api/v1/users/oidc/login
     */
    v1UsersOidcLoginList: (
      query: {
        team_id: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<any, any>({
        path: `/api/v1/users/oidc/login`,
        method: "GET",
        query: query,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersOidcTeamsDetail
     * @request GET:/api/v1/users/oidc/teams/{team_id}
     */
    v1UsersOidcTeamsDetail: (teamId: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTeamOIDCPublicConfigResp;
        },
        any
      >({
        path: `/api/v1/users/oidc/teams/${teamId}`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPasswordLoginCreate
     * @request POST:/api/v1/users/password-login
     */
    v1UsersPasswordLoginCreate: (req: DomainTeamLoginReq, params: RequestParams = {}) =>
      this.request<DomainTeamUserInfo, any>({
        path: `/api/v1/users/password-login`,
        method: "POST",
        body: req,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPasswordsAccountsDetail
     * @request GET:/api/v1/users/passwords/accounts/{token}
     */
    v1UsersPasswordsAccountsDetail: (token: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamUserInfo;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/passwords/accounts/${token}`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPasswordsChangeUpdate
     * @request PUT:/api/v1/users/passwords/change
     * @secure
     */
    v1UsersPasswordsChangeUpdate: (req: DomainChangePasswordReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/passwords/change`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPasswordsResetUpdate
     * @request PUT:/api/v1/users/passwords/reset
     */
    v1UsersPasswordsResetUpdate: (req: DomainResetUserPasswordReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/passwords/reset`,
        method: "PUT",
        body: req,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPasswordsResetRequestUpdate
     * @request PUT:/api/v1/users/passwords/reset-request
     */
    v1UsersPasswordsResetRequestUpdate: (req: DomainResetUserPasswordEmailReq, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/passwords/reset-request`,
        method: "PUT",
        body: req,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPayNotifyList
     * @request GET:/api/v1/users/pay/notify
     */
    v1UsersPayNotifyList: (params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, any>({
        path: `/api/v1/users/pay/notify`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPlaygroundNormalPostsCreate
     * @request POST:/api/v1/users/playground-normal-posts
     * @secure
     */
    v1UsersPlaygroundNormalPostsCreate: (request: DomainSharePostReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainSharePostResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/playground-normal-posts`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPlaygroundPostsList
     * @request GET:/api/v1/users/playground-posts
     * @secure
     */
    v1UsersPlaygroundPostsList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainListUserPlaygroundPostResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/playground-posts`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersPlaygroundTaskPostsCreate
     * @request POST:/api/v1/users/playground-task-posts/{task_id}
     * @secure
     */
    v1UsersPlaygroundTaskPostsCreate: (taskId: string, request: DomainShareTaskReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainShareTaskResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/playground-task-posts/${taskId}`,
        method: "POST",
        body: request,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsList
     * @request GET:/api/v1/users/projects
     * @secure
     */
    v1UsersProjectsList: (
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListProjectResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsCreate
     * @request POST:/api/v1/users/projects
     * @secure
     */
    v1UsersProjectsCreate: (req: DomainCreateProjectReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProject;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsDetail
     * @request GET:/api/v1/users/projects/{id}
     * @secure
     */
    v1UsersProjectsDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProject;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsUpdate
     * @request PUT:/api/v1/users/projects/{id}
     * @secure
     */
    v1UsersProjectsUpdate: (id: string, req: DomainUpdateProjectReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProject;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsDelete
     * @request DELETE:/api/v1/users/projects/{id}
     * @secure
     */
    v1UsersProjectsDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/projects/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsAutoReviewCreate
     * @request POST:/api/v1/users/projects/{id}/auto-review
     * @secure
     */
    v1UsersProjectsAutoReviewCreate: (id: string, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainProject;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/projects/${id}/auto-review`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsAutoReviewDelete
     * @request DELETE:/api/v1/users/projects/{id}/auto-review
     * @secure
     */
    v1UsersProjectsAutoReviewDelete: (id: string, params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/users/projects/${id}/auto-review`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsCollaboratorsDetail
     * @request GET:/api/v1/users/projects/{id}/collaborators
     * @secure
     */
    v1UsersProjectsCollaboratorsDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListCollaboratorsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/collaborators`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsIssuesDetail
     * @request GET:/api/v1/users/projects/{id}/issues
     * @secure
     */
    v1UsersProjectsIssuesDetail: (
      id: string,
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListIssuesResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/issues`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsIssuesCreate
     * @request POST:/api/v1/users/projects/{id}/issues
     * @secure
     */
    v1UsersProjectsIssuesCreate: (id: string, req: DomainCreateIssueReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectIssue;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/issues`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsIssuesUpdate
     * @request PUT:/api/v1/users/projects/{id}/issues/{issue_id}
     * @secure
     */
    v1UsersProjectsIssuesUpdate: (id: string, issueId: string, req: DomainUpdateIssueReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectIssue;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/issues/${issueId}`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsIssuesDelete
     * @request DELETE:/api/v1/users/projects/{id}/issues/{issue_id}
     * @secure
     */
    v1UsersProjectsIssuesDelete: (id: string, issueId: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/projects/${id}/issues/${issueId}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsIssuesCommentsDetail
     * @request GET:/api/v1/users/projects/{id}/issues/{issue_id}/comments
     * @secure
     */
    v1UsersProjectsIssuesCommentsDetail: (
      id: string,
      issueId: string,
      query?: {
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListIssueCommentsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/issues/${issueId}/comments`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsIssuesCommentsCreate
     * @request POST:/api/v1/users/projects/{id}/issues/{issue_id}/comments
     * @secure
     */
    v1UsersProjectsIssuesCommentsCreate: (
      id: string,
      issueId: string,
      req: DomainCreateIssueCommentReq,
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectIssueComment;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/issues/${issueId}/comments`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsTreeDetail
     * @request GET:/api/v1/users/projects/{id}/tree
     * @secure
     */
    v1UsersProjectsTreeDetail: (
      id: string,
      query?: {
        recursive?: boolean;
        ref?: string;
        path?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectTreeEntry[];
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/tree`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsTreeArchiveDetail
     * @request GET:/api/v1/users/projects/{id}/tree/archive
     * @secure
     */
    v1UsersProjectsTreeArchiveDetail: (
      id: string,
      query?: {
        ref?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<File, GithubComGoYokoWebResp>({
        path: `/api/v1/users/projects/${id}/tree/archive`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsTreeBlobDetail
     * @request GET:/api/v1/users/projects/{id}/tree/blob
     * @secure
     */
    v1UsersProjectsTreeBlobDetail: (
      id: string,
      query: {
        path: string;
        ref?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectBlob;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/tree/blob`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersProjectsTreeLogsDetail
     * @request GET:/api/v1/users/projects/{id}/tree/logs
     * @secure
     */
    v1UsersProjectsTreeLogsDetail: (
      id: string,
      query?: {
        ref?: string;
        path?: string;
        limit?: number;
        offset?: number;
        since_sha?: string;
        until_sha?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectLogs;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/projects/${id}/tree/logs`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersStatusList
     * @request GET:/api/v1/users/status
     */
    v1UsersStatusList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTeamUserInfo;
        },
        any
      >({
        path: `/api/v1/users/status`,
        method: "GET",
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersSubscriptionList
     * @request GET:/api/v1/users/subscription
     * @secure
     */
    v1UsersSubscriptionList: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainSubscriptionResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/subscription`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersSubscriptionCreate
     * @request POST:/api/v1/users/subscription
     * @secure
     */
    v1UsersSubscriptionCreate: (req: DomainSubscribeReq, params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/users/subscription`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersSubscriptionAutoRenewUpdate
     * @request PUT:/api/v1/users/subscription/auto-renew
     * @secure
     */
    v1UsersSubscriptionAutoRenewUpdate: (req: DomainAutoRenewReq, params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/users/subscription/auto-renew`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersSubscriptionCreditConsumptionUpdate
     * @request PUT:/api/v1/users/subscription/credit-consumption
     * @secure
     */
    v1UsersSubscriptionCreditConsumptionUpdate: (req: DomainCreditConsumptionReq, params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/users/subscription/credit-consumption`,
        method: "PUT",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksList
     * @request GET:/api/v1/users/tasks
     * @secure
     */
    v1UsersTasksList: (
      query?: {
        next_token?: string;
        page?: number;
        project_id?: string;
        quick_start?: boolean;
        size?: number;
        status?: "pending" | "processing" | "error" | "finished";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainListTaskResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/tasks`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksCreate
     * @request POST:/api/v1/users/tasks
     * @secure
     */
    v1UsersTasksCreate: (param: DomainCreateTaskReq, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainProjectTask;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/tasks`,
        method: "POST",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksControlList
     * @request GET:/api/v1/users/tasks/control
     * @secure
     */
    v1UsersTasksControlList: (
      query: {
        id: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/control`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksPublicStreamList
     * @request GET:/api/v1/users/tasks/public-stream
     * @secure
     */
    v1UsersTasksPublicStreamList: (
      query: {
        id: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/public-stream`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksRoundsList
     * @request GET:/api/v1/users/tasks/rounds
     * @secure
     */
    v1UsersTasksRoundsList: (
      query: {
        id: string;
        cursor?: string;
        limit?: number;
        direction?: string;
        inclusive?: boolean;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTaskRoundsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/tasks/rounds`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksSpeechToTextCreate
     * @request POST:/api/v1/users/tasks/speech-to-text
     * @secure
     */
    v1UsersTasksSpeechToTextCreate: (params: RequestParams = {}) =>
      this.request<DomainSpeechRecognitionEvent, GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/speech-to-text`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksSpeechToTextStreamList
     * @request GET:/api/v1/users/tasks/speech-to-text-stream
     * @secure
     */
    v1UsersTasksSpeechToTextStreamList: (
      start: GithubComChaitinMonkeyCodeBackendDomainSpeechStreamStartReq,
      params: RequestParams = {},
    ) =>
      this.request<any, GithubComChaitinMonkeyCodeBackendDomainSpeechStreamEvent | GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/speech-to-text-stream`,
        method: "GET",
        body: start,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksStopUpdate
     * @request PUT:/api/v1/users/tasks/stop
     * @secure
     */
    v1UsersTasksStopUpdate: (
      id: GithubComChaitinMonkeyCodeBackendDomainIDReqGithubComGoogleUuidUUID,
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, any>({
        path: `/api/v1/users/tasks/stop`,
        method: "PUT",
        body: id,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksStreamList
     * @request GET:/api/v1/users/tasks/stream
     * @secure
     */
    v1UsersTasksStreamList: (
      query: {
        id: string;
        mode?: string;
      },
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/stream`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksUserInputsList
     * @request GET:/api/v1/users/tasks/user-inputs
     * @secure
     */
    v1UsersTasksUserInputsList: (
      query: {
        id: string;
        cursor?: string;
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainTaskUserInputsResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/tasks/user-inputs`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksDetail
     * @request GET:/api/v1/users/tasks/{id}
     * @secure
     */
    v1UsersTasksDetail: (id: string, params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: DomainTask;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/tasks/${id}`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksUpdate
     * @request PUT:/api/v1/users/tasks/{id}
     * @secure
     */
    v1UsersTasksUpdate: (
      id: string,
      param: GithubComChaitinMonkeyCodeBackendDomainUpdateTaskReq,
      params: RequestParams = {},
    ) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/${id}`,
        method: "PUT",
        body: param,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersTasksDelete
     * @request DELETE:/api/v1/users/tasks/{id}
     * @secure
     */
    v1UsersTasksDelete: (id: string, params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/tasks/${id}`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWalletList
     * @request GET:/api/v1/users/wallet
     * @secure
     */
    v1UsersWalletList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainWallet;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/wallet`,
        method: "GET",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWalletCheckinList
     * @request GET:/api/v1/users/wallet/checkin
     * @secure
     */
    v1UsersWalletCheckinList: (params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainCheckInResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/wallet/checkin`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWalletCheckinCreate
     * @request POST:/api/v1/users/wallet/checkin
     * @secure
     */
    v1UsersWalletCheckinCreate: (req: DomainCheckInReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainCheckInResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/wallet/checkin`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWalletExchangeCreate
     * @request POST:/api/v1/users/wallet/exchange
     * @secure
     */
    v1UsersWalletExchangeCreate: (req: DomainExchangeReq, params: RequestParams = {}) =>
      this.request<GitInChaitinNetGoDevWebResp, GitInChaitinNetGoDevWebResp>({
        path: `/api/v1/users/wallet/exchange`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWalletRechargeCreate
     * @request POST:/api/v1/users/wallet/recharge
     * @secure
     */
    v1UsersWalletRechargeCreate: (req: DomainRechargeReq, params: RequestParams = {}) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainRechargeResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/wallet/recharge`,
        method: "POST",
        body: req,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWalletTransactionList
     * @request GET:/api/v1/users/wallet/transaction
     * @secure
     */
    v1UsersWalletTransactionList: (
      query?: {
        end?: number;
        next_token?: string;
        page?: number;
        size?: number;
        sort?: string;
        start?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        GitInChaitinNetGoDevWebResp & {
          data?: DomainListTransactionResp;
        },
        GitInChaitinNetGoDevWebResp
      >({
        path: `/api/v1/users/wallet/transaction`,
        method: "GET",
        query: query,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWechatMpBindDelete
     * @request DELETE:/api/v1/users/wechat-mp/bind
     * @secure
     */
    v1UsersWechatMpBindDelete: (params: RequestParams = {}) =>
      this.request<GithubComGoYokoWebResp, GithubComGoYokoWebResp>({
        path: `/api/v1/users/wechat-mp/bind`,
        method: "DELETE",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     *
     * @name V1UsersWechatMpBindQrcodeCreate
     * @request POST:/api/v1/users/wechat-mp/bind-qrcode
     * @secure
     */
    v1UsersWechatMpBindQrcodeCreate: (params: RequestParams = {}) =>
      this.request<
        GithubComGoYokoWebResp & {
          data?: GithubComChaitinMonkeyCodeBackendDomainBindQRCodeResp;
        },
        GithubComGoYokoWebResp
      >({
        path: `/api/v1/users/wechat-mp/bind-qrcode`,
        method: "POST",
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
}
