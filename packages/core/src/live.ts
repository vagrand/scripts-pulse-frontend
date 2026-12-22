import type { PulseClient } from './client';
import type { ConnectionState, Process, SocketFrame } from './types';

export interface LiveOptions {
  /** Subscribe to one process tree only. */
  processId?: string;
  onSnapshot: (processes: Process[]) => void;
  onUpdate: (tree: Process) => void;
  onState?: (state: ConnectionState, error?: unknown) => void;
  /** First reconnect delay, doubled up to `maxDelay`. Default 1000 ms. */
  minDelay?: number;
  maxDelay?: number;
}

export interface Live {
  close(): void;
}

/**
 * Keeps a websocket open: asks for a fresh ticket on every (re)connect and
 * reconnects with exponential backoff. The server re-sends a snapshot after
 * each connect, so state recovers on its own.
 */
export const connectLive = (client: PulseClient, opts: LiveOptions): Live => {
  const Socket = client.options.WebSocket ?? globalThis.WebSocket;
  const minDelay = opts.minDelay ?? 1000;
  const maxDelay = opts.maxDelay ?? 15000;
  let socket: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  let attempt = 0;

  const schedule = (error?: unknown) => {
    if (closed) return;
    opts.onState?.('reconnecting', error);
    const delay = Math.min(maxDelay, minDelay * 2 ** attempt);
    attempt += 1;
    timer = setTimeout(open, delay);
  };

  const open = async () => {
    if (closed) return;
    opts.onState?.(attempt === 0 ? 'connecting' : 'reconnecting');
    let url: string;
    try {
      url = await client.socketUrl(opts.processId);
    } catch (error) {
      schedule(error);
      return;
    }
    if (closed) return;
    const ws = new Socket(url);
    socket = ws;
    ws.onopen = () => {
      attempt = 0;
      opts.onState?.('open');
    };
    ws.onmessage = (event) => {
      let frame: SocketFrame;
      try {
        frame = JSON.parse(String(event.data)) as SocketFrame;
      } catch {
        return;
      }
      if (frame.type === 'snapshot') opts.onSnapshot(frame.processes ?? []);
      else if (frame.type === 'update' && frame.tree) opts.onUpdate(frame.tree);
    };
    ws.onerror = () => {
      /* a close event follows and triggers the reconnect */
    };
    ws.onclose = () => {
      if (socket === ws) socket = null;
      schedule();
    };
  };

  void open();

  return {
    close() {
      closed = true;
      if (timer) clearTimeout(timer);
      socket?.close();
      socket = null;
      opts.onState?.('closed');
    },
  };
};
