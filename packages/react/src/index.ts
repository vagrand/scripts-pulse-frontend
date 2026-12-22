import { createContext, createElement, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type { CSSProperties, ReactNode } from 'react';

import { createActiveStore, createProcessStore } from '@scripts-pulse/vanilla';
import type { ActiveOptions, ActiveState, ClientOptions, Process, ProcessState, PulseConfig, Store } from '@scripts-pulse/vanilla';

export * from '@scripts-pulse/vanilla';

const ConfigContext = createContext<PulseConfig>({});

export interface PulseProviderProps {
  /** Shared settings (baseUrl, getToken, theme, locale, …) for every Scripts Pulse component below. */
  config: PulseConfig;
  children?: ReactNode;
}

export const PulseProvider = ({ config, children }: PulseProviderProps) =>
  createElement(ConfigContext.Provider, { value: config }, children);

const shallowEqual = (a: object, b: object): boolean => {
  const ka = Object.keys(a) as (keyof typeof a)[];
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

/** Context config + own props, kept referentially stable while the values do not change. */
const useMergedConfig = (own: PulseConfig): PulseConfig => {
  const context = useContext(ConfigContext);
  const last = useRef<PulseConfig>({});
  const merged = { ...context, ...own };
  if (!shallowEqual(merged, last.current)) last.current = merged;
  return last.current;
};

type ElementProps = { className?: string; style?: CSSProperties };

const useCustomElement = (config: PulseConfig, onEvents: Record<string, ((detail: any) => void) | undefined>) => {
  const ref = useRef<HTMLElement & { config: PulseConfig }>(null);
  useEffect(() => {
    if (ref.current) ref.current.config = config;
  }, [config]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handlers = Object.entries(onEvents).map(([name, fn]) => {
      const listener = (e: Event) => fn?.((e as CustomEvent).detail);
      el.addEventListener(name, listener);
      return [name, listener] as const;
    });
    return () => handlers.forEach(([name, listener]) => el.removeEventListener(name, listener));
  });
  return ref;
};

export type ProcessesPageProps = PulseConfig & ElementProps;

/** The full page: Active / History tabs, filters, process trees. */
export const ProcessesPage = ({ className, style, ...own }: ProcessesPageProps) => {
  const config = useMergedConfig(own);
  const ref = useCustomElement(config, {});
  return createElement('pulse-processes-page', { ref, class: className, style });
};

export interface ProcessProgressProps extends PulseConfig, ElementProps {
  processId: string;
  /** Render the child processes as an expandable tree. */
  showChildren?: boolean;
  onChange?: (process: Process) => void;
  onError?: (error: { status: number }) => void;
}

/** Progress of one process, to drop in anywhere. */
export const ProcessProgress = ({ className, style, processId, showChildren, onChange, onError, ...own }: ProcessProgressProps) => {
  const config = useMergedConfig(own);
  const ref = useCustomElement(config, { 'pulse-change': onChange, 'pulse-error': onError });
  return createElement('pulse-process-progress', {
    ref,
    class: className,
    style,
    'process-id': processId,
    ...(showChildren ? { 'show-children': 'true' } : {}),
  });
};

const clientOptions = (config: PulseConfig): ClientOptions | undefined =>
  config.getToken === undefined ? undefined : { ...(config as object), baseUrl: config.baseUrl ?? '', getToken: config.getToken };

const useStore = <T,>(store: Store<T> | null, empty: T): T =>
  useSyncExternalStore(
    (cb) => (store ? store.subscribe(cb) : () => undefined),
    () => (store ? store.getState() : empty),
    () => empty,
  );

const EMPTY_PROCESS: ProcessState = { connection: 'idle', loading: false };
const EMPTY_ACTIVE: ActiveState = { connection: 'idle', error: false, processes: [] };

/** Live state of one process (headless: render it yourself). */
export const useProcess = (processId: string, own: PulseConfig = {}): ProcessState => {
  const config = useMergedConfig(own);
  const store = useMemo(() => {
    const options = config.client ?? clientOptions(config);
    return options ? createProcessStore(options as never, processId) : null;
  }, [config, processId]);
  useEffect(() => () => store?.destroy(), [store]);
  return useStore(store, EMPTY_PROCESS);
};

/** Live list of active process trees (headless). */
export const useActiveProcesses = (options: ActiveOptions = {}, own: PulseConfig = {}): ActiveState => {
  const config = useMergedConfig(own);
  const scopeKey = JSON.stringify(options);
  const store = useMemo(() => {
    const client = config.client ?? clientOptions(config);
    return client ? createActiveStore(client as never, JSON.parse(scopeKey)) : null;
  }, [config, scopeKey]);
  useEffect(() => () => store?.destroy(), [store]);
  return useStore(store, EMPTY_ACTIVE);
};
