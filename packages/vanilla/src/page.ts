import { createPageController, formatTime, labelKey, labelText } from '@scripts-pulse/core';
import type { PageController, PageState, Process } from '@scripts-pulse/core';

import { PulseElement } from './element';
import { badge, bar, chip, esc, renderNode, toggleButton } from './render';
import type { RenderContext } from './render';

const STATUSES = ['finished', 'done', 'error', 'auto_done'];

/**
 * `<pulse-processes-page>` — the full page: Active / History tabs, label and
 * date filters, expandable process trees.
 *
 * Attributes: base-url, token, theme, locale, title-text, show-labels, show-percent,
 * show-status, show-action. Everything else goes through the `config` property.
 */
export class PulseProcessesPage extends PulseElement {
  private controller: PageController | null = null;
  private unsubscribe: (() => void) | null = null;
  private built = false;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  protected start(): void {
    if (!this.client) {
      this.app.innerHTML = `<div class="alert" part="alert">${esc(this.messages.notConfigured)}</div>`;
      return;
    }
    this.built = false;
    this.controller = createPageController(this.client, {
      scope: this.cfg.scope,
      tabs: this.cfg.tabs,
      initialTab: this.cfg.initialTab,
      historyLimit: this.cfg.historyLimit,
    });
    this.unsubscribe = this.controller.subscribe(() => this.update());
    this.build();
    this.update();
  }

  protected stop(): void {
    this.unsubscribe?.();
    this.controller?.destroy();
    this.controller = null;
    this.unsubscribe = null;
    this.built = false;
    clearTimeout(this.searchTimer);
  }

  private time(ts: number | null | undefined): string {
    if (!ts) return '';
    return this.cfg.formatTime ? this.cfg.formatTime(ts) : formatTime(ts, this.cfg.locale);
  }

  /** Static shell: inputs live here so they keep focus while the data re-renders. */
  private build(): void {
    const m = this.messages;
    const title = this.cfg.title === false ? '' : (this.cfg.title ?? m.title);
    this.app.innerHTML = `<div class="page" part="page">
      ${title ? `<h2 class="title" part="title">${esc(title)}</h2>` : ''}
      <div class="tabs" part="tabs" role="tablist" id="tabs"></div>
      <div id="toolbar" class="toolbar" part="toolbar" hidden>
        <div class="search">
          <input id="search" class="input" part="input" type="search" autocomplete="off" placeholder="${esc(m.labelSearch)}" />
          <div id="suggestions" class="suggestions" hidden></div>
        </div>
        <label>${esc(m.statusFilter)}
          <select id="status" class="input" part="input">${STATUSES.map((s) => `<option value="${s}">${esc(s === 'finished' ? m.statusFinished : (this.cfg.statusText?.[s] ?? this.statusLabel(s)))}</option>`).join('')}</select>
        </label>
        <label>${esc(m.from)} <input id="from" class="input" part="input" type="date" /></label>
        <label>${esc(m.to)} <input id="to" class="input" part="input" type="date" /></label>
      </div>
      <div id="chips" class="chips" part="chips"></div>
      <div id="content"></div>
    </div>`;
    const q = <T extends HTMLElement>(id: string) => this.root.getElementById(id) as T;
    const search = q<HTMLInputElement>('search');
    search.addEventListener('input', () => this.controller?.searchLabels(search.value));
    q<HTMLSelectElement>('status').addEventListener('change', (e) => this.controller?.setHistoryStatus((e.target as HTMLSelectElement).value));
    const dates = () => this.controller?.setHistoryDates(q<HTMLInputElement>('from').value, q<HTMLInputElement>('to').value);
    q('from').addEventListener('change', dates);
    q('to').addEventListener('change', dates);
    this.app.addEventListener('click', (event) => this.onClick(event));
    this.built = true;
  }

  private statusLabel(status: string): string {
    const m = this.messages;
    return { done: m.statusDone, error: m.statusError, auto_done: m.statusAutoDone }[status] ?? status;
  }

  private onClick(event: Event): void {
    const c = this.controller;
    if (!c) return;
    const el = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!el) return;
    const id = el.dataset.id as string;
    const key = el.dataset.key as string;
    const state = c.getState();
    switch (el.dataset.action) {
      case 'tab':
        c.setTab(el.dataset.tab as 'active' | 'history');
        break;
      case 'toggle':
        c.toggleOpen(id);
        break;
      case 'label':
        if (state.tab === 'active') c.toggleActiveFilter(key);
        else c.addHistoryLabel(this.labelByKey(key));
        break;
      case 'suggest':
        c.addHistoryLabel(this.labelByKey(key));
        (this.root.getElementById('search') as HTMLInputElement).value = '';
        break;
      case 'remove-label':
        c.removeHistoryLabel(this.labelByKey(key));
        break;
      case 'history-toggle':
        void c.toggleHistoryChildren(id);
        break;
      case 'sort': {
        const field = el.dataset.field as 'startTs' | 'endTs';
        const h = state.history;
        c.setHistorySort(field, h.sort === field && h.order === 'desc' ? 'asc' : 'desc');
        break;
      }
    }
  }

  private labelByKey(key: string) {
    const at = key.indexOf('|');
    return at < 0 ? { name: key, value: '' } : { name: key.slice(0, at), value: key.slice(at + 1) };
  }

  private update(): void {
    if (!this.controller || !this.built) return;
    const s = this.controller.getState();
    const m = this.messages;
    const q = <T extends HTMLElement>(id: string) => this.root.getElementById(id) as T;

    const tabLabels = { active: m.tabActive, history: m.tabHistory };
    q('tabs').hidden = s.tabs.length < 2;
    q('tabs').innerHTML = s.tabs
      .map((t) => `<button type="button" class="tab" part="tab" role="tab" aria-selected="${s.tab === t}" data-action="tab" data-tab="${t}">${esc(tabLabels[t])}</button>`)
      .join('');

    q('toolbar').hidden = s.tab !== 'history';
    const selectedKeys = s.tab === 'active' ? s.activeFilter : s.history.labels.map(labelKey);
    const ctx: RenderContext = this.context(selectedKeys, true, s.openIds);

    const sug = q('suggestions');
    sug.hidden = s.labelSuggestions.length === 0 || s.tab !== 'history';
    sug.innerHTML = s.labelSuggestions
      .map((l) => `<button type="button" class="suggestion" data-action="suggest" data-key="${esc(labelKey(l))}">${esc(labelText(l))}</button>`)
      .join('');

    const chipsEl = q('chips');
    if (s.tab === 'active') {
      chipsEl.innerHTML = s.activeFilter.length
        ? `<span>${esc(m.labelsFilter)}</span>${s.activeFilter.map((k) => chip(this.labelByKey(k), ctx)).join('')}`
        : '';
    } else {
      chipsEl.innerHTML = s.history.labels
        .map((l) => `<button type="button" class="chip selected" part="chip" data-action="remove-label" data-key="${esc(labelKey(l))}" aria-label="${esc(m.removeFilter)} ${esc(labelText(l))}">${esc(labelText(l))} ✕</button>`)
        .join('');
    }

    const status = q<HTMLSelectElement>('status');
    if (status.value !== s.history.status) status.value = s.history.status;
    q('content').innerHTML = s.tab === 'active' ? this.activeHtml(s, ctx) : this.historyHtml(s, ctx);
  }

  private activeHtml(s: PageState, ctx: RenderContext): string {
    const m = this.messages;
    if (s.active.error && s.active.processes.length === 0) return `<div class="alert" part="alert">${esc(m.socketError)}</div>`;
    if (s.active.processes.length === 0) return `<div class="empty" part="empty">${esc(m.noActive)}</div>`;
    return `<div class="cards">${s.active.processes.map((n) => `<div class="card" part="card">${renderNode(n, ctx)}</div>`).join('')}</div>`;
  }

  private historyHtml(s: PageState, ctx: RenderContext): string {
    const m = this.messages;
    const h = s.history;
    if (h.error) return `<div class="alert" part="alert">${esc(m.historyError)}</div>`;
    const arrow = (field: string) => (h.sort === field ? (h.order === 'desc' ? ' ↓' : ' ↑') : '');
    const head = `<div class="row head" part="row">
      <button type="button" class="sort" data-action="sort" data-field="startTs">${esc(m.columnStart)}${arrow('startTs')}</button>
      <button type="button" class="sort" data-action="sort" data-field="endTs">${esc(m.columnEnd)}${arrow('endTs')}</button>
      <span>${esc(m.columnProcess)}</span><span>${esc(m.columnStatus)}</span><span>${esc(m.columnLabels)}</span></div>`;
    const body = h.rows.length
      ? h.rows.map((row) => this.historyRow(row, s, ctx)).join('')
      : `<div class="empty" part="empty">${esc(h.loading ? m.loading : m.noHistory)}</div>`;
    return `<div class="table" part="table">${head}${body}</div>`;
  }

  private historyRow(row: Process, s: PageState, ctx: RenderContext): string {
    const children = s.history.expanded[row.processId];
    return `<div class="row" part="row">
      <span>${esc(this.time(row.startTs))}</span><span>${esc(this.time(row.endTs))}</span>
      <span class="cell-title">${row.hasSubprocesses ? toggleButton(row, !!children, ctx, 'history-toggle') : '<span class="spacer"></span>'}<span class="node-title" title="${esc(row.title)}">${esc(row.title)}</span></span>
      <span>${badge(row, ctx)}</span>
      <span class="labels">${ctx.showLabels ? (row.labels ?? []).map((l) => chip(l, ctx)).join('') : ''}</span>
    </div>${children ? `<div class="sub">${this.historyChildren(children, s, ctx)}</div>` : ''}`;
  }

  private historyChildren(children: Process[], s: PageState, ctx: RenderContext): string {
    return children
      .map((child) => {
        const nested = s.history.expanded[child.processId];
        return `<div class="sub-item"><div class="sub-head">${child.hasSubprocesses ? toggleButton(child, !!nested, ctx, 'history-toggle') : '<span class="spacer"></span>'}<span class="node-title">${esc(child.title)}</span>${badge(child, ctx)}${ctx.showPercent ? `<span class="percent">${Math.round(child.progress)}%</span>` : ''}</div>${bar(child)}${
          ctx.showLabels && child.labels?.length ? `<div class="labels">${child.labels.map((l) => chip(l, ctx)).join('')}</div>` : ''
        }${nested ? `<div class="sub">${this.historyChildren(nested, s, ctx)}</div>` : ''}</div>`;
      })
      .join('');
  }
}
