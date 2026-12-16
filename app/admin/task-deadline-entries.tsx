import { taskReportPath, deadlineFilters, deadlineLabels } from './deadline-scope';
import { useStaffDate } from './display-timezone';
import { Link, useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { taskDeadlineEntries } from './reports.server';
import { PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true),
    url = new URL(request.url),
    owner = url.searchParams.get('owner') || '';
  return {
    ...(await taskDeadlineEntries(
      await refresh(),
      refresh,
      owner,
      url.searchParams.get('page'),
      url.searchParams.get('filter') || 'all',
      url.searchParams.get('asOf'),
    )),
    owner,
  };
}
export default function TaskDeadlineEntries() {
  const displayDate = useStaffDate();
  const report = useLoaderData<typeof loader>(),
    url = (page: number, filter = report.filter) => taskReportPath({ ...report, page, filter });
  return (
    <>
      <PageHeading
        eyebrow="FOLLOW-UP OPERATIONS"
        title={report.owner === '-' ? 'Unassigned open follow-ups' : 'Open follow-ups'}
        description="This live list can change as tasks are updated or reassigned."
      >
        <Link className="crm-button secondary" to="/admin/reports/follow-up-deadlines">
          Back to deadlines
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded">
        <nav className="flex flex-wrap gap-2" aria-label="Deadline filter">
          {deadlineFilters.map((key) => (
            <Link
              key={key}
              className="crm-button secondary"
              aria-current={report.filter === key ? 'page' : undefined}
              to={url(1, key)}
            >
              {deadlineLabels[key]}
            </Link>
          ))}
        </nav>
        {report.truncated && (
          <p role="status">
            Only the first 10,000 open tasks for this owner were scanned; results may be incomplete.
          </p>
        )}
        <p>
          {report.total.toLocaleString('en-GB')} matching tasks · page {report.page}. Deadline groups use{' '}
          {displayDate(report.asOf)} across pages. Open records and assignments can change.
        </p>
        <p>
          <Link to="/admin/reports/follow-up-deadlines">Refresh report time</Link>
        </p>
        {!report.records.length && <p>No matching tasks on this page.</p>}
        {report.records.map((row) => (
          <div key={row.id} className="crm-list-row">
            <strong className="flex-1">{row.title}</strong>
            <span>{displayDate(row.dueAt)}</span>
            {/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(row.leadId || '') && (
              <Link
                to={`/admin/leads/${encodeURIComponent(row.leadId)}?from=deadlines&${url(report.page).split('?')[1]}`}
              >
                Open enquiry
              </Link>
            )}
          </div>
        ))}
        <p>Enquiries that have been deleted or are inaccessible may not open.</p>
        <nav className="flex gap-2" aria-label="Task pages">
          {report.page > 1 && (
            <Link className="crm-button secondary" to={url(report.page - 1)}>
              Previous
            </Link>
          )}
          {report.hasMore && (
            <Link className="crm-button secondary" to={url(report.page + 1)}>
              Next
            </Link>
          )}
        </nav>
      </section>
    </>
  );
}
