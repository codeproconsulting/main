import { useState } from 'react';
import {
  data,
  Link,
  useLoaderData,
  useNavigation,
  useRevalidator,
  useRouteError,
  isRouteErrorResponse,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  MailCheck,
  Inbox,
  TriangleAlert,
} from 'lucide-react';
import { useStaffDate, useStaffTimezone } from './display-timezone';
import { requireStaff } from './auth.server';
import { emailDeliveryOverview } from './email-delivery.server';
import {
  deliveryDetails,
  deliveryFlagged,
  deliveryFilters,
  deliveryLabels,
  deliveryPageLabel,
  type DeliveryReport,
  type DeliveryFilter,
  type DeliveryQuery,
  type DeliveryEvent,
  type OutboxRow,
} from './email-report';
import { Back, Badge, Empty, PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request);
  const report = await emailDeliveryOverview(await refresh(), new URL(request.url).searchParams, refresh);
  return data(report, { headers: { 'Cache-Control': 'private, no-store' } });
}
export function ErrorBoundary() {
  const error = useRouteError();
  const status = isRouteErrorResponse(error) ? error.status : 503;
  const denied = status === 401 || status === 403;
  return (
    <section aria-labelledby="mail-error" className="crm-panel crm-padded">
      <Back to="/admin/settings">Workspace setup</Back>
      <h1 id="mail-error">Email delivery</h1>
      <p role="alert">
        {denied
          ? 'Administrator access is required.'
          : status === 400
            ? 'Choose a valid view, status and page.'
            : 'The delivery records could not be verified. Try refreshing the report.'}
      </p>
      {!denied && (
        <Link className="crm-button secondary" to="/admin/settings/email-delivery">
          Open outbox
        </Link>
      )}
    </section>
  );
}
function target(view: DeliveryQuery['view'], filter: DeliveryFilter = 'all', page = 1) {
  return '?' + new URLSearchParams({ view, filter, page: String(page) });
}
function Status({ state }: { state: DeliveryEvent['kind'] | OutboxRow['status'] }) {
  const tone = deliveryFlagged(state)
    ? 'pink'
    : state === 'email.delivered' || state === 'accepted'
      ? 'positive'
      : 'neutral';
  return <Badge tone={tone}>{deliveryLabels[state]}</Badge>;
}
function Stamp({ value }: { value: string }) {
  const format = useStaffDate();
  return value ? <time dateTime={value}>{format(value)}</time> : <>Unavailable</>;
}
function History({ row }: { row: OutboxRow }) {
  if (row.status !== 'accepted') return null;
  if (row.history === null)
    return (
      <p className="mail-warning">Event history unavailable. Check the Resend reference before acting.</p>
    );
  if (!row.history.length) return <p>No delivery event recorded yet.</p>;
  return (
    <ol className="mail-timeline" aria-label="Signed events">
      {row.history.map((event) => (
        <li key={event.$id}>
          <Status state={event.kind} />
          <Stamp value={event.occurredAt} />
          <p>{deliveryDetails[event.kind]}</p>
        </li>
      ))}
    </ol>
  );
}
function QueueEntry({ row, open, toggle }: { row: OutboxRow; open: boolean; toggle: () => void }) {
  const first = row.history?.[0];
  const problem = row.history?.find((e) => deliveryFlagged(e.kind));
  const event = problem ?? first;
  return (
    <li className="mail-record">
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="mail-summary"
        aria-controls={open ? 'trace-' + row.$id : undefined}
      >
        <span className="mail-ref">
          <code>{row.$id}</code>
          <small>
            {row.attempts == null
              ? 'Attempts unknown'
              : row.attempts === 1
                ? '1 attempt'
                : row.attempts + ' attempts'}
          </small>
        </span>
        <span className="mail-state">
          <Status state={row.status} />
        </span>
        <span className="mail-context">
          {row.status === 'queued' ? (
            <>
              Next attempt <Stamp value={row.nextAt} />
            </>
          ) : row.status === 'accepted' ? (
            event ? (
              <>
                <Status state={event.kind} />
                <Stamp value={event.occurredAt} />
              </>
            ) : row.history === null ? (
              'Event history unavailable'
            ) : (
              'No event yet'
            )
          ) : row.status === 'review' ? (
            'Verify before retrying'
          ) : (
            'No attempt scheduled'
          )}
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && (
        <div id={'trace-' + row.$id} className="mail-trace">
          <p>{deliveryDetails[row.status]}</p>
          {row.providerId && (
            <p>
              Resend reference <code>{row.providerId}</code>
            </p>
          )}
          <History row={row} />
        </div>
      )}
    </li>
  );
}
function EventEntry({ event }: { event: DeliveryEvent }) {
  return (
    <li className="mail-record mail-observation">
      <div>
        <Status state={event.kind} />
        <Stamp value={event.occurredAt} />
      </div>
      <div>
        <p>
          Resend reference <code>{event.providerId}</code>
        </p>
        <p>{deliveryDetails[event.kind]}</p>
      </div>
    </li>
  );
}
function Listings({ report }: { report: DeliveryReport }) {
  const [expanded, expand] = useState('');
  const { view, page, filter, total, hasMore, outbox, events } = report;
  const queue = view === 'outbox',
    empty = queue ? !outbox.length : !events.length;
  const zone = useStaffTimezone();
  const title = queue ? 'Outbox entries' : 'Signed events';
  return (
    <section className="crm-panel mail-panel" aria-labelledby="mail-list-title">
      <header>
        <div>
          <h2 id="mail-list-title">{title}</h2>
          <p>
            {queue
              ? 'Newest first. Open an entry to check its history.'
              : 'Newest received first. Times show when events occurred.'}{' '}
            Times in {zone}.
          </p>
        </div>
        <span role="status" className="mail-scope">
          {deliveryLabels[filter]} · {deliveryPageLabel(report)}
        </span>
      </header>
      {empty ? (
        <Empty
          title={
            total
              ? 'Page changed'
              : filter !== 'all'
                ? 'No matching records'
                : queue
                  ? 'No email queued'
                  : 'No provider events'
          }
        >
          {page > 1 ? (
            <Link to={target(view, filter)}>Return to first page</Link>
          ) : filter !== 'all' ? (
            <Link to={target(view)}>Show all</Link>
          ) : queue ? (
            'Outbox entries appear here when a message is queued.'
          ) : (
            'Signed Resend events will appear here.'
          )}
        </Empty>
      ) : (
        <ul className="mail-list">
          {queue &&
            outbox.map((row) => (
              <QueueEntry
                key={row.$id}
                row={row}
                open={expanded === row.$id}
                toggle={() => expand(expanded === row.$id ? '' : row.$id)}
              />
            ))}
          {!queue && events.map((event) => <EventEntry key={event.$id} event={event} />)}
        </ul>
      )}
      {(page > 1 || hasMore) && (
        <nav className="mail-paging" aria-label="Delivery pages">
          {page > 1 ? (
            <Link className="crm-button secondary" to={target(view, filter, page - 1)}>
              <ArrowLeft size={15} />
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span>Page {page}</span>
          {hasMore ? (
            <Link className="crm-button secondary" to={target(view, filter, page + 1)}>
              Next
              <ArrowRight size={15} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}
export default function EmailDelivery() {
  const report = useLoaderData<typeof loader>();
  const { view, filter, page, queueCounts, eventCounts } = report;
  const nav = useNavigation(),
    recheck = useRevalidator();
  const busy = nav.state !== 'idle' || recheck.state === 'loading';
  const totals = view === 'outbox' ? queueCounts : eventCounts;
  const partial = totals.some((r) => r.total === null);
  return (
    <div className="mail-report">
      <Back to="/admin/settings">Workspace setup</Back>
      <PageHeading
        eyebrow="RESEND"
        title="Email delivery"
        description="Track staff and document email without opening a message."
      >
        <button
          className="crm-button secondary"
          type="button"
          disabled={busy}
          onClick={() => void recheck.revalidate()}
        >
          <RefreshCw size={15} />
          {busy ? 'Loading…' : 'Refresh'}
        </button>
      </PageHeading>
      <div className="mail-body" aria-busy={busy}>
        <section className="crm-panel mail-overview" aria-label="Delivery totals">
          <nav className="mail-tabs" aria-label="Report view">
            <Link to={target('outbox')} aria-current={view === 'outbox' ? 'page' : undefined}>
              <Inbox size={17} />
              Outbox
            </Link>
            <Link to={target('events')} aria-current={view === 'events' ? 'page' : undefined}>
              <MailCheck size={17} />
              Provider events
            </Link>
          </nav>
          <div className="mail-hint">
            {view === 'outbox'
              ? 'Accepted means Resend received the request. Delivery requires a separate event.'
              : 'Bounces and complaints block future email to that address. One message can have several events.'}
          </div>
          <nav
            className="mail-metrics"
            aria-label={view === 'outbox' ? 'Outbox totals' : 'Provider totals'}
          >
            {totals.map((row) => (
              <Link
                key={row.state}
                to={target(view, row.state)}
                aria-current={filter === row.state ? 'true' : undefined}
                className={deliveryFlagged(row.state) ? 'flagged' : ''}
              >
                <span>{deliveryLabels[row.state]}</span>
                <strong>{row.total === null ? '—' : row.total.toLocaleString('en-GB')}</strong>
              </Link>
            ))}
          </nav>
          {partial && (
            <p role="status" className="mail-warning">
              Some counts are unavailable. A dash means the total could not be checked.
            </p>
          )}
          <nav aria-label="Quick filters" className="mail-quick">
            {deliveryFilters(view)
              .filter((f) => f === 'all' || f === 'attention')
              .map((f) => (
                <Link key={f} to={target(view, f)} aria-current={filter === f ? 'true' : undefined}>
                  {f === 'attention' && <TriangleAlert size={14} />}
                  {f === 'all' ? 'Show all' : deliveryLabels[f]}
                </Link>
              ))}
            {view === 'outbox' && <span>Needs attention includes failed and uncertain sends.</span>}
          </nav>
        </section>
        <Listings key={view + ':' + filter + ':' + page} report={report} />
      </div>
    </div>
  );
}
