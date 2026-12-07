/**
 *
 */
import type {
  AddGitIdentityReq,
  ApiEnvelope,
  CheckModelResp,
  CreateModelReq,
  CreateProjectReq,
  CreateTaskReq,
  GitIdentity,
  Image,
  InvitationListResp,
  ListProjectResp,
  ListTaskResp,
  Model,
  OAuthURLResp,
  Project,
  ProjectTask,
  ProviderModelItem,
  Skill,
  Subscription,
  TaskRoundsResp,
  UpdateGitIdentityReq,
  UpdateModelReq,
  UserStatus,
  Wallet,
} from './types';
import { base64Encode } from '@/messages/base64';

export const DEFAULT_BASE_URL = 'https://monkeycode-ai.com';

let baseUrl = DEFAULT_BASE_URL;
let basicAuth = '';
let onUnauthorized: (() => void) | null = null;

export function setBaseUrl(url: string) {
  baseUrl = url.replace(/\/+$/, '');
}
export function getBaseUrl() {
  return baseUrl;
}

export function setBasicAuth(v: string) {
  basicAuth = (v || '').trim();
}
export function getBasicAuth() {
  return basicAuth;
}
export function authHeaders(): Record<string, string> {
  if (!basicAuth) return {};
  return { Authorization: `Basic ${base64Encode(basicAuth)}` };
}
export function basicAuthCredential(): { username: string; password: string } | undefined {
  if (!basicAuth) return undefined;
  const i = basicAuth.indexOf(':');
  return i < 0 ? { username: basicAuth, password: '' } : { username: basicAuth.slice(0, i), password: basicAuth.slice(i + 1) };
}

/**
 */
export function openWebSocket(url: string): WebSocket {
  const WS = WebSocket as unknown as { new (url: string, protocols: undefined, options: { headers: Record<string, string> }): WebSocket };
  return new WS(url, undefined, { headers: authHeaders() });
}

/**
 */
export function resolveAssetUrl(url?: string | null): string | undefined {
  const u = (url || '').trim();
  if (!u) return undefined;
  if (/^(https?:)?\/\//i.test(u) || u.startsWith('data:')) return u;
  const b = baseUrl.replace(/\/+$/, '');
  return u.startsWith('/') ? `${b}${u}` : `${b}/${u}`;
}
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

/**
 */
export function getDownloadUrl(vmId: string, path: string, filename?: string): string {
  return `${baseUrl}/api/v1/users/files/download${buildQuery({ id: vmId, path, filename })}`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public code?: number,
    public status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildQuery(query?: Query): string {
  if (!query) return '';
  const parts: string[] = [];
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

interface RequestOpts {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: Query;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
  onUploadProgress?: (loaded: number, total: number | null) => void;
}

function requestWithUploadProgress<T>(
  url: string,
  method: string,
  headers: Record<string, string>,
  formData: FormData,
  signal: AbortSignal | undefined,
  onUploadProgress: (loaded: number, total: number | null) => void,
): Promise<ApiEnvelope<T>> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiError('Request cancelled'));
      return;
    }

    const xhr = new XMLHttpRequest();
    let settled = false;
    const cleanup = () => signal?.removeEventListener('abort', abort);
    const fail = (error: ApiError) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const succeed = (envelope: ApiEnvelope<T>) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(envelope);
    };
    const abort = () => {
      xhr.abort();
      fail(new ApiError('Request cancelled'));
    };

    xhr.open(method, url, true);
    xhr.withCredentials = true;
    for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value);
    xhr.upload.onprogress = (event) => {
      onUploadProgress(event.loaded, event.lengthComputable && event.total > 0 ? event.total : null);
    };
    xhr.onload = () => {
      if (xhr.status === 401) {
        onUnauthorized?.();
        fail(new ApiError('Your session expired, please sign in again', undefined, 401));
        return;
      }

      let json: ApiEnvelope<T> | null = null;
      if (xhr.responseText) {
        try {
          json = JSON.parse(xhr.responseText) as ApiEnvelope<T>;
        } catch {
          if (xhr.status < 200 || xhr.status >= 300) {
            fail(new ApiError(`Request failed (${xhr.status})`, undefined, xhr.status));
            return;
          }
        }
      }
      if (json && typeof json.code === 'number' && json.code !== 0) {
        fail(new ApiError(json.message || 'Request failed', json.code, xhr.status));
        return;
      }
      if ((xhr.status < 200 || xhr.status >= 300) && (!json || typeof json.code !== 'number')) {
        fail(new ApiError(`Request failed (${xhr.status})`, undefined, xhr.status));
        return;
      }
      succeed(json ?? ({ code: 0 } as ApiEnvelope<T>));
    };
    xhr.onerror = () => fail(new ApiError('Network error'));
    xhr.onabort = () => fail(new ApiError('Request cancelled'));
    signal?.addEventListener('abort', abort, { once: true });
    xhr.send(formData);
  });
}

export async function request<T = unknown>(
  path: string,
  opts: RequestOpts = {},
): Promise<ApiEnvelope<T>> {
  const { method = 'GET', query, body, formData, signal, onUploadProgress } = opts;
  const url = `${baseUrl}${path}${buildQuery(query)}`;

  const headers: Record<string, string> = { ...authHeaders() };
  if (body) headers['Content-Type'] = 'application/json';
  if (formData && onUploadProgress) {
    return requestWithUploadProgress<T>(url, method, headers, formData, signal, onUploadProgress);
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: Object.keys(headers).length ? headers : undefined,
      body: formData ?? (body != null ? JSON.stringify(body) : undefined),
      signal,
    });
  } catch (e) {
    throw new ApiError((e as Error)?.message || 'Network error');
  }

  if (res.status === 401) {
    onUnauthorized?.();
    throw new ApiError('Your session expired, please sign in again', undefined, 401);
  }

  let json: ApiEnvelope<T> | null = null;
  try {
    json = (await res.json()) as ApiEnvelope<T>;
  } catch {
    if (!res.ok) {
      throw new ApiError(`Request failed (${res.status})`, undefined, res.status);
    }
    return { code: 0 } as ApiEnvelope<T>;
  }

  if (json && typeof json.code === 'number' && json.code !== 0) {
    throw new ApiError(json.message || 'Request failed', json.code, res.status);
  }
  if (!res.ok && (!json || typeof json.code !== 'number')) {
    throw new ApiError(`Request failed (${res.status})`, undefined, res.status);
  }
  return json as ApiEnvelope<T>;
}


export function login(email: string, password: string, captchaToken: string) {
  return request<UserStatus>('/api/v1/users/password-login', {
    method: 'POST',
    body: { email, password, captcha_token: captchaToken },
  });
}

/**
 */
export function appleLogin(params: {
  identity_token: string;
  authorization_code?: string;
  full_name?: string;
}) {
  return request<UserStatus>('/api/v1/users/apple-login', {
    method: 'POST',
    body: params,
  });
}

export function logout() {
  return request('/api/v1/users/logout', { method: 'POST' }).catch(() => undefined);
}

/**
 */
export function deleteAccount() {
  return request('/api/v1/users/account', { method: 'DELETE' });
}

export async function getUserStatus(): Promise<UserStatus> {
  const resp = await request<{ user?: UserStatus }>('/api/v1/users/status');
  return resp.data?.user ?? {};
}

export function sendBindEmailVerification(email: string) {
  return request('/api/v1/users/email/bind-request', {
    method: 'PUT',
    body: { email },
  });
}

export async function getWallet(): Promise<Wallet | null> {
  const resp = await request<Wallet>('/api/v1/users/wallet');
  return resp.data ?? null;
}

export async function getCheckinStatus(): Promise<boolean> {
  const resp = await request<{ checked_in?: boolean }>('/api/v1/users/wallet/checkin');
  return resp.data?.checked_in === true;
}

export async function submitCheckin(captchaToken: string): Promise<void> {
  await request('/api/v1/users/wallet/checkin', { method: 'POST', body: { captcha_token: captchaToken } });
}

export async function getSubscription(): Promise<Subscription | null> {
  const resp = await request<Subscription>('/api/v1/users/subscription');
  return resp.data ?? null;
}

export async function listInvitations(params: { page?: number; size?: number } = {}): Promise<{ count: number; items: NonNullable<InvitationListResp['items']> }> {
  const resp = await request<InvitationListResp>('/api/v1/users/invitations', { query: { page: 1, size: 50, ...params } });
  const items = resp.data?.items ?? [];
  return { count: resp.data?.count ?? items.length, items };
}

export async function getTaskCount(params: { project_id?: string; status?: string } = {}): Promise<number> {
  const resp = await request<ListTaskResp>('/api/v1/users/tasks', { query: { page: 1, size: 1, ...params } });
  const pi = resp.data?.page_info;
  return pi?.total_count ?? pi?.total ?? resp.data?.tasks?.length ?? 0;
}

export async function listTasks(params: {
  page?: number;
  size?: number;
  status?: string;
  project_id?: string;
}): Promise<ProjectTask[]> {
  const resp = await request<ListTaskResp>('/api/v1/users/tasks', { query: params });
  return resp.data?.tasks ?? [];
}

export async function listProjects(params: {
  cursor?: string;
  limit?: number;
} = {}): Promise<{ projects: Project[]; nextCursor?: string; hasMore: boolean }> {
  const resp = await request<ListProjectResp>('/api/v1/users/projects', { query: params });
  return {
    projects: resp.data?.projects ?? [],
    nextCursor: resp.data?.page?.cursor,
    hasMore: !!resp.data?.page?.has_more,
  };
}

export async function getProjectDetail(id: string): Promise<Project | null> {
  const resp = await request<Project>(`/api/v1/users/projects/${id}`);
  return resp.data ?? null;
}

export async function createProject(req: CreateProjectReq): Promise<Project | null> {
  const resp = await request<Project>('/api/v1/users/projects', { method: 'POST', body: req });
  return resp.data ?? null;
}


export async function listGitIdentities(): Promise<GitIdentity[]> {
  const resp = await request<GitIdentity[]>('/api/v1/users/git-identities');
  return (resp.data ?? []).filter((i) => i.platform !== 'internal');
}

export async function getGitIdentity(id: string, flush = false): Promise<GitIdentity | null> {
  const resp = await request<GitIdentity>(`/api/v1/users/git-identities/${id}`, { query: { flush } });
  return resp.data ?? null;
}

export async function addGitIdentity(req: AddGitIdentityReq): Promise<GitIdentity | null> {
  const resp = await request<GitIdentity>('/api/v1/users/git-identities', { method: 'POST', body: req });
  return resp.data ?? null;
}

export function updateGitIdentity(id: string, req: UpdateGitIdentityReq) {
  return request(`/api/v1/users/git-identities/${id}`, { method: 'PUT', body: req });
}

export function deleteGitIdentity(id: string) {
  return request(`/api/v1/users/git-identities/${id}`, { method: 'DELETE' });
}

/**
 */
export async function getGitOAuthUrl(platform: string, base?: string): Promise<string> {
  const resp = await request<OAuthURLResp>(`/api/v1/${platform}/authorize_url`, { query: base ? { base } : undefined });
  return resp.data?.url ?? '';
}

export async function getTaskDetail(id: string): Promise<ProjectTask | null> {
  const resp = await request<ProjectTask>(`/api/v1/users/tasks/${id}`);
  return resp.data ?? null;
}

export async function getTaskRounds(params: {
  id: string;
  limit?: number;
  cursor?: string;
}): Promise<TaskRoundsResp> {
  const resp = await request<TaskRoundsResp>('/api/v1/users/tasks/rounds', { query: params });
  return resp.data ?? {};
}

export async function listModels(): Promise<Model[]> {
  const resp = await request<{ models?: Model[] }>('/api/v1/users/models');
  return resp.data?.models ?? [];
}

export async function createModel(req: CreateModelReq): Promise<Model | null> {
  const resp = await request<Model>('/api/v1/users/models', { method: 'POST', body: req });
  return resp.data ?? null;
}

export function updateModel(id: string, req: UpdateModelReq) {
  return request(`/api/v1/users/models/${id}`, { method: 'PUT', body: req });
}

export function deleteModel(id: string) {
  return request(`/api/v1/users/models/${id}`, { method: 'DELETE' });
}

export async function checkModelConfig(req: Pick<CreateModelReq, 'provider' | 'model' | 'base_url' | 'api_key' | 'interface_type'>): Promise<CheckModelResp> {
  const resp = await request<CheckModelResp>('/api/v1/users/models/health-check', { method: 'POST', body: req });
  return resp.data ?? {};
}

export async function listProviderModels(params: { api_key: string; base_url: string; provider: string }): Promise<ProviderModelItem[]> {
  const resp = await request<{ models?: ProviderModelItem[]; error?: { message?: string } }>('/api/v1/users/models/providers', { query: params });
  return resp.data?.models ?? [];
}

export async function listImages(): Promise<Image[]> {
  const resp = await request<{ images?: Image[] }>('/api/v1/users/images');
  return resp.data?.images ?? [];
}

export async function listSkills(): Promise<Skill[]> {
  const resp = await request<Skill[]>('/api/v1/skills');
  return (resp.data as Skill[]) ?? [];
}

export async function createTask(req: CreateTaskReq): Promise<ProjectTask | null> {
  const resp = await request<ProjectTask>('/api/v1/users/tasks', { method: 'POST', body: req });
  return resp.data ?? null;
}

export function stopTask(id: string) {
  return request('/api/v1/users/tasks/stop', { method: 'PUT', body: { id } });
}

export function deleteTask(id: string) {
  return request(`/api/v1/users/tasks/${id}`, { method: 'DELETE' });
}
