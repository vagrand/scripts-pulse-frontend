import type { Process, ProcessLabel } from './types';

export const FINISHED_STATUSES = ['done', 'error', 'auto_done'] as const;

export const isFinished = (status: string): boolean => (FINISHED_STATUSES as readonly string[]).includes(status);

export const labelKey = (label: ProcessLabel): string => `${label.name}|${label.value ?? ''}`;

export const labelFromKey = (key: string): ProcessLabel => {
  const at = key.indexOf('|');
  return at < 0 ? { name: key, value: '' } : { name: key.slice(0, at), value: key.slice(at + 1) };
};

export const labelText = (label: ProcessLabel): string =>
  label.value == null || label.value === '' ? label.name : `${label.name}:${label.value}`;

export const sameLabel = (a: ProcessLabel, b: ProcessLabel): boolean => labelKey(a) === labelKey(b);

export const hasError = (node: Process): boolean =>
  node.status === 'error' || (node.children ?? []).some(hasError);

/** Colour class of a progress bar. Maps to the `--pulse-color-*` variables. */
export type BarTone = 'progress' | 'done' | 'error' | 'child-error' | 'auto' | 'pending';

export const barTone = (node: Process): BarTone => {
  if ((node.children ?? []).some(hasError)) return 'child-error';
  switch (node.status) {
    case 'error':
      return 'error';
    case 'done':
      return 'done';
    case 'auto_done':
      return 'auto';
    case 'pending':
      return 'pending';
    default:
      return 'progress';
  }
};

export const clampProgress = (value: unknown): number => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

/** True when the node, or any descendant, carries every one of the label keys. */
export const matchesLabels = (node: Process, keys: string[]): boolean => {
  if (keys.length === 0) return true;
  const have = new Set<string>();
  const walk = (item: Process) => {
    (item.labels ?? []).forEach((label) => have.add(labelKey(label)));
    (item.children ?? []).forEach(walk);
  };
  walk(node);
  return keys.every((key) => have.has(key));
};

/** True when the node itself has all of the labels (used for fixed scoping). */
export const nodeHasLabels = (node: Process, labels: ProcessLabel[]): boolean =>
  labels.every((want) => (node.labels ?? []).some((label) => sameLabel(label, want)));

/** Keeps only the nodes that carry the labels; children that do not are cut off. */
export const scopeTree = (node: Process, labels: ProcessLabel[]): Process | null => {
  if (labels.length === 0) return node;
  if (!nodeHasLabels(node, labels)) return null;
  return {
    ...node,
    children: (node.children ?? []).map((c) => scopeTree(c, labels)).filter((c): c is Process => c !== null),
  };
};

export const findNode = (tree: Process | undefined, processId: string): Process | undefined => {
  if (!tree) return undefined;
  if (tree.processId === processId) return tree;
  for (const child of tree.children ?? []) {
    const found = findNode(child, processId);
    if (found) return found;
  }
  return undefined;
};

/** `YYYY-MM-DD` (or a longer ISO string) to Unix seconds, start or end of that local day. */
export const dateInputToUnix = (value: string | null | undefined, endOfDay: boolean): number | undefined => {
  if (!value) return undefined;
  const day = value.slice(0, 10);
  const date = new Date(endOfDay ? `${day}T23:59:59` : `${day}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : Math.floor(date.getTime() / 1000);
};

export const formatTime = (ts: number | null | undefined, locale?: string): string =>
  ts ? new Date(ts * 1000).toLocaleString(locale) : '';
