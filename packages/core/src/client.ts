import type { ClientOptions, ListQuery, ListResult, Process, ProcessLabel, TokenSource } from './types';

export class PulseHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'PulseHttpError';
  }
}

export const resolveToken = async (source: TokenSource): Promise<string> =>
  typeof source === 'function' ? await source() : source;

export const listQueryString = (query: ListQuery): string => {
  const params = new URLSearchParams();
  const set = (key: string, value: string | number | undefined | null) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  };
  set('status', query.status);
  set('sort', query.sort);
  set('order', query.order);
  set('title', query.title);
  set('processId', query.processId);
  set('parentProcessId', query.parentProcessId);
  set('error', query.error);
  set('from', query.from);
  set('to', query.to);
  set('page', query.page);
  set('limit', query.limit);
  (query.labels ?? []).forEach((label) => {
    params.append('labelName', label.name);
    params.append('labelValue', label.value ?? '');
  });
  const encoded = params.toString();
  return encoded ? `?${encoded}` : '';
};

export interface PulseClient {
  readonly options: ClientOptions;
  listProcesses(query?: ListQuery, signal?: AbortSignal): Promise<ListResult>;
  getProcess(processId: string, opts?: { tree?: boolean; signal?: AbortSignal }): Promise<Process>;
  listLabels(search: string, signal?: AbortSignal): Promise<ProcessLabel[]>;
  /** One-time websocket ticket, optionally bound to a process. */
  issueTicket(processId?: string): Promise<string>;
  /** Builds the websocket URL according to `socketAuth`. */
  socketUrl(processId?: string): Promise<string>;
}

export const createClient = (options: ClientOptions): PulseClient => {
  const base = options.baseUrl.replace(/\/$/, '');
  const doFetch = (...args: Parameters<typeof fetch>) => (options.fetch ?? globalThis.fetch).apply(globalThis, args);

  const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const token = await resolveToken(options.getToken);
    const response = await doFetch(`${base}${path}`, {
      ...init,
      headers: { ...(init.headers as Record<string, string>), Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      let message = `Scripts Pulse request failed (${response.status})`;
      try {
        const body = (await response.json()) as { error?: { message?: string } };
        if (body.error?.message) message = body.error.message;
      } catch {
        /* keep the default message */
      }
      throw new PulseHttpError(response.status, message);
    }
    return (await response.json()) as T;
  };

  const client: PulseClient = {
    options,
    listProcesses: (query = {}, signal) => request<ListResult>(`/api/v1/processes${listQueryString(query)}`, { signal }),
    getProcess: (processId, opts = {}) =>
      request<Process>(`/api/v1/processes/${encodeURIComponent(processId)}${opts.tree ? '?tree=1' : ''}`, {
        signal: opts.signal,
      }),
    listLabels: async (search, signal) =>
      (await request<{ labels: ProcessLabel[] }>(`/api/v1/labels?q=${encodeURIComponent(search)}`, { signal })).labels ?? [],
    issueTicket: async (processId) => {
      const result = await request<{ ticket: string }>('/api/v1/ws-tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(processId ? { processId } : {}),
      });
      return result.ticket;
    },
    socketUrl: async (processId) => {
      const origin = base || (typeof location !== 'undefined' ? location.origin : '');
      const ws = origin.replace(/^http/, 'ws');
      if ((options.socketAuth ?? 'ticket') === 'token') {
        return `${ws}/ws?token=${encodeURIComponent(await resolveToken(options.getToken))}`;
      }
      return `${ws}/ws?ticket=${encodeURIComponent(await client.issueTicket(processId))}`;
    },
  };
  return client;
};
