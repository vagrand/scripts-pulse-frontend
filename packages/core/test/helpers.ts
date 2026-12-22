import type { ListResult, Process } from '../src';
import type { PulseClient } from '../src';

export const proc = (id: string, patch: Partial<Process> = {}): Process => ({
  processId: id,
  status: 'in_progress',
  title: `Process ${id}`,
  actionTitle: '',
  progress: 0,
  startTs: 1,
  labels: [],
  hasSubprocesses: false,
  ...patch,
});

export class FakeSocket {
  static last: FakeSocket;
  onopen?: () => void;
  onmessage?: (e: { data: string }) => void;
  onclose?: () => void;
  onerror?: () => void;
  closed = false;
  constructor(public url: string) {
    FakeSocket.last = this;
    queueMicrotask(() => this.onopen?.());
  }
  send(frame: object) {
    this.onmessage?.({ data: JSON.stringify(frame) });
  }
  close() {
    this.closed = true;
  }
}

export const fakeClient = (overrides: Partial<PulseClient> = {}): PulseClient => ({
  options: { baseUrl: 'http://x', getToken: 't', WebSocket: FakeSocket as unknown as typeof WebSocket },
  listProcesses: async () => ({ processes: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 0 } }) as ListResult,
  getProcess: async (id) => proc(id),
  listLabels: async () => [],
  issueTicket: async () => 'ticket',
  socketUrl: async () => 'ws://x/ws?ticket=ticket',
  ...overrides,
});

export const tick = () => new Promise((r) => setTimeout(r, 0));
