import { useEffect, useRef } from 'react';
import { data, Link, useLoaderData, useLocation, useNavigation } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { queuePage } from './crm.server';
import { displayDate } from './domain';
import { overdueDigestPreview } from './overdue-digest.server';
import { staffTimezone } from './staff-timezone.server';
import { Back, Badge, Empty, PageHeading } from './ui';
import { digestLink, inboxLink } from './work-navigation';

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const query = new URL(request.url).searchParams;
  const page = queuePage(query.get('page'));
  const taskDetails = process.env.CRM_TASK_DELEGATION_ENABLED === 'true';
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const timezone =
      process.env.CRM_STAFF_TIMEZONE_ENABLED === 'true' ? (await staffTimezone(staff)).timezone : 'Asia/Karachi';
    const result = await overdueDigestPreview(staff, page);
    return data({ ...result, timezone, taskDetails, failed: false }, { headers });
  } catch (cause) {
    if (cause instanceof Response && cause.status !== 409 && cause.status < 500) throw cause;
    return data(
      { page, hasMore: false, items: [], timezone: '', taskDetails, failed: true },
      { status: 503, headers },
    );
  }
}

export default function OverdueDigest() {
  const { page, hasMore, items, timezone, taskDetails, failed } = useLoaderData<typeof loader>();
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const after = query.get('after') || '';
  const unread = query.get('view') === 'unread';
  const row = query.get('digestRow');
  const current = items.find((item) => item.id === row);
  const status = useRef<HTMLParagraphElement>(null);
  const busy = useNavigation().state !== 'idle';
  const link = (n: number) => digestLink(n, after, unread);
  useEffect(() => {
    if (busy || !row) return;
    const target = current && document.getElementById('digest-' + current.id);
    (target ?? status.current)?.focus();
  }, [row, current, location.key, busy]);
  return (
    <>
      <Back to={inboxLink(after, unread)}>Back to reminders</Back>
      <PageHeading
        eyebrow="Personal follow-ups"
        title="Overdue digest preview"
        description="Review your overdue follow-ups. Opening this preview sends no email."
      >
        <Link className="crm-button secondary" to={link(page)}>
          {failed ? 'Retry preview' : 'Refresh preview'}
        </Link>
      </PageHeading>
      <section className="crm-panel crm-digest" aria-label="Overdue follow-ups" aria-busy={busy}>
        <p ref={status} role="status" tabIndex={-1} className="crm-digest-status">
          {failed ? (
            'Could not refresh this preview. Retry the same page or return to reminders.'
          ) : (
            <>
              Page {page} · {items.length} {items.length === 1 ? 'follow-up' : 'follow-ups'} on this page ·{' '}
              {timezone}
              {row && !current && ' The selected follow-up is no longer on this page.'}
            </>
          )}
        </p>
        {!failed && !items.length && (
          <Empty title="No accessible overdue follow-ups on this page">
            {hasMore
              ? 'Check the next page for other overdue work.'
              : page > 1
                ? 'Use Previous page or return to the first page.'
                : 'Your preview has no overdue follow-ups right now.'}
          </Empty>
        )}
        {items.map((item) => {
          const params = new URLSearchParams(digestLink(page, after, unread, item.id).split('?')[1]);
          params.set('from', 'digest');
          const openTask = taskDetails || item.delegated;
          const base = openTask ? '/admin/tasks/' + item.id : '/admin/leads/' + item.leadId;
          return (
            <article key={item.id} className="crm-digest-row" aria-labelledby={'digest-' + item.id}>
              <div>
                <h2>
                  <Link
                    id={'digest-' + item.id}
                    to={base + '?' + params + (openTask ? '' : '#enquiry-follow-ups')}
                  >
                    {item.title}
                  </Link>
                </h2>
                <time dateTime={item.dueAt}>Due {displayDate(item.dueAt, timezone)}</time>
              </div>
              {item.delegated && <Badge tone="positive">Delegated</Badge>}
            </article>
          );
        })}
        <nav aria-label="Overdue preview pages" className="crm-actions">
          {page > 2 && <Link to={link(1)}>First page</Link>}
          {page > 1 && <Link to={link(page - 1)}>Previous page</Link>}
          {hasMore && <Link to={link(page + 1)}>Next page</Link>}
        </nav>
      </section>
      <p className="crm-muted">
        This preview uses current assignments. A completed, rescheduled or reassigned follow-up can move or
        disappear when you refresh.
      </p>
    </>
  );
}
