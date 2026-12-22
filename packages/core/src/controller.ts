import { createClient } from './client';
import type { PulseClient } from './client';
import { createActiveStore } from './store';
import type { ActiveState, Store } from './store';
import type { ClientOptions, ListResult, Process, ProcessLabel } from './types';
import { dateInputToUnix, labelFromKey, labelKey, nodeHasLabels, sameLabel } from './utils';

export type PageTab = 'active' | 'history';

export interface PageOptions {
  /** Fixed labels: only processes carrying all of them are shown (e.g. `[{name:'company', value:'42'}]`). */
  scope?: ProcessLabel[];
  historyLimit?: number;
  initialTab?: PageTab;
  /** Which tabs to offer. Default both. */
  tabs?: PageTab[];
}

export interface PageState {
  tab: PageTab;
  tabs: PageTab[];
  active: ActiveState;
  activeFilter: string[];
  openIds: Record<string, boolean>;
  history: {
    rows: Process[];
    loading: boolean;
    error: boolean;
    status: string;
    sort: 'startTs' | 'endTs';
    order: 'asc' | 'desc';
    labels: ProcessLabel[];
    from: string;
    to: string;
    expanded: Record<string, Process[]>;
  };
  labelSuggestions: ProcessLabel[];
}

/**
 * Framework-agnostic state machine of the full processes page.
 * UI layers render `getState()` and call the methods.
 */
export interface PageController {
  getState(): PageState;
  subscribe(listener: () => void): () => void;
  setTab(tab: PageTab): void;
  toggleOpen(processId: string): void;
  toggleActiveFilter(key: string): void;
  setHistoryStatus(status: string): void;
  setHistoryDates(from: string, to: string): void;
  setHistorySort(sort: 'startTs' | 'endTs', order: 'asc' | 'desc'): void;
  addHistoryLabel(label: ProcessLabel): void;
  removeHistoryLabel(label: ProcessLabel): void;
  searchLabels(text: string): void;
  toggleHistoryChildren(processId: string): Promise<void>;
  reloadHistory(): void;
  destroy(): void;
}

export const createPageController = (clientOrOptions: PulseClient | ClientOptions, options: PageOptions = {}): PageController => {
  const client = 'listProcesses' in clientOrOptions ? clientOrOptions : createClient(clientOrOptions);
  const scope = options.scope ?? [];
  const tabs = options.tabs?.length ? options.tabs : (['active', 'history'] as PageTab[]);
  const limit = options.historyLimit ?? 100;
  const listeners = new Set<() => void>();

  let activeFilter: string[] = [];
  const activeStore: Store<ActiveState> = createActiveStore(client, { scope, filter: [] });
  // The active store applies the filter at creation; keep a second view for the live filter.
  let activeSource = activeStore;

  const state: PageState = {
    tab: options.initialTab && tabs.includes(options.initialTab) ? options.initialTab : tabs[0],
    tabs,
    active: activeStore.getState(),
    activeFilter,
    openIds: {},
    history: {
      rows: [],
      loading: false,
      error: false,
      status: 'finished',
      sort: 'startTs',
      order: 'desc',
      labels: [],
      from: '',
      to: '',
      expanded: {},
    },
    labelSuggestions: [],
  };
  let current = state;
  const emit = () => listeners.forEach((l) => l());
  const set = (patch: Partial<PageState>) => {
    current = { ...current, ...patch };
    emit();
  };
  const setHistory = (patch: Partial<PageState['history']>) => set({ history: { ...current.history, ...patch } });

  const rebuildActive = () => {
    unsubscribe();
    activeSource.destroy();
    activeSource = createActiveStore(client, { scope, filter: activeFilter });
    unsubscribe = activeSource.subscribe(() => set({ active: activeSource.getState() }));
    set({ active: activeSource.getState(), activeFilter });
  };
  let unsubscribe = activeSource.subscribe(() => set({ active: activeSource.getState() }));

  let historyAbort: AbortController | undefined;
  const loadHistory = () => {
    if (current.tab !== 'history') return;
    historyAbort?.abort();
    historyAbort = new AbortController();
    const h = current.history;
    setHistory({ loading: true, error: false });
    client
      .listProcesses(
        {
          status: h.status,
          labels: [...scope, ...h.labels],
          sort: h.sort,
          order: h.order,
          from: dateInputToUnix(h.from, false),
          to: dateInputToUnix(h.to, true),
          limit,
        },
        historyAbort.signal,
      )
      .then((result: ListResult) =>
        setHistory({ rows: (result.processes ?? []).filter((p) => nodeHasLabels(p, scope)), loading: false, expanded: {} }),
      )
      .catch((e: { name?: string }) => {
        if (e?.name !== 'AbortError') setHistory({ loading: false, error: true });
      });
  };

  let labelAbort: AbortController | undefined;
  let labelTimer: ReturnType<typeof setTimeout> | undefined;

  const controller: PageController = {
    getState: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setTab(tab) {
      if (!tabs.includes(tab) || tab === current.tab) return;
      set({ tab });
      if (tab === 'history') loadHistory();
    },
    toggleOpen(processId) {
      set({ openIds: { ...current.openIds, [processId]: !current.openIds[processId] } });
    },
    toggleActiveFilter(key) {
      activeFilter = activeFilter.includes(key) ? activeFilter.filter((k) => k !== key) : [...activeFilter, key];
      rebuildActive();
    },
    setHistoryStatus(status) {
      setHistory({ status });
      loadHistory();
    },
    setHistoryDates(from, to) {
      setHistory({ from, to });
      loadHistory();
    },
    setHistorySort(sort, order) {
      setHistory({ sort, order });
      loadHistory();
    },
    addHistoryLabel(label) {
      if (current.history.labels.some((l) => sameLabel(l, label))) return;
      setHistory({ labels: [...current.history.labels, label] });
      set({ labelSuggestions: [] });
      loadHistory();
    },
    removeHistoryLabel(label) {
      setHistory({ labels: current.history.labels.filter((l) => !sameLabel(l, label)) });
      loadHistory();
    },
    searchLabels(text) {
      if (labelTimer) clearTimeout(labelTimer);
      labelAbort?.abort();
      if (!text.trim()) {
        set({ labelSuggestions: [] });
        return;
      }
      labelTimer = setTimeout(() => {
        labelAbort = new AbortController();
        client
          .listLabels(text, labelAbort.signal)
          .then((labels) => set({ labelSuggestions: labels }))
          .catch(() => undefined);
      }, 250);
    },
    async toggleHistoryChildren(processId) {
      const expanded = current.history.expanded;
      if (expanded[processId]) {
        const { [processId]: _gone, ...rest } = expanded;
        setHistory({ expanded: rest });
        return;
      }
      try {
        const result = await client.listProcesses({ parentProcessId: processId, labels: scope, limit: 500 });
        setHistory({ expanded: { ...current.history.expanded, [processId]: result.processes ?? [] } });
      } catch {
        setHistory({ error: true });
      }
    },
    reloadHistory: loadHistory,
    destroy() {
      unsubscribe();
      activeSource.destroy();
      historyAbort?.abort();
      if (labelTimer) clearTimeout(labelTimer);
      labelAbort?.abort();
      listeners.clear();
    },
  };
  if (current.tab === 'history') loadHistory();
  return controller;
};

export { labelFromKey, labelKey };
