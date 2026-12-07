import type { ProjectTask } from '@/api/types';
import { modelLabel } from '@/config';

export function formatTokens(n?: number): string {
  if (!n || n <= 0) return '0';
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1)}k`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}

export function taskDisplayName(task?: ProjectTask | null, fallback = 'Untitled task'): string {
  if (!task) return fallback;
  const summary = task.summary?.trim();
  if (summary) return summary;
  const title = task.title?.trim();
  if (title) return title;
  const content = task.content?.trim();
  if (content) return content.split('\n')[0].slice(0, 60);
  return fallback;
}

export function fromNow(unixSeconds?: number): string {
  if (!unixSeconds || unixSeconds <= 0) return '';
  const now = Date.now() / 1000;
  const diff = Math.max(0, now - unixSeconds);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} days ago`;
  if (diff < 86400 * 365) return `${Math.floor(diff / 86400 / 30)} months ago`;
  return `${Math.floor(diff / 86400 / 365)} years ago`;
}

export function formatDateTime(unixSeconds?: number): string {
  if (!unixSeconds) return '';
  const d = new Date(unixSeconds * 1000);
  const pad = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function modelDisplayName(model?: { model?: string; remark?: string }): string {
  return modelLabel(model);
}

export function taskTime(task?: ProjectTask | null): string {
  if (!task) return '';
  const done = task.completed_at;
  return fromNow(done && done > 0 ? done : task.created_at);
}
