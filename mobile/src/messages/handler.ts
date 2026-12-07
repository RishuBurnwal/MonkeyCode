/**
 * `frontend/src/components/console/task/task-message-handler.ts`.
 *
 *
 *   - task-running + acp_event             : data(base64) -> { update:{ sessionUpdate, ... } }
 *   - task-error / task-ended / user-cancel / cursor / reply-question
 */
import type { TaskChunkEntry } from '@/api/types';
import { base64DecodeToString } from './base64';

export interface AskQuestion {
  question: string;
  custom?: boolean;
  header?: string;
  multiSelect: boolean;
  options: { label: string; description?: string }[];
  answer?: string | string[];
}

export interface MessageAttachment {
  url: string;
  filename?: string;
}

export type ChatMessage =
  | { id: string; kind: 'user'; text: string; attachments?: MessageAttachment[]; time?: number }
  | { id: string; kind: 'agent'; text: string; time?: number }
  | { id: string; kind: 'thought'; text: string; time?: number }
  | {
      id: string;
      kind: 'tool';
      toolCallId?: string;
      title: string;
      status?: string;
      toolKind?: string;
      rawInput?: any;
      rawOutput?: any;
      content?: any;
      time?: number;
    }
  | { id: string; kind: 'error'; text: string; time?: number }
  | { id: string; kind: 'system'; text: string; time?: number }
  | {
      id: string;
      kind: 'ask';
      askId: string;
      status: string;
      questions: AskQuestion[];
      time?: number;
    };

export type HandlerStatus = 'inited' | 'connected' | 'finished' | 'error';

export interface HistoryCursor {
  cursor: string | null;
  hasMore: boolean;
  ready: boolean;
}

export interface ContextUsage {
  size: number | null;
  used: number | null;
}

export interface AvailableCommand {
  name: string;
  description?: string;
  input?: { hint?: string | null } | null;
}

export interface HandlerState {
  status: HandlerStatus;
  messages: ChatMessage[];
  plan: { content: string; status: string }[];
  historyCursor: HistoryCursor;
  contextUsage: ContextUsage;
  availableCommands: AvailableCommand[];
}

export interface RawChunk {
  event?: string;
  kind?: string;
  data?: unknown;
  timestamp?: number;
}

let seq = 0;
function nextId(): string {
  seq += 1;
  return `m${seq}`;
}

function decodeJSON(data: unknown): any {
  if (typeof data !== 'string' || !data) return null;
  try {
    return JSON.parse(base64DecodeToString(data));
  } catch {
    return null;
  }
}

export class TaskMessageHandler {
  private captureCursor: boolean;
  status: HandlerStatus = 'inited';
  messages: ChatMessage[] = [];
  plan: { content: string; status: string }[] = [];
  historyCursor: HistoryCursor = { cursor: null, hasMore: false, ready: false };
  contextUsage: ContextUsage = { size: null, used: null };
  availableCommands: AvailableCommand[] = [];

  constructor(opts: { captureCursor?: boolean } = {}) {
    this.captureCursor = !!opts.captureCursor;
  }

  setConnected(): HandlerState {
    this.status = 'connected';
    return this.getState();
  }

  setError(): HandlerState {
    this.failPendingToolCalls();
    this.status = 'error';
    return this.getState();
  }

  finalizeCycle(): HandlerState {
    this.failPendingToolCalls();
    return this.getState();
  }

  pushChunk(chunk: RawChunk): HandlerState {
    this.processMessage(chunk);
    return this.getState();
  }

  pushChunks(chunks: Iterable<RawChunk>): HandlerState {
    for (const c of chunks) this.processMessage(c);
    return this.getState();
  }

  getState(): HandlerState {
    return {
      status: this.status,
      messages: [...this.messages],
      plan: [...this.plan],
      historyCursor: { ...this.historyCursor },
      contextUsage: { ...this.contextUsage },
      availableCommands: [...this.availableCommands],
    };
  }

  private failPendingToolCalls() {
    for (const m of this.messages) {
      if (m.kind === 'tool' && (m.status === 'in_progress' || m.status === 'pending')) {
        m.status = 'failed';
      }
    }
  }

  private processMessage(chunk: RawChunk) {
    const time = chunk.timestamp ?? 0;
    switch (chunk.event) {
      case 'user-input': {
        const payload = decodeJSON(chunk.data);
        if (!payload) break;
        let content = typeof payload.content === 'string' ? payload.content : '';
        try {
          content = base64DecodeToString(content);
        } catch {
          /* keep */
        }
        const attachments: MessageAttachment[] = Array.isArray(payload.attachments)
          ? payload.attachments
              .map((a: any) => ({
                url: typeof a?.url === 'string' ? a.url : '',
                filename: typeof a?.filename === 'string' ? a.filename : undefined,
              }))
              .filter((a: MessageAttachment) => !!a.url)
          : [];
        if (content.trim().length > 0 || attachments.length > 0) {
          this.messages.push({
            id: nextId(),
            kind: 'user',
            text: content,
            attachments: attachments.length ? attachments : undefined,
            time,
          });
        }
        break;
      }
      case 'user-cancel':
        this.messages.push({ id: nextId(), kind: 'system', text: 'Cancellation of the current run was requested', time });
        break;
      case 'task-started':
      case 'ping':
      case 'task-event':
        break;
      case 'task-running':
        if (chunk.kind === 'acp_event') {
          this.applyAcpEvent(decodeJSON(chunk.data), time);
        } else if (chunk.kind === 'acp_ask_user_question') {
          this.applyAskUserQuestion(decodeJSON(chunk.data), time);
        }
        break;
      case 'task-ended':
        this.failPendingToolCalls();
        this.status = 'finished';
        break;
      case 'task-error': {
        const data = decodeJSON(chunk.data);
        const text = data?.details || data?.message || data?.error || 'Task error';
        this.failPendingToolCalls();
        this.messages.push({ id: nextId(), kind: 'error', text: String(text), time });
        break;
      }
      case 'reply-question':
        this.applyReplyQuestion(decodeJSON(chunk.data));
        break;
      case 'cursor':
        if (this.captureCursor) {
          const data = decodeJSON(chunk.data) ?? (typeof chunk.data === 'object' ? chunk.data : null);
          this.historyCursor = {
            cursor: (data as any)?.cursor ?? null,
            hasMore: !!(data as any)?.has_more,
            ready: true,
          };
        }
        break;
      default:
        break;
    }
  }

  private applyAcpEvent(data: any, time: number) {
    const update = data?.update;
    if (!update) return;
    switch (update.sessionUpdate) {
      case 'agent_message_chunk': {
        if (update.content?.type !== 'text') return;
        const text = update.content.text || '';
        const last = this.messages[this.messages.length - 1];
        if (last?.kind === 'agent')
          this.messages[this.messages.length - 1] = { ...last, text: last.text + text };
        else if (text.trim().length > 0)
          this.messages.push({ id: nextId(), kind: 'agent', text, time });
        break;
      }
      case 'agent_thought_chunk': {
        if (update.content?.type !== 'text') return;
        const text = update.content.text || '';
        const last = this.messages[this.messages.length - 1];
        if (last?.kind === 'thought')
          this.messages[this.messages.length - 1] = { ...last, text: last.text + text };
        else this.messages.push({ id: nextId(), kind: 'thought', text, time });
        break;
      }
      case 'tool_call':
      case 'tool_call_update': {
        this.applyToolCall(update, time);
        break;
      }
      case 'available_commands_update': {
        this.availableCommands = Array.isArray(update.availableCommands) ? update.availableCommands : [];
        break;
      }
      case 'plan': {
        if (Array.isArray(update.entries)) {
          this.plan = update.entries.map((e: any) => ({
            content: e.content ?? '',
            status: e.status ?? '',
          }));
        }
        break;
      }
      case 'usage_update': {
        this.contextUsage = {
          size: typeof update.size === 'number' ? update.size : this.contextUsage.size,
          used: typeof update.used === 'number' ? update.used : this.contextUsage.used,
        };
        break;
      }
      case 'compact_status': {
        const status = data?.update?.status;
        if (status === 'started')
          this.messages.push({ id: nextId(), kind: 'system', text: 'Starting context compaction', time });
        else if (status === 'ended')
          this.messages.push({ id: nextId(), kind: 'system', text: 'Context compaction complete', time });
        break;
      }
      case 'llm_call_retry': {
        const u = data?.update ?? {};
        const msg =
          typeof u.attempt === 'number'
            ? `Model call failed, retrying attempt ${u.attempt}: ${u.message || ''}`
            : `Model call failed, retrying: ${u.message || ''}`;
        this.messages.push({ id: nextId(), kind: 'system', text: msg, time });
        break;
      }
      default:
        break;
    }
  }

  private normalizeAskUserQuestions(rawQuestions: any, defaultMultiple = false): AskQuestion[] | null {
    if (!Array.isArray(rawQuestions)) return null;
    return rawQuestions.map((q: any) => {
      const multiple = q?.multiple ?? q?.multiSelect ?? defaultMultiple;
      return {
        custom: !!q?.custom,
        header: q?.header,
        multiSelect: !!multiple,
        question: q?.question,
        options: (Array.isArray(q?.options) ? q.options : []).map((o: any) => ({
          label: o?.label,
          description: o?.description,
        })),
      };
    });
  }

  private getAskUserQuestionRawQuestions(toolCall: any) {
    return Array.isArray(toolCall?.rawInput?.questions)
      ? toolCall.rawInput.questions
      : toolCall?._meta?.askUserQuestion?.questions;
  }

  private getAskUserQuestionDefaultMultiple(toolCall: any) {
    return !!(toolCall?.rawInput?.multiple ?? toolCall?._meta?.askUserQuestion?.multiple ?? false);
  }

  private isUserQuestionToolCall(data: any) {
    const questions = this.normalizeAskUserQuestions(
      this.getAskUserQuestionRawQuestions(data),
      this.getAskUserQuestionDefaultMultiple(data),
    );
    if (!questions) return false;

    const title = typeof data?.title === 'string' ? data.title : '';
    const kind = typeof data?.kind === 'string' ? data.kind : '';
    const normalizedTitle = title.toLowerCase().trim().replace(/[_\s]+/g, '-');
    const normalizedKind = kind.toLowerCase().trim().replace(/[_\s]+/g, '-');

    return (
      normalizedTitle === 'question'
      || normalizedTitle === 'user-question'
      || normalizedTitle.endsWith('-user-question')
      || normalizedTitle.includes('ask-user-question')
      || normalizedKind === 'user-question'
      || normalizedKind === 'ask-user-question'
      || (title === '' && kind === '')
    );
  }

  private upsertAskUserQuestionFromToolCall(toolCall: any, time: number) {
    const askId = toolCall?.toolCallId;
    const questions = this.normalizeAskUserQuestions(
      this.getAskUserQuestionRawQuestions(toolCall),
      this.getAskUserQuestionDefaultMultiple(toolCall),
    );
    if (!askId || !questions) return false;

    const askIdx = this.messages.findIndex((m) => m.kind === 'ask' && m.askId === askId);
    const toolIdx = this.messages.findIndex((m) => m.kind === 'tool' && m.toolCallId === askId);
    const nextMessage: ChatMessage = {
      id: nextId(),
      kind: 'ask',
      askId,
      status: toolCall?.status || 'pending',
      time,
      questions,
    };

    if (askIdx >= 0) {
      const ask = this.messages[askIdx];
      if (ask.kind !== 'ask') return false;
      const existingAnswers = new Map(
        ask.questions
          .filter((q) => q.answer !== undefined)
          .map((q) => [q.question, q.answer] as const),
      );
      this.messages[askIdx] = {
        ...ask,
        status: ask.status === 'completed' ? 'completed' : toolCall?.status || ask.status || 'pending',
        questions: questions.map((q) => (
          existingAnswers.has(q.question)
            ? { ...q, answer: existingAnswers.get(q.question) }
            : q
        )),
      };
      return true;
    }

    if (toolIdx >= 0) {
      this.messages[toolIdx] = nextMessage;
      return true;
    }

    this.messages.push(nextMessage);
    return true;
  }

  private applyToolCall(data: any, time: number) {
    if (this.isUserQuestionToolCall(data)) {
      this.upsertAskUserQuestionFromToolCall(data, time);
      return;
    }

    let toolIdx = -1;
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.kind === 'tool' && m.toolCallId === data.toolCallId) { toolIdx = i; break; }
    }

    const askIdx = this.messages.findIndex((m) => m.kind === 'ask' && m.askId === data.toolCallId);

    if (toolIdx === -1 && askIdx === -1 && data.sessionUpdate === 'tool_call') {
      this.messages.push({
        id: nextId(),
        kind: 'tool',
        toolCallId: data.toolCallId,
        title: data.title || 'Tool call',
        status: data.status,
        toolKind: data.kind,
        rawInput: data.rawInput,
        rawOutput: data.rawOutput,
        content: data.content,
        time,
      });
      return;
    }

    if (toolIdx >= 0) {
      const tool = this.messages[toolIdx];
      if (tool.kind === 'tool')
        this.messages[toolIdx] = {
          ...tool,
          status: data.status ?? tool.status,
          title: data.title ?? tool.title,
          toolKind: data.kind ?? tool.toolKind,
          rawInput: data.rawInput ?? tool.rawInput,
          rawOutput: data.rawOutput ?? tool.rawOutput,
          content: data.content ?? tool.content,
        };
      return;
    }

    if (askIdx >= 0 && data.status) {
      const ask = this.messages[askIdx];
      if (ask.kind === 'ask') this.messages[askIdx] = { ...ask, status: data.status };
    }
  }

  private applyAskUserQuestion(data: any, time: number) {
    this.upsertAskUserQuestionFromToolCall({ ...data?.toolCall, status: 'pending' }, time);
  }

  private applyReplyQuestion(data: any) {
    if (!data?.request_id) return;
    const idx = this.messages.findIndex((m) => m.kind === 'ask' && m.askId === data.request_id);
    if (idx < 0) return;
    const ask = this.messages[idx];
    if (ask.kind !== 'ask') return;
    let answers: Record<string, string | string[]> = {};
    try {
      answers = JSON.parse(data.answers_json);
    } catch {
      /* ignore */
    }
    this.messages[idx] = {
      ...ask,
      status: 'completed',
      questions: ask.questions.map((q) => ({ ...q, answer: answers[q.question] })),
    };
  }
}

export function decodeChunks(chunks: TaskChunkEntry[]): {
  messages: ChatMessage[];
  plan: { content: string; status: string }[];
  status: HandlerStatus;
} {
  const handler = new TaskMessageHandler();
  handler.pushChunks(chunks as RawChunk[]);
  const s = handler.finalizeCycle();
  return { messages: s.messages, plan: s.plan, status: s.status };
}
