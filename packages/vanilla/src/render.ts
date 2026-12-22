import { barTone, clampProgress, labelKey, labelText, statusText } from '@scripts-pulse/core';
import type { Messages, Process, ProcessLabel } from '@scripts-pulse/core';

export const esc = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export interface RenderContext {
  messages: Messages;
  statusText?: Record<string, string>;
  showLabels: boolean;
  showPercent: boolean;
  showStatus: boolean;
  showAction: boolean;
  /** Label keys that are currently selected as filters. */
  selectedLabels: string[];
  /** Whether label chips act as buttons. */
  labelsClickable: boolean;
  openIds: Record<string, boolean>;
}

export const chip = (label: ProcessLabel, ctx: RenderContext, extra = ''): string => {
  const key = labelKey(label);
  const selected = ctx.selectedLabels.includes(key);
  const attrs = `class="chip${selected ? ' selected' : ''}" part="chip" data-key="${esc(key)}" title="${esc(labelText(label))}"`;
  return ctx.labelsClickable
    ? `<button type="button" ${attrs} data-action="${extra || 'label'}" aria-pressed="${selected}">${esc(labelText(label))}</button>`
    : `<span ${attrs}>${esc(labelText(label))}</span>`;
};

export const badge = (node: Process, ctx: RenderContext): string =>
  ctx.showStatus
    ? `<span class="badge tone-${barTone(node)}" part="badge">${esc(statusText(node.status, ctx.messages, ctx.statusText))}</span>`
    : '';

export const bar = (node: Process, flat = false): string => {
  const value = clampProgress(node.progress);
  return `<div class="bar tone-${barTone(node)}${flat ? ' flat' : ''}" part="bar" role="progressbar" aria-label="${esc(node.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><div class="bar-fill" part="bar-fill" style="--_value:${value}%"></div></div>`;
};

export const toggleButton = (node: Process, open: boolean, ctx: RenderContext, action = 'toggle'): string =>
  `<button type="button" class="toggle" part="toggle" data-action="${action}" data-id="${esc(node.processId)}" aria-expanded="${open}" aria-label="${esc(open ? ctx.messages.collapse : ctx.messages.expand)}">${open ? '▾' : '▸'}</button>`;

/** One node of an active-process tree, children included when open. */
export const renderNode = (node: Process, ctx: RenderContext): string => {
  const children = node.children ?? [];
  const open = !!ctx.openIds[node.processId];
  const value = clampProgress(node.progress);
  return `<div class="node" part="node">
    <div class="node-head">
      ${children.length ? toggleButton(node, open, ctx) : '<span class="spacer"></span>'}
      <span class="node-title" part="node-title" title="${esc(node.title)}">${esc(node.title)}</span>
      ${badge(node, ctx)}
    </div>
    ${ctx.showAction && node.actionTitle ? `<div class="action" part="action">${esc(node.actionTitle)}</div>` : ''}
    ${bar(node)}
    <div class="node-meta">
      <div class="labels">${ctx.showLabels ? (node.labels ?? []).map((l) => chip(l, ctx)).join('') : ''}</div>
      ${ctx.showPercent ? `<span class="percent" part="percent">${value}%</span>` : ''}
    </div>
    ${children.length && open ? `<div class="children">${children.map((c) => renderNode(c, ctx)).join('')}</div>` : ''}
  </div>`;
};
