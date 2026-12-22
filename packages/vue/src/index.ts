import { defineComponent, h, inject, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { App, InjectionKey, PropType, Ref, ShallowRef } from 'vue';

import { createActiveStore, createProcessStore } from '@scripts-pulse/vanilla';
import type { ActiveOptions, ActiveState, ClientOptions, Process, ProcessState, PulseConfig, Store } from '@scripts-pulse/vanilla';

export * from '@scripts-pulse/vanilla';

const CONFIG_KEY: InjectionKey<PulseConfig> = Symbol('scripts-pulse-config');

/** `app.use(PulsePlugin, { baseUrl, getToken, theme, … })` — shared settings for all components. */
export const PulsePlugin = {
  install(app: App, config: PulseConfig = {}) {
    app.provide(CONFIG_KEY, config);
  },
};

const sharedConfig = (): PulseConfig => inject(CONFIG_KEY, {} as PulseConfig);

const configProps = {
  baseUrl: String,
  getToken: [String, Function] as PropType<PulseConfig['getToken']>,
  theme: String as PropType<PulseConfig['theme']>,
  locale: String,
  messages: Object as PropType<PulseConfig['messages']>,
  statusText: Object as PropType<PulseConfig['statusText']>,
  formatTime: Function as PropType<PulseConfig['formatTime']>,
  css: String,
  scope: Array as PropType<PulseConfig['scope']>,
  showLabels: { type: Boolean, default: undefined },
  showPercent: { type: Boolean, default: undefined },
  showStatus: { type: Boolean, default: undefined },
  showAction: { type: Boolean, default: undefined },
  config: Object as PropType<PulseConfig>,
};

/** Defined props win over the plugin's shared config; `config` is applied last. */
const mergeConfig = (shared: PulseConfig, props: Record<string, unknown>): PulseConfig => {
  const own: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (key !== 'config' && key !== 'processId' && key !== 'showChildren' && value !== undefined) own[key] = value;
  }
  return { ...shared, ...own, ...((props.config as PulseConfig) ?? {}) };
};

const useElementConfig = (props: Record<string, unknown>) => {
  const shared = sharedConfig();
  const el = ref<(HTMLElement & { config: PulseConfig }) | null>(null);
  const apply = () => {
    if (el.value) el.value.config = mergeConfig(shared, props);
  };
  onMounted(apply);
  watch(() => ({ ...props }), apply, { deep: false });
  return el;
};

/** The full page: Active / History tabs, filters, process trees. */
export const ProcessesPage = defineComponent({
  name: 'ProcessesPage',
  props: {
    ...configProps,
    tabs: Array as PropType<PulseConfig['tabs']>,
    initialTab: String as PropType<PulseConfig['initialTab']>,
    historyLimit: Number,
    title: [String, Boolean] as PropType<PulseConfig['title']>,
  },
  setup(props) {
    const el = useElementConfig(props);
    return () => h('pulse-processes-page', { ref: el });
  },
});

/** Progress of one process, to drop in anywhere. */
export const ProcessProgress = defineComponent({
  name: 'ProcessProgress',
  props: {
    ...configProps,
    processId: { type: String, required: true },
    showChildren: Boolean,
  },
  emits: ['change', 'error'],
  setup(props, { emit }) {
    const el = useElementConfig(props);
    const onChange = (e: Event) => emit('change', (e as CustomEvent<Process>).detail);
    const onError = (e: Event) => emit('error', (e as CustomEvent).detail);
    return () =>
      h('pulse-process-progress', {
        ref: el,
        'process-id': props.processId,
        ...(props.showChildren ? { 'show-children': 'true' } : {}),
        'onPulse-change': onChange,
        'onPulse-error': onError,
      });
  },
});

const clientOptions = (config: PulseConfig): ClientOptions | undefined =>
  config.getToken === undefined ? undefined : { ...(config as object), baseUrl: config.baseUrl ?? '', getToken: config.getToken };

const bind = <T>(store: Store<T> | null, empty: T): ShallowRef<T> => {
  const state = shallowRef(store ? store.getState() : empty) as ShallowRef<T>;
  const off = store?.subscribe(() => (state.value = store.getState()));
  onBeforeUnmount(() => {
    off?.();
    store?.destroy();
  });
  return state;
};

/** Live state of one process (headless: render it yourself). Call inside `setup()`. */
export const useProcess = (processId: string, own: PulseConfig = {}): Readonly<Ref<ProcessState>> => {
  const config = { ...sharedConfig(), ...own };
  const options = config.client ?? clientOptions(config);
  return bind(options ? createProcessStore(options as never, processId) : null, { connection: 'idle', loading: false });
};

/** Live list of active process trees (headless). Call inside `setup()`. */
export const useActiveProcesses = (options: ActiveOptions = {}, own: PulseConfig = {}): Readonly<Ref<ActiveState>> => {
  const config = { ...sharedConfig(), ...own };
  const client = config.client ?? clientOptions(config);
  return bind(client ? createActiveStore(client as never, options) : null, { connection: 'idle', error: false, processes: [] });
};
