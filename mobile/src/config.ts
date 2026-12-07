import type { Image, Model, Skill } from '@/api/types';

export const DEFAULT_SKILL_IDS = [
  'MonkeyCodeOfficialPlugins/main/skills/feature-design',
  'MonkeyCodeOfficialPlugins/main/skills/project-wiki',
  'MonkeyCodeOfficialPlugins/main/skills/feature-implementer',
  'MonkeyCodeOfficialPlugins/main/skills/implementation-planner',
];

const BUILTIN_META = new Set(['monkeycode-basic', 'monkeycode-pro', 'monkeycode-ultra']);

function builtinName(model?: string): 'monkeycode-basic' | 'monkeycode-pro' | 'monkeycode-ultra' | undefined {
  const n = (model || '').toLowerCase();
  if (n.startsWith('monkeycode-basic')) return 'monkeycode-basic';
  if (n.startsWith('monkeycode-pro')) return 'monkeycode-pro';
  if (n.startsWith('monkeycode-ultra')) return 'monkeycode-ultra';
  return undefined;
}

/**
 */
export function translateBuiltinNames(text: string): string {
  return text
    .replace(/monkeycode-ultra/gi, 'Flagship model')
    .replace(/monkeycode-pro/gi, 'Pro model')
    .replace(/monkeycode-basic/gi, 'Basic model')
    .replace(/\s*\/\s*/g, ' / ');
}

/**
 */
export function modelLabel(model?: { model?: string; remark?: string } | null): string {
  if (!model) return '';
  const remark = model.remark?.trim();
  if (remark) return translateBuiltinNames(remark);
  const name = (model.model || '').toLowerCase();
  if (name.startsWith('monkeycode-basic')) {
    const nested = (model.model || '').slice('monkeycode-basic'.length).replace(/^\/+/, '');
    return nested ? `Basic model / ${nested}` : 'Basic model';
  }
  if (name.startsWith('monkeycode-pro')) {
    const nested = (model.model || '').slice('monkeycode-pro'.length).replace(/^\/+/, '');
    return nested ? `Pro model / ${nested}` : 'Pro model';
  }
  if (name.startsWith('monkeycode-ultra')) {
    const nested = (model.model || '').slice('monkeycode-ultra'.length).replace(/^\/+/, '');
    return nested ? `Flagship model / ${nested}` : 'Flagship model';
  }
  return translateBuiltinNames(model.model || '');
}

export function usableModels(models: Model[]): Model[] {
  return models.filter((m) => m.id && m.model && !m.is_hidden && !BUILTIN_META.has(m.model));
}

function planAllowsBuiltin(builtin: ReturnType<typeof builtinName>, plan?: string): boolean {
  if (builtin === 'monkeycode-pro') return plan === 'pro' || plan === 'flagship' || plan === 'ultra';
  if (builtin === 'monkeycode-ultra') return plan === 'flagship' || plan === 'ultra';
  return true;
}

function planAllowsModel(model: Model, plan?: string): boolean {
  return planAllowsBuiltin(builtinName(model.model), plan);
}

const byWeightThenName = (a: Model, b: Model) => {
  const w = (b.weight || 0) - (a.weight || 0);
  return w !== 0 ? w : (a.model || '').localeCompare(b.model || '');
};

/**
 */
export function pickDefaultModel(models: Model[], plan?: string): string {
  const planBuiltin = plan === 'pro'
    ? 'monkeycode-pro'
    : plan === 'flagship' || plan === 'ultra'
      ? 'monkeycode-ultra'
      : 'monkeycode-basic';

  const planModel = models
    .filter((m) => m.id && builtinName(m.model) === planBuiltin && planAllowsModel(m, plan))
    .sort(byWeightThenName)[0];
  if (planModel?.id) return planModel.id;

  const publicModel = models
    .filter((m) => m.id && m.owner?.type === 'public' && planAllowsModel(m, plan))
    .sort(byWeightThenName)[0];
  if (publicModel?.id) return publicModel.id;

  const usable = usableModels(models).filter((m) => planAllowsModel(m, plan));
  const pool = usable.slice().sort(byWeightThenName);
  return pool.find((m) => m.is_default)?.id || pool[0]?.id || usable[0]?.id || '';
}

export function pickDefaultImage(images: Image[]): string {
  return (
    images.find((i) => i.owner?.type === 'public' && i.remark === 'devbox')?.id ||
    images.find((i) => i.is_default)?.id ||
    images[0]?.id ||
    ''
  );
}

export interface ModelGroup {
  key: string;
  label: string;
  badge?: string;
  models: Model[];
}

/**
 */
export function groupModels(models: Model[], plan?: string): ModelGroup[] {
  const supported = models.filter((m) => m.id && m.model && !m.is_hidden);
  const builtin: ModelGroup[] = ([
    { key: 'monkeycode-basic', label: 'Basic model', badge: 'Free to use' },
    { key: 'monkeycode-pro', label: 'Pro model', badge: 'Free for Pro members' },
    { key: 'monkeycode-ultra', label: 'Flagship model', badge: 'Free for Flagship members' },
  ] as const)
    .filter((o) => planAllowsBuiltin(o.key, plan))
    .map((o) => ({ ...o, models: supported.filter((m) => builtinName(m.model) === o.key) }));

  const paid = supported.filter((m) => m.owner?.type === 'public' && !builtinName(m.model));
  const priv = supported.filter((m) => m.owner?.type === 'private' && !builtinName(m.model));

  const teamMap = new Map<string, ModelGroup>();
  supported
    .filter((m) => m.owner?.type === 'team' && !builtinName(m.model))
    .forEach((m) => {
      const name = m.owner?.name || 'Team model';
      const k = `${m.owner?.id || name}:${name}`;
      if (!teamMap.has(k)) teamMap.set(k, { key: k, label: name, models: [] });
      teamMap.get(k)!.models.push(m);
    });

  return [
    ...builtin,
    { key: 'paid', label: 'Paid model', badge: 'Costs credits', models: paid },
    { key: 'private', label: 'My models', models: priv },
    ...Array.from(teamMap.values()),
  ].filter((g) => g.models.length > 0);
}

export function skillTags(skills: Skill[]): string[] {
  const counts = new Map<string, number>();
  skills.forEach((s) => (s.tags || []).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
  const sorted = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([t]) => t);
  return ['All', ...sorted];
}

export const TASK_DEFAULTS = {
  cliName: 'opencode',
  hostId: 'public_host',
  resource: { core: 2, memory: 8 * 1024 * 1024 * 1024, life: 3 * 60 * 60 },
} as const;
