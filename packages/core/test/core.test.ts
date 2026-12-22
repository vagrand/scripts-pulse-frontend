import { describe, expect, it, vi } from 'vitest';

import {
  barTone,
  createActiveStore,
  createClient,
  createPageController,
  createProcessStore,
  dateInputToUnix,
  listQueryString,
  matchesLabels,
  resolveMessages,
  scopeTree,
  statusText,
} from '../src';
import { FakeSocket, fakeClient, proc, tick } from './helpers';

describe('utils', () => {
  it('picks the bar tone, child errors win', () => {
    expect(barTone(proc('a', { status: 'done' }))).toBe('done');
    expect(barTone(proc('a', { children: [proc('b', { status: 'error' })] }))).toBe('child-error');
  });

  it('matches labels anywhere in the tree', () => {
    const tree = proc('a', { children: [proc('b', { labels: [{ name: 'team', value: 'x' }] })] });
    expect(matchesLabels(tree, ['team|x'])).toBe(true);
    expect(matchesLabels(tree, ['team|y'])).toBe(false);
  });

  it('scopes a tree by labels and cuts foreign children', () => {
    const company = [{ name: 'company', value: '1' }];
    const tree = proc('a', { labels: company, children: [proc('b', { labels: company }), proc('c')] });
    expect(scopeTree(tree, company)?.children?.map((c) => c.processId)).toEqual(['b']);
    expect(scopeTree(proc('z'), company)).toBeNull();
  });

  it('converts dates to unix seconds', () => {
    expect(dateInputToUnix('', false)).toBeUndefined();
    expect(dateInputToUnix('2025-01-02', true)! - dateInputToUnix('2025-01-02', false)!).toBe(86399);
  });

  it('translates statuses and allows overrides', () => {
    expect(statusText('done', resolveMessages('ru'))).toBe('Завершён');
    expect(statusText('done', resolveMessages('en'), { done: 'OK' })).toBe('OK');
    expect(resolveMessages('xx', { title: 'T' }).title).toBe('T');
  });
});

describe('client', () => {
  it('builds the list query', () => {
    expect(listQueryString({ status: 'done', labels: [{ name: 'a', value: 'b' }], limit: 5 })).toBe(
      '?status=done&limit=5&labelName=a&labelValue=b',
    );
    expect(listQueryString({})).toBe('');
  });

  it('sends the bearer token (function source) and reports API errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ processes: [] }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: 'nope' } }), { status: 401 }));
    const client = createClient({ baseUrl: 'http://h/', getToken: async () => 'secret', fetch: fetchMock });
    await client.listProcesses({ status: 'done' });
    expect(fetchMock.mock.calls[0][0]).toBe('http://h/api/v1/processes?status=done');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer secret');
    await expect(client.getProcess('p')).rejects.toMatchObject({ status: 401, message: 'nope' });
  });

  it('uses a ticket for the socket by default and the token on request', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ticket: 'tk' }), { status: 200 }));
    const byTicket = createClient({ baseUrl: 'https://h', getToken: 's', fetch: fetchMock as never });
    expect(await byTicket.socketUrl('p1')).toBe('wss://h/ws?ticket=tk');
    expect(JSON.parse((fetchMock.mock.calls[0] as any)[1].body)).toEqual({ processId: 'p1' });
    const byToken = createClient({ baseUrl: 'http://h', getToken: 's', socketAuth: 'token' });
    expect(await byToken.socketUrl()).toBe('ws://h/ws?token=s');
  });
});

describe('stores', () => {
  it('keeps active processes live and drops finished ones', async () => {
    const store = createActiveStore(fakeClient());
    await tick();
    FakeSocket.last.send({ type: 'snapshot', processes: [proc('a'), proc('b', { status: 'done' })] });
    expect(store.getState().processes.map((p) => p.processId)).toEqual(['a']);
    FakeSocket.last.send({ type: 'update', tree: proc('a', { status: 'done' }) });
    expect(store.getState().processes).toEqual([]);
    store.destroy();
    expect(FakeSocket.last.closed).toBe(true);
  });

  it('tracks one process inside a tree', async () => {
    const store = createProcessStore(fakeClient(), 'child');
    await tick();
    expect(store.getState().process?.processId).toBe('child');
    FakeSocket.last.send({ type: 'update', tree: proc('root', { children: [proc('child', { progress: 50 })] }) });
    expect(store.getState().process?.progress).toBe(50);
    store.destroy();
  });

  it('reports a missing process', async () => {
    const client = fakeClient({ getProcess: async () => Promise.reject({ status: 404 }) });
    const store = createProcessStore(client, 'nope');
    await tick();
    expect(store.getState().errorStatus).toBe(404);
    store.destroy();
  });
});

describe('page controller', () => {
  it('loads history with filters and scope when the tab opens', async () => {
    const listProcesses = vi.fn(async (_query?: unknown) => ({
      processes: [proc('h', { status: 'done', labels: [{ name: 'company', value: '1' }] })],
      pagination: { page: 1, limit: 100, total: 1, totalPages: 1 },
    }));
    const c = createPageController(fakeClient({ listProcesses }), { scope: [{ name: 'company', value: '1' }] });
    c.setTab('history');
    c.addHistoryLabel({ name: 'team', value: 'a' });
    await tick();
    const last = listProcesses.mock.calls[listProcesses.mock.calls.length - 1][0] as any;
    expect(last.labels).toEqual([{ name: 'company', value: '1' }, { name: 'team', value: 'a' }]);
    expect(last.status).toBe('finished');
    expect(c.getState().history.rows).toHaveLength(1);
    c.destroy();
  });

  it('filters active processes by label', async () => {
    const c = createPageController(fakeClient());
    await tick();
    FakeSocket.last.send({ type: 'snapshot', processes: [proc('a', { labels: [{ name: 't', value: '1' }] }), proc('b')] });
    expect(c.getState().active.processes).toHaveLength(2);
    c.toggleActiveFilter('t|1');
    await tick();
    FakeSocket.last.send({ type: 'snapshot', processes: [proc('a', { labels: [{ name: 't', value: '1' }] }), proc('b')] });
    expect(c.getState().active.processes.map((p) => p.processId)).toEqual(['a']);
    c.destroy();
  });
});
