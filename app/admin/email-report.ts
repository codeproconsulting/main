// Shared by the CRM and Staff. Queue state and provider observations are independent.
export const queueStates = ['queued', 'accepted', 'failed', 'review', 'suppressed', 'cancelled'] as const;
export const eventKinds = ['email.delivered', 'email.bounced', 'email.complained'] as const;
export type QueueState = (typeof queueStates)[number];
export type EventKind = (typeof eventKinds)[number];
export type DeliveryFilter = 'all' | 'attention' | QueueState | EventKind;
export type DeliveryQuery = { view: 'outbox' | 'events'; filter: DeliveryFilter; page: number };
export const deliveryPageSize = 25;
export const deliveryStart: DeliveryQuery = { view: 'outbox', filter: 'all', page: 1 };
export const deliveryLabels: Record<DeliveryFilter, string> = {
  all: 'All',
  attention: 'Needs attention',
  queued: 'Queued',
  accepted: 'Accepted',
  failed: 'Failed',
  review: 'Needs review',
  suppressed: 'Suppressed',
  cancelled: 'Cancelled',
  'email.delivered': 'Delivered',
  'email.bounced': 'Bounced',
  'email.complained': 'Complaint',
};
export const deliveryDetails: Record<QueueState | EventKind, string> = {
  queued: 'Waiting for the next attempt. The CRM has no delivery confirmation.',
  accepted: 'Resend accepted the request. Only a delivery event confirms delivery.',
  failed: 'The send failed. Check the outbox reference before taking action.',
  review: 'The send result is uncertain. Check the reference with Resend before any retry.',
  suppressed:
    'The CRM stopped the message before sending. Check eligibility and communication preferences.',
  cancelled: 'This item was cancelled. No further attempt is scheduled.',
  'email.delivered': 'The receiving mail server accepted the message. This does not confirm a read.',
  'email.bounced': 'The message bounced. Future email to this address is blocked.',
  'email.complained': 'A complaint was reported. Future email to this address is blocked.',
};
export const attentionStates: QueueState[] = ['failed', 'review'];
export const deliveryFlagged = (value: QueueState | EventKind) =>
  value === 'failed' || value === 'review' || value === 'email.bounced' || value === 'email.complained';
export type DeliveryEvent = { $id: string; providerId: string; kind: EventKind; occurredAt: string };
export type OutboxRow = {
  $id: string;
  status: QueueState;
  attempts: number | null;
  nextAt: string;
  providerId: string;
  history: DeliveryEvent[] | null;
};
export type DeliveryTotals<T extends string> = { state: T; total: number | null }[];
export type DeliveryReport = DeliveryQuery & {
  staffId: string;
  role: 'owner' | 'admin';
  queueCounts: DeliveryTotals<QueueState>;
  eventCounts: DeliveryTotals<EventKind>;
  outbox: OutboxRow[];
  events: DeliveryEvent[];
  total: number;
  hasMore: boolean;
};
export function deliveryFilters(view: DeliveryQuery['view']): DeliveryFilter[] {
  return view === 'outbox' ? ['all', 'attention', ...queueStates] : ['all', ...eventKinds];
}
export function deliveryFilterCount(report: DeliveryReport, state: DeliveryFilter) {
  if (state === 'all') return null;
  if (state === 'attention') {
    const counts = report.queueCounts.filter((row) => attentionStates.includes(row.state));
    return counts.length === 2 && counts.every((row) => row.total !== null)
      ? counts.reduce((sum, row) => sum + (row.total ?? 0), 0)
      : null;
  }
  return [...report.queueCounts, ...report.eventCounts].find((row) => row.state === state)?.total ?? null;
}
export const deliveryPageLabel = (report: DeliveryReport) => {
  const size = (report.view === 'outbox' ? report.outbox : report.events).length;
  const start = (report.page - 1) * deliveryPageSize;
  return size
    ? `${start + 1}–${start + size} of ${report.total.toLocaleString('en-GB')}`
    : 'No entries on this page';
};
