import { taskReportPath } from './deadline-scope';
import { useStaffDate } from './display-timezone';
import { Link, useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { taskDeadlineReport } from './reports.server';
import { PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  return taskDeadlineReport(await refresh(), refresh);
}
export default function TaskDeadlineReport() {
  const displayDate = useStaffDate();
  const report = useLoaderData<typeof loader>();
  return (
    <>
      <PageHeading
        eyebrow="FOLLOW-UP OPERATIONS"
        title="Follow-up deadlines"
        description="Current open task records by task owner."
      >
        <Link className="crm-button secondary" to="/admin/reports">
          Back to reports
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded">
        <p>
          As of {displayDate(report.asOf)}. Overdue means before this time; next 24 hours includes now through the
          next 24 hours. This is elapsed time, not working hours. Counts include open task records even if their
          linked enquiry is unavailable.
        </p>
        {report.truncated && (
          <p role="status">Only the first 10,000 open tasks by record ID were counted; results may be incomplete.</p>
        )}
        <div className="crm-stats">
          {(
            [
              ['Overdue', report.totals.overdue],
              ['Next 24 hours', report.totals.next24],
              ['Later', report.totals.later],
              ['Invalid due date', report.totals.invalid],
            ] as const
          ).map(([label, count]) => (
            <div className="crm-stat" key={label}>
              <p>{label}</p>
              <strong>{count.toLocaleString('en-GB')}</strong>
            </div>
          ))}
        </div>
        <h2>By task owner</h2>
        {!report.rows.length && <p>No open follow-ups.</p>}
        {report.rows.map((row) => (
          <div className="crm-list-row" key={row.id}>
            <strong className="flex-1">
              {row.name}
              {row.id && !row.active ? ' · inactive or unavailable' : ''}
            </strong>
            <span>
              {row.overdue} overdue · {row.next24} next 24h · {row.later} later · {row.invalid} invalid
            </span>
            {(!row.id || /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(row.id)) && (
              <Link
                to={taskReportPath({ owner: row.id || '-', page: 1, filter: 'all', asOf: report.asOf })}
                aria-label={`View follow-ups for ${row.name}`}
              >
                View follow-ups
              </Link>
            )}
          </div>
        ))}
        {report.remainingAssignees > 0 && <p>{report.remainingAssignees} more task owners are not shown.</p>}
      </section>
    </>
  );
}
