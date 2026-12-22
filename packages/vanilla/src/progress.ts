import { clampProgress, createProcessStore } from '@scripts-pulse/core';
import type { Process, ProcessState, Store } from '@scripts-pulse/core';

import { PulseElement } from './element';
import { badge, bar, esc, renderNode } from './render';

/**
 * `<pulse-process-progress process-id="…">` — live progress of one process.
 *
 * Attributes: process-id, show-children, show-status, show-percent, show-action,
 * show-labels (false hides), base-url, token, theme, locale.
 * Events: `pulse-change` (detail: Process), `pulse-error` (detail: { status }).
 */
export class PulseProcessProgress extends PulseElement {
  static override get observedAttributes(): string[] {
    return [...PulseElement.observedAttributes, 'show-children'];
  }

  private store: Store<ProcessState> | null = null;
  private unsubscribe: (() => void) | null = null;
  private openIds: Record<string, boolean> = {};
  private lastKey = '';

  protected start(): void {
    const id = this.getAttribute('process-id');
    if (!this.client || !id) {
      this.app.innerHTML = `<div class="alert" part="alert">${esc(this.messages.notConfigured)}</div>`;
      return;
    }
    this.lastKey = '';
    this.store = createProcessStore(this.client, id);
    this.unsubscribe = this.store.subscribe(() => this.render());
    this.render();
    this.app.addEventListener('click', this.onClick);
  }

  protected stop(): void {
    this.unsubscribe?.();
    this.store?.destroy();
    this.store = null;
    this.unsubscribe = null;
    this.app?.removeEventListener('click', this.onClick);
  }

  private onClick = (event: Event): void => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action="toggle"]');
    if (!target) return;
    const id = target.dataset.id as string;
    this.openIds = { ...this.openIds, [id]: !this.openIds[id] };
    this.render();
  };

  private render(): void {
    if (!this.store) return;
    const state = this.store.getState();
    const { process, loading, errorStatus } = state;
    if (!process) {
      this.app.innerHTML = errorStatus
        ? `<div class="alert" part="alert">${esc(errorStatus === 404 ? this.messages.processNotFound : this.messages.connectionError)}</div>`
        : `<div class="loading" part="loading">${loading ? esc(this.messages.loading) : ''}</div>`;
      if (errorStatus) this.dispatchEvent(new CustomEvent('pulse-error', { detail: { status: errorStatus } }));
      return;
    }
    const key = JSON.stringify([process, this.openIds, state.connection === 'reconnecting']);
    if (key === this.lastKey) return;
    this.lastKey = key;
    const ctx = this.context([], false, this.openIds);
    const showChildren = this.getAttribute('show-children') !== null && this.getAttribute('show-children') !== 'false';
    this.app.innerHTML = showChildren ? `<div class="single" part="root">${renderNode(process, ctx)}</div>` : `<div class="single" part="root">${this.simple(process, ctx)}</div>`;
    this.dispatchEvent(new CustomEvent('pulse-change', { detail: process }));
  }

  private simple(process: Process, ctx: ReturnType<PulseElement['context']>): string {
    return `<div class="node-head"><span class="node-title" part="node-title" title="${esc(process.title)}">${esc(process.title)}</span>${badge(process, ctx)}${
      ctx.showPercent ? `<span class="percent" part="percent">${clampProgress(process.progress)}%</span>` : ''
    }</div>${ctx.showAction && process.actionTitle ? `<div class="action" part="action" style="margin-left:0">${esc(process.actionTitle)}</div>` : ''}${bar(process, true)}`;
  }
}

