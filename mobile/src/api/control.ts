/**
 *
 *       server -> { type:"call-response", data: b64(JSON{ request_id, success, error?, ... }) }
 */
import { getBaseUrl, openWebSocket } from './client';
import { base64DecodeToString, base64Encode } from '@/messages/base64';

export interface SwitchModelResponse {
  request_id?: string;
  success?: boolean;
  error?: string | null;
  message?: string;
  model?: unknown;
}

export interface PortForwardInfo {
  port?: number;
  status?: string;
  process?: string;
  forward_id?: string | null;
  access_url?: string | null;
  label?: string | null;
  error_message?: string | null;
}

export const RepoEntryMode = { File: 1, Executable: 2, Symlink: 3, Tree: 4, Submodule: 5 } as const;

export interface RepoFileStatus {
  entry_mode?: number;
  mode?: number | null;
  modified_at?: number;
  name: string;
  path: string;
  size?: number;
  symlink_target?: string | null;
}

export interface RepoFileChange {
  additions?: number;
  deletions?: number;
  old_path?: string;
  path: string;
  status?: string;
}

interface Pending {
  resolve: (v: any) => void;
  timeoutId: ReturnType<typeof setTimeout>;
}

const CALL_TIMEOUT_MS = 15000;

export class TaskControlClient {
  private taskId: string;
  private socket: WebSocket | null = null;
  private disposed = false;
  private connectionId = 0;
  private pending = new Map<string, Pending>();
  private reqSeq = 0;
  private onStatus?: (connected: boolean) => void;
  private onPortChange?: (opened: boolean) => void;
  private onRepoFileChange?: () => void;

  constructor(taskId: string, opts: { onStatus?: (connected: boolean) => void; onPortChange?: (opened: boolean) => void; onRepoFileChange?: () => void } = {}) {
    this.taskId = taskId;
    this.onStatus = opts.onStatus;
    this.onPortChange = opts.onPortChange;
    this.onRepoFileChange = opts.onRepoFileChange;
  }

  connect() {
    this.disposed = false;
    const connectionId = ++this.connectionId;
    this.closeSocket();
    let socket: WebSocket;
    try {
      socket = openWebSocket(this.buildUrl());
    } catch {
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket || this.connectionId !== connectionId) {
        try {
          socket.close();
        } catch {
          /* ignore */
        }
        return;
      }
      this.onStatus?.(true);
    };
    socket.onmessage = (event: any) => {
      if (this.socket !== socket || this.connectionId !== connectionId) return;
      this.handleMessage(event.data);
    };
    socket.onerror = () => {
    };
    socket.onclose = () => {
      if (this.socket === socket) this.socket = null;
      if (this.connectionId !== connectionId) return;
      this.failPending();
      this.onStatus?.(false);
      if (!this.disposed) {
        setTimeout(() => {
          if (!this.disposed && this.connectionId === connectionId) this.connect();
        }, 1000);
      }
    };
  }

  dispose() {
    this.disposed = true;
    this.connectionId += 1;
    this.failPending();
    this.closeSocket();
  }

  get connected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  switchModel(modelId: string, loadSession = true): Promise<SwitchModelResponse | null> {
    return this.call<SwitchModelResponse>('switch_model', {
      model_id: modelId,
      load_session: loadSession,
    });
  }

  restart(loadSession: boolean): Promise<SwitchModelResponse | null> {
    return this.call<SwitchModelResponse>('restart', { load_session: loadSession });
  }

  async getPortForwardList(): Promise<PortForwardInfo[] | null> {
    const resp = await this.call<{ ports?: PortForwardInfo[] }>('port_forward_list', {});
    if (!resp) return null;
    return resp.ports ?? [];
  }

  async getFileList(path: string): Promise<RepoFileStatus[] | null> {
    const r = await this.call<{ files?: RepoFileStatus[] }>('repo_file_list', { path, glob_pattern: '*', include_hidden: true });
    return r ? (r.files ?? []) : null;
  }

  async getFileChanges(): Promise<RepoFileChange[] | null> {
    const r = await this.call<{ changes?: RepoFileChange[] }>('repo_file_changes', {});
    return r ? (r.changes ?? []) : null;
  }

  async getFileDiff(path: string): Promise<string | null> {
    const r = await this.call<{ diff?: string }>('repo_file_diff', { path, unified: true, context_lines: 20 });
    return r ? (r.diff ?? '') : null;
  }

  async getFileContent(path: string): Promise<string | null> {
    const r = await this.call<{ content?: string }>('repo_read_file', { path, offset: 0, length: 1024 * 1024 });
    if (!r || typeof r.content !== 'string') return null;
    try { return base64DecodeToString(r.content); } catch { return r.content; }
  }

  private call<T>(kind: string, payload: Record<string, unknown>): Promise<T | null> {
    if (this.socket?.readyState !== WebSocket.OPEN) return Promise.resolve(null);
    const requestId = `r${++this.reqSeq}-${Date.now()}`;
    const message = {
      type: 'call',
      kind,
      data: base64Encode(JSON.stringify({ request_id: requestId, ...payload })),
    };
    return new Promise<T | null>((resolve) => {
      const timeoutId = setTimeout(() => {
        this.pending.delete(requestId);
        resolve(null);
      }, CALL_TIMEOUT_MS);
      this.pending.set(requestId, { resolve: (v) => resolve(v ?? null), timeoutId });
      try {
        this.socket?.send(JSON.stringify(message));
      } catch {
        clearTimeout(timeoutId);
        this.pending.delete(requestId);
        resolve(null);
      }
    });
  }

  private handleMessage(raw: string) {
    let msg: { type?: string; kind?: string; data?: unknown };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.kind === 'port_change') {
      let payload: any = null;
      try { if (typeof msg.data === 'string') payload = JSON.parse(base64DecodeToString(msg.data)); } catch { /* ignore */ }
      this.onPortChange?.(payload?.change_type === 'PORT_CHANGE_TYPE_OPENED');
      return;
    }
    if (msg.kind === 'repo_file_change') { this.onRepoFileChange?.(); return; }
    if (msg.type !== 'call-response') return;
    let resp: any = null;
    try {
      if (typeof msg.data === 'string') resp = JSON.parse(base64DecodeToString(msg.data));
    } catch {
      return;
    }
    const requestId = resp?.request_id;
    if (!requestId) return;
    const p = this.pending.get(requestId);
    if (!p) return;
    clearTimeout(p.timeoutId);
    this.pending.delete(requestId);
    p.resolve(resp);
  }

  private failPending() {
    for (const p of this.pending.values()) {
      clearTimeout(p.timeoutId);
      p.resolve(null);
    }
    this.pending.clear();
  }

  private closeSocket() {
    if (this.socket) {
      this.socket.onopen = null as any;
      this.socket.onmessage = null as any;
      this.socket.onerror = null as any;
      this.socket.onclose = null as any;
      try {
        this.socket.close();
      } catch {
        /* ignore */
      }
      this.socket = null;
    }
  }

  private buildUrl() {
    const ws = getBaseUrl().replace(/^http:/, 'ws:').replace(/^https:/, 'wss:');
    return `${ws}/api/v1/users/tasks/control?id=${encodeURIComponent(this.taskId)}`;
  }
}
