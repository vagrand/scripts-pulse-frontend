export interface ProcessLabel {
  name: string;
  value?: string | null;
}

export interface Process {
  processId: string;
  parentProcessId?: string | null;
  status: string;
  title: string;
  actionTitle: string;
  progress: number;
  startTs: number;
  endTs?: number | null;
  errorMessage?: string | null;
  labels: ProcessLabel[];
  counters?: { total: number; pending: number; in_progress: number; done: number; error: number };
  hasSubprocesses: boolean;
  children?: Process[];
}

export interface ListResult {
  processes: Process[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export interface ListQuery {
  /** A status, or `finished` for done + error + auto_done. */
  status?: string;
  labels?: ProcessLabel[];
  sort?: 'startTs' | 'endTs' | string;
  order?: 'asc' | 'desc' | string;
  title?: string;
  processId?: string;
  parentProcessId?: string;
  error?: string;
  /** Unix seconds. */
  from?: number;
  to?: number;
  page?: number;
  limit?: number;
}

/** A static token, or a function that returns one (called before every request). */
export type TokenSource = string | (() => string | Promise<string>);

export type SocketAuth = 'ticket' | 'token';

export type ConnectionState = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface ClientOptions {
  /** Base URL of the Scripts Pulse service, e.g. `https://pulse.example.com`. Empty means same origin. */
  baseUrl: string;
  /** Read token (stored in the service database) or a function that returns it. */
  getToken: TokenSource;
  /**
   * How the websocket authenticates. `ticket` (default) asks the service for a
   * one-time ticket first, so the token never appears in a URL. `token` puts the
   * token in the query string.
   */
  socketAuth?: SocketAuth;
  /** Custom fetch, e.g. to add headers or for tests. */
  fetch?: typeof fetch;
  /** Custom WebSocket constructor, e.g. for tests or non-browser runtimes. */
  WebSocket?: typeof WebSocket;
}

export type SocketFrame =
  | { type: 'ready' }
  | { type: 'ping' }
  | { type: 'snapshot'; processes: Process[] }
  | { type: 'update'; tree?: Process; nodes?: unknown[]; ts?: number };
