import { PulseProcessProgress } from './progress';
import { PulseProcessesPage } from './page';

export { PulseProcessProgress, PulseProcessesPage };
export { configurePulse, getPulseDefaults } from './config';
export type { PulseConfig, Theme } from './config';
export { baseCss } from './styles';
export * from '@scripts-pulse/core';

export const PAGE_TAG = 'pulse-processes-page';
export const PROGRESS_TAG = 'pulse-process-progress';

/** Registers `<pulse-processes-page>` and `<pulse-process-progress>`. Safe to call twice. */
export const definePulseElements = (): void => {
  if (typeof customElements === 'undefined') return;
  if (!customElements.get(PAGE_TAG)) customElements.define(PAGE_TAG, PulseProcessesPage);
  if (!customElements.get(PROGRESS_TAG)) customElements.define(PROGRESS_TAG, PulseProcessProgress);
};

definePulseElements();
