import { createClient } from '@scripts-pulse/core';
import type { PulseClient } from '@scripts-pulse/core';
import { resolveMessages } from '@scripts-pulse/core';
import type { Messages } from '@scripts-pulse/core';

import { getPulseDefaults } from './config';
import type { PulseConfig } from './config';
import type { RenderContext } from './render';
import { baseCss } from './styles';

const bool = (value: string | null, fallback: boolean | undefined): boolean | undefined =>
  value === null ? fallback : value !== 'false' && value !== '0';

/**
 * Shared base of the Scripts Pulse elements: shadow root, configuration
 * (global defaults < attributes < `config` property) and lifecycle.
 */
export abstract class PulseElement extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['base-url', 'token', 'theme', 'locale', 'process-id', 'show-labels', 'show-percent', 'show-status', 'show-action', 'title-text'];
  }

  protected readonly root: ShadowRoot;
  private _config: PulseConfig = {};
  private _pending = false;
  private reflecting = false;
  protected cfg!: PulseConfig;
  protected client: PulseClient | null = null;
  protected messages!: Messages;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
  }

  get config(): PulseConfig {
    return this._config;
  }
  set config(value: PulseConfig) {
    this._config = value ?? {};
    this.schedule();
  }

  connectedCallback(): void {
    this.restart();
  }
  disconnectedCallback(): void {
    this.stop();
  }
  attributeChangedCallback(): void {
    if (this.isConnected && !this.reflecting) this.schedule();
  }

  /** Coalesces several attribute / property changes into one restart. */
  private schedule(): void {
    if (!this.isConnected || this._pending) return;
    this._pending = true;
    queueMicrotask(() => {
      this._pending = false;
      if (this.isConnected) this.restart();
    });
  }

  private restart(): void {
    this.stop();
    const a = (name: string) => this.getAttribute(name);
    const attrs: PulseConfig = {};
    if (a('base-url') !== null) attrs.baseUrl = a('base-url') as string;
    if (a('token') !== null) attrs.getToken = a('token') as string;
    if (a('theme')) attrs.theme = a('theme') as PulseConfig['theme'];
    if (a('locale')) attrs.locale = a('locale') as string;
    if (a('title-text') !== null) attrs.title = a('title-text') as string;
    const showLabels = bool(a('show-labels'), undefined);
    if (showLabels !== undefined) attrs.showLabels = showLabels;
    const showPercent = bool(a('show-percent'), undefined);
    if (showPercent !== undefined) attrs.showPercent = showPercent;
    const showStatus = bool(a('show-status'), undefined);
    if (showStatus !== undefined) attrs.showStatus = showStatus;
    const showAction = bool(a('show-action'), undefined);
    if (showAction !== undefined) attrs.showAction = showAction;
    this.cfg = { ...getPulseDefaults(), ...attrs, ...this._config };
    this.messages = resolveMessages(this.cfg.locale, this.cfg.messages);
    const theme = this.cfg.theme ?? 'light';
    if (this.getAttribute('theme') !== theme) {
      this.reflecting = true;
      this.setAttribute('theme', theme);
      this.reflecting = false;
    }
    this.root.innerHTML = `<style>${baseCss}</style>${this.cfg.css ? `<style>${this.cfg.css}</style>` : ''}<div id="app"></div>`;
    this.client = this.cfg.client ?? (this.cfg.getToken !== undefined ? createClient({ ...(this.cfg as object), baseUrl: this.cfg.baseUrl ?? '', getToken: this.cfg.getToken }) : null);
    this.start();
  }

  protected get app(): HTMLElement {
    return this.root.getElementById('app') as HTMLElement;
  }

  protected context(selectedLabels: string[], labelsClickable: boolean, openIds: Record<string, boolean>): RenderContext {
    return {
      messages: this.messages,
      statusText: this.cfg.statusText,
      showLabels: this.cfg.showLabels ?? true,
      showPercent: this.cfg.showPercent ?? true,
      showStatus: this.cfg.showStatus ?? true,
      showAction: this.cfg.showAction ?? true,
      selectedLabels,
      labelsClickable,
      openIds,
    };
  }

  protected abstract start(): void;
  protected abstract stop(): void;
}
