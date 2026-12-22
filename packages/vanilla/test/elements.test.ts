import { describe, expect, it } from 'vitest';

import { configurePulse, definePulseElements } from '../src';
import type { PulseProcessProgress, PulseProcessesPage } from '../src';
import { FakeSocket, fakeClient, proc, tick } from '../../core/test/helpers';

definePulseElements();

describe('pulse-process-progress', () => {
  it('renders the live progress of one process and escapes the title', async () => {
    const el = document.createElement('pulse-process-progress') as PulseProcessProgress;
    el.setAttribute('process-id', 'p1');
    el.config = {
      client: fakeClient({ getProcess: async (id) => proc(id, { title: '<b>x</b>', progress: 40 }) }),
    };
    document.body.append(el);
    await tick();
    await tick();
    const html = el.shadowRoot!.innerHTML;
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).toContain('40%');
    FakeSocket.last.send({ type: 'update', tree: proc('p1', { progress: 90, status: 'done' }) });
    expect(el.shadowRoot!.innerHTML).toContain('90%');
    expect(el.shadowRoot!.innerHTML).toContain('tone-done');
    el.remove();
    expect(FakeSocket.last.closed).toBe(true);
  });

  it('shows a message for an unknown process and applies theme and messages', async () => {
    const el = document.createElement('pulse-process-progress') as PulseProcessProgress;
    el.setAttribute('process-id', 'nope');
    el.config = {
      theme: 'dark',
      messages: { processNotFound: 'Gone' },
      client: fakeClient({ getProcess: async () => Promise.reject({ status: 404 }) }),
    };
    document.body.append(el);
    await tick();
    await tick();
    expect(el.getAttribute('theme')).toBe('dark');
    expect(el.shadowRoot!.innerHTML).toContain('Gone');
    el.remove();
  });
});

describe('pulse-processes-page', () => {
  it('renders tabs, active cards and switches to history', async () => {
    configurePulse({ locale: 'en' });
    const el = document.createElement('pulse-processes-page') as PulseProcessesPage;
    el.config = { client: fakeClient() };
    document.body.append(el);
    await tick();
    FakeSocket.last.send({ type: 'snapshot', processes: [proc('a', { title: 'Import', progress: 30, labels: [{ name: 'team', value: 'x' }] })] });
    const root = el.shadowRoot!;
    expect(root.querySelectorAll('.tab')).toHaveLength(2);
    expect(root.innerHTML).toContain('Import');
    expect(root.querySelector('.chip')?.textContent).toBe('team:x');
    (root.querySelectorAll('.tab')[1] as HTMLElement).click();
    await tick();
    expect(root.querySelector('#toolbar')!.hasAttribute('hidden')).toBe(false);
    expect(root.innerHTML).toContain('No records');
    el.remove();
  });

  it('shows a configuration message without credentials', () => {
    const el = document.createElement('pulse-processes-page');
    document.body.append(el);
    expect(el.shadowRoot!.innerHTML).toContain('not configured');
    el.remove();
  });
});
