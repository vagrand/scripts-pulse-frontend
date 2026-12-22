export interface Messages {
  title: string;
  tabActive: string;
  tabHistory: string;
  noActive: string;
  noHistory: string;
  notConfigured: string;
  connectionError: string;
  historyError: string;
  socketError: string;
  loading: string;
  labelSearch: string;
  labelsFilter: string;
  statusFilter: string;
  statusFinished: string;
  from: string;
  to: string;
  columnStart: string;
  columnEnd: string;
  columnProcess: string;
  columnStatus: string;
  columnLabels: string;
  expand: string;
  collapse: string;
  removeFilter: string;
  statusPending: string;
  statusInProgress: string;
  statusDone: string;
  statusError: string;
  statusAutoDone: string;
  processNotFound: string;
}

export const en: Messages = {
  title: 'Processes',
  tabActive: 'Active',
  tabHistory: 'History',
  noActive: 'No active processes',
  noHistory: 'No records',
  notConfigured: 'Scripts Pulse is not configured',
  connectionError: 'Could not connect to Scripts Pulse',
  historyError: 'Could not load the process history',
  socketError: 'Could not receive active processes',
  loading: 'Loading…',
  labelSearch: 'Search labels',
  labelsFilter: 'Labels:',
  statusFilter: 'Status',
  statusFinished: 'All finished',
  from: 'From',
  to: 'To',
  columnStart: 'Started',
  columnEnd: 'Finished',
  columnProcess: 'Process',
  columnStatus: 'Status',
  columnLabels: 'Labels',
  expand: 'Expand',
  collapse: 'Collapse',
  removeFilter: 'Remove',
  statusPending: 'Pending',
  statusInProgress: 'In progress',
  statusDone: 'Done',
  statusError: 'Error',
  statusAutoDone: 'Closed automatically',
  processNotFound: 'Process not found',
};

export const ru: Messages = {
  title: 'Процессы',
  tabActive: 'Активные',
  tabHistory: 'История',
  noActive: 'Активных процессов нет',
  noHistory: 'Записей нет',
  notConfigured: 'Scripts Pulse не настроен',
  connectionError: 'Не удалось подключиться к Scripts Pulse',
  historyError: 'Не удалось загрузить историю процессов',
  socketError: 'Не удалось получить активные процессы',
  loading: 'Загрузка…',
  labelSearch: 'Поиск метки',
  labelsFilter: 'Метки:',
  statusFilter: 'Статус',
  statusFinished: 'Все завершённые',
  from: 'С',
  to: 'По',
  columnStart: 'Начало',
  columnEnd: 'Окончание',
  columnProcess: 'Процесс',
  columnStatus: 'Статус',
  columnLabels: 'Метки',
  expand: 'Развернуть',
  collapse: 'Свернуть',
  removeFilter: 'Убрать',
  statusPending: 'Ожидает',
  statusInProgress: 'В работе',
  statusDone: 'Завершён',
  statusError: 'Ошибка',
  statusAutoDone: 'Закрыт автоматически',
  processNotFound: 'Процесс не найден',
};

export const locales: Record<string, Messages> = { en, ru };

/** Picks a built-in locale (falls back to English) and applies overrides on top. */
export const resolveMessages = (locale?: string, overrides?: Partial<Messages>): Messages => ({
  ...(locales[(locale ?? 'en').slice(0, 2)] ?? en),
  ...overrides,
});

export const statusText = (status: string, messages: Messages, overrides?: Record<string, string>): string => {
  if (overrides && overrides[status]) return overrides[status];
  switch (status) {
    case 'pending':
      return messages.statusPending;
    case 'in_progress':
      return messages.statusInProgress;
    case 'done':
      return messages.statusDone;
    case 'error':
      return messages.statusError;
    case 'auto_done':
      return messages.statusAutoDone;
    default:
      return status;
  }
};
