import { listDocuments, query } from '~/lib/appwrite.server';
import { allow } from './crm.server';
import { canManageStaff } from './team.server';
import type { Staff } from './domain';
import {
  attentionStates,
  deliveryFilters,
  deliveryPageSize,
  deliveryStart,
  eventKinds,
  queueStates,
  type DeliveryQuery,
  type DeliveryEvent,
  type DeliveryReport,
  type OutboxRow,
} from './email-report';

const outboxFields = ['$id', 'status', 'attempts', 'nextAt', 'providerId'];
const eventFields = ['$id', 'kind', 'occurredAt', 'providerId'];
type QueueRow = Omit<OutboxRow, 'history'>;
const accessible = (s: Staff) => canManageStaff(s) && !s.revocationPending;
const validTotal = (n: number) => Number.isSafeInteger(n) && n >= 0;
const reference = (v: string) => typeof v === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,35}$/.test(v);
const provider = (v: string) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(v);
const validTime = (v: string) =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v));
function offline(): never {
  throw new Response('Delivery records are unavailable. Refresh the report.', { status: 503 });
}
function selection(params: URLSearchParams): DeliveryQuery {
  const view = params.get('view') ?? 'outbox',
    filter = params.get('filter') ?? 'all',
    page = params.get('page') ?? '1';
  if (
    ['page', 'view', 'filter'].some((key) => params.getAll(key).length > 1) ||
    (view !== 'outbox' && view !== 'events') ||
    !/^[1-9]\d{0,3}$/.test(page) ||
    !deliveryFilters(view).some((f) => f === filter)
  )
    throw new Response('Choose a valid delivery view and page.', { status: 400 });
  return { view, filter: filter as DeliveryQuery['filter'], page: Number(page) };
}
function limitedRow(row: QueueRow): OutboxRow {
  if (!reference(row.$id) || !queueStates.includes(row.status)) offline();
  const accepted = row.status === 'accepted';
  return {
    $id: row.$id,
    status: row.status,
    attempts: typeof row.attempts === 'number' && validTotal(row.attempts) ? row.attempts : null,
    nextAt: row.status === 'queued' && validTime(row.nextAt) ? new Date(row.nextAt).toISOString() : '',
    providerId: accepted && provider(row.providerId) ? row.providerId : '',
    history: accepted ? null : [],
  };
}
function limitedEvent(row: DeliveryEvent): DeliveryEvent {
  if (
    !reference(row.$id) ||
    !provider(row.providerId) ||
    !eventKinds.includes(row.kind) ||
    !validTime(row.occurredAt)
  )
    offline();
  return {
    $id: row.$id,
    providerId: row.providerId,
    kind: row.kind,
    occurredAt: new Date(row.occurredAt).toISOString(),
  };
}
async function counts<T extends string>(collection: string, field: string, states: readonly T[]) {
  return Promise.all(
    states.map(async (state) => {
      try {
        const { total } = await listDocuments(collection, [
          query('equal', field, [state]),
          query('select', undefined, ['$id']),
          query('limit', undefined, [1]),
        ]);
        return { state, total: validTotal(total) ? total : null };
      } catch {
        return { state, total: null };
      }
    }),
  );
}
async function pageOf<T>(
  collection: string,
  fields: string[],
  field: string,
  { filter, page }: DeliveryQuery,
) {
  const offset = (page - 1) * deliveryPageSize;
  const result = await listDocuments<T>(collection, [
    query('select', undefined, fields),
    ...(filter === 'all'
      ? []
      : [query('equal', field, filter === 'attention' ? attentionStates : [filter])]),
    query('orderDesc', '$createdAt'),
    query('orderDesc', '$id'),
    ...(offset ? [query('offset', undefined, [offset])] : []),
    query('limit', undefined, [deliveryPageSize]),
  ]).catch(offline);
  if (
    !validTotal(result.total) ||
    !Array.isArray(result.documents) ||
    result.documents.some((row) => !row || !reference(row.$id)) ||
    result.documents.length !== Math.max(0, Math.min(deliveryPageSize, result.total - offset)) ||
    new Set(result.documents.map((row) => row.$id)).size !== result.documents.length
  )
    offline();
  return result;
}

// Query the indexed provider IDs of this page, independent of the newest event page.
// An unmatched or truncated result must not look like a successful delivery or a clean history.
async function matchEvents(rows: OutboxRow[]) {
  const accepted = rows.filter((r) => r.providerId);
  const ids = accepted.map((r) => r.providerId);
  const unique = ids.filter((id) => ids.indexOf(id) === ids.lastIndexOf(id));
  if (!unique.length) return;
  try {
    // A duplicate on a different outbox page must not receive another entry's history.
    const [result, owners] = await Promise.all([
      listDocuments<DeliveryEvent>('email_events', [
        query('select', undefined, eventFields),
        query('equal', 'providerId', unique),
        query('limit', undefined, [100]),
      ]),
      listDocuments<Pick<QueueRow, 'providerId'>>('email_outbox', [
        query('select', undefined, ['$id', 'providerId']),
        query('equal', 'providerId', unique),
        query('limit', undefined, [100]),
      ]),
    ]);
    if (
      owners.total !== owners.documents.length ||
      owners.total > 100 ||
      owners.documents.some((row) => !unique.includes(row.providerId)) ||
      result.total !== result.documents.length ||
      result.total > 100 ||
      new Set(result.documents.map((e) => e.$id)).size !== result.total
    )
      return;
    const events = result.documents.map(limitedEvent);
    if (events.some((e) => !unique.includes(e.providerId))) return;
    events.sort((a, b) => b.occurredAt.localeCompare(a.occurredAt) || a.$id.localeCompare(b.$id));
    for (const row of accepted) {
      const matches = owners.documents.filter((candidate) => candidate.providerId === row.providerId);
      if (matches.length === 1 && matches[0].$id === row.$id)
        row.history = events.filter((e) => e.providerId === row.providerId);
    }
  } catch {
    /* The queue is still useful. null explicitly marks unverified event history. */
  }
}

export async function emailDeliveryOverview(
  staff: Staff,
  params?: URLSearchParams,
  refresh?: () => Promise<Staff>,
): Promise<DeliveryReport> {
  allow(accessible(staff));
  const selected = params ? selection(params) : deliveryStart;
  const { view, filter, page } = selected;
  const [queueCounts, eventCounts, outboxPage, eventPage] = await Promise.all([
    counts('email_outbox', 'status', queueStates),
    counts('email_events', 'kind', eventKinds),
    view === 'outbox' ? pageOf<QueueRow>('email_outbox', outboxFields, 'status', selected) : null,
    view === 'events' ? pageOf<DeliveryEvent>('email_events', eventFields, 'kind', selected) : null,
  ]);
  const outbox = (outboxPage?.documents ?? []).map(limitedRow);
  const events = (eventPage?.documents ?? []).map(limitedEvent);
  if (
    filter !== 'all' &&
    (outbox.some((r) =>
      filter === 'attention' ? !attentionStates.includes(r.status) : r.status !== filter,
    ) ||
      events.some((e) => e.kind !== filter))
  )
    offline();
  await matchEvents(outbox);
  const total = (outboxPage ?? eventPage)!.total;
  if (refresh) {
    const actor = await refresh();
    allow(accessible(actor) && actor.$id === staff.$id && actor.role === staff.role);
  }
  return {
    staffId: staff.$id,
    role: staff.role === 'owner' ? 'owner' : 'admin',
    ...selected,
    queueCounts,
    eventCounts,
    outbox,
    events,
    total,
    hasMore: page * deliveryPageSize < total && page < 9999,
  };
}
