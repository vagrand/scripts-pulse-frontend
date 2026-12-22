import type { ClientOptions, Messages, PageTab, ProcessLabel, PulseClient } from '@scripts-pulse/core';

export type Theme = 'light' | 'dark' | 'auto';

export interface PulseConfig extends Partial<ClientOptions> {
  /** Use a ready-made client instead of baseUrl + getToken. */
  client?: PulseClient;
  /** `light` (default), `dark`, or `auto` (follows the OS setting). */
  theme?: Theme;
  /** Built-in locale: `en` (default) or `ru`. */
  locale?: string;
  /** Override any text. */
  messages?: Partial<Messages>;
  /** Override status captions, e.g. `{ in_progress: 'Running' }`. */
  statusText?: Record<string, string>;
  /** Format Unix-second timestamps. Default: `toLocaleString(locale)`. */
  formatTime?: (ts: number) => string;
  /** Extra CSS appended to the component's shadow root. */
  css?: string;
  /** Fixed labels; only processes carrying all of them are shown. */
  scope?: ProcessLabel[];
  /** Full page: tabs to offer and the one that opens first. */
  tabs?: PageTab[];
  initialTab?: PageTab;
  historyLimit?: number;
  /** Full page: heading text; `false` hides it. */
  title?: string | false;
  /** Show label chips. Default true. */
  showLabels?: boolean;
  /** Show the percentage. Default true. */
  showPercent?: boolean;
  /** Show the status badge. Default true. */
  showStatus?: boolean;
  /** Show the process action text under the title. Default true. */
  showAction?: boolean;
}

let defaults: PulseConfig = {};

/** Sets defaults for every Scripts Pulse element on the page. Call once at start-up. */
export const configurePulse = (config: PulseConfig): void => {
  defaults = { ...defaults, ...config };
};

export const getPulseDefaults = (): PulseConfig => defaults;
