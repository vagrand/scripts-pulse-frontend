import { createClient } from './client';
import type { PulseClient } from './client';
import { connectLive } from './live';
import type { Live } from './live';
import type { ClientOptions, ConnectionState, Process, ProcessLabel } from './types';
import { findNode, isFinished, matchesLabels, scopeTree } from './utils';

/** Minimal observable store; works with React `useSyncExternalStore` and Vue refs. */
export interface Store<T> {
  getState(): T;
  subscribe(listener: () => void): () => void;
  /** Stops the socket and drops listeners. */
  destroy(): void;
}

const makeStore = <T>(initial: T, onDestroy: () => void) => {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    store: {
      getState: () => state,
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      destroy() {
        onDestroy();
        listeners.clear();
      },
    } as Store<T>,
    set(next: T) {
      state = next;
      listeners.forEach((l) => l());
    },
  };
};

export interface ActiveState {
  connection: ConnectionState;
  error: boolean;
  /** Active (not finished) root processes, sorted by start time, newest first. */
  processes: Process[];
}

export interface ActiveOptions {
  /** Only processes (and children) that carry all of these labels. */
  scope?: ProcessLabel[];
  /** Label keys (`name|value`) that a root tree must contain. */
  filter?: string[];
}

/** Live list of active process trees. */
export const createActiveStore = (clientOrOptions: PulseClient | ClientOptions, opts: ActiveOptions = {}): Store<ActiveState> => {
  const client = 'listProcesses' in clientOrOptions ? clientOrOptions : createClient(clientOrOptions);
  let byId: Record<string, Process> = {};
  let connection: ConnectionState = 'idle';
  let error = false;
  let live: Live | undefined;

  const view = (): ActiveState => ({
    connection,
    error,
    processes: Object.values(byId)
      .map((node) => scopeTree(node, opts.scope ?? []))
      .filter((node): node is Process => node !== null)
      .filter((node) => matchesLabels(node, opts.filter ?? []))
      .sort((a, b) => b.startTs - a.startTs),
  });

  const holder = makeStore<ActiveState>(view(), () => live?.close());
  const publish = () => holder.set(view());

  const keep = (node: Process | undefined) => {
    if (!node?.processId) return;
    if (isFinished(node.status)) {
      const { [node.processId]: _removed, ...rest } = byId;
      byId = rest;
    } else byId = { ...byId, [node.processId]: node };
  };

  live = connectLive(client, {
    onSnapshot: (processes) => {
      byId = {};
      processes.forEach(keep);
      publish();
    },
    onUpdate: (tree) => {
      keep(tree);
      publish();
    },
    onState: (state) => {
      connection = state;
      error = state === 'reconnecting';
      publish();
    },
  });
  return holder.store;
};

export interface ProcessState {
  connection: ConnectionState;
  loading: boolean;
  /** HTTP status of a failed load (404 = not found), otherwise undefined. */
  errorStatus?: number;
  process?: Process;
}

/** Live state of one process (with its subtree). */
export const createProcessStore = (clientOrOptions: PulseClient | ClientOptions, processId: string): Store<ProcessState> => {
  const client = 'listProcesses' in clientOrOptions ? clientOrOptions : createClient(clientOrOptions);
  let state: ProcessState = { connection: 'idle', loading: true };
  const holder = makeStore<ProcessState>(state, () => {
    live?.close();
    controller.abort();
  });
  const patch = (next: Partial<ProcessState>) => {
    state = { ...state, ...next };
    holder.set(state);
  };
  const controller = new AbortController();

  client
    .getProcess(processId, { tree: true, signal: controller.signal })
    .then((process) => patch({ process, loading: false, errorStatus: undefined }))
    .catch((e: { status?: number; name?: string }) => {
      if (e?.name !== 'AbortError') patch({ loading: false, errorStatus: e?.status ?? 0 });
    });

  const live = connectLive(client, {
    processId,
    onSnapshot: (processes) => {
      const found = processes.map((tree) => findNode(tree, processId)).find(Boolean);
      if (found) patch({ process: found, loading: false, errorStatus: undefined });
    },
    onUpdate: (tree) => {
      const found = findNode(tree, processId);
      if (found) patch({ process: found, loading: false, errorStatus: undefined });
    },
    onState: (connection) => patch({ connection }),
  });
  return holder.store;
};
