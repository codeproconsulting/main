import { data, Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { agedEnquiries, enquiryAge } from './reports.server';
import { reportLink, reportSelection, single } from './enquiry-report-navigation';
import { ReviewPages, ReviewRows } from './enquiry-report-results';
import { PageHeading } from './ui';
import { useStaffDate } from './display-timezone';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true),
    q = new URL(request.url).searchParams;
  const selected = reportSelection(q);
  const result = await agedEnquiries(
    await refresh(),
    refresh,
    enquiryAge(single(q, 'days')),
    single(q, 'page'),
    single(q, 'asOf'),
  );
  return data(
    { ...result, selected: result.renewed ? '' : selected },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export default function AgedEnquiries() {
  const r = useLoaderData<typeof loader>(),
    date = useStaffDate();
  const view = { kind: 'updates' as const, page: r.page, days: r.days, asOf: r.asOf };
  return (
    <>
      <PageHeading
        eyebrow={r.teamScoped ? 'TEAM ENQUIRIES' : 'WORKSPACE ENQUIRIES'}
        title="Enquiry records not updated recently"
        description="Open enquiries by last record update. Calls, notes and follow-ups can change without editing the record."
      >
        <Link className="crm-button secondary" to="/admin/reports">
          Back to reports
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Last record update">
        <header>
          <h2>Time since the last edit</h2>
          <nav className="crm-periods" aria-label="Record update age">
            {[30, 60, 90].map((days) => (
              <Link
                key={days}
                aria-current={r.days === days ? 'page' : undefined}
                to={reportLink({ ...view, days, page: 1 })}
              >
                {days} days
              </Link>
            ))}
          </nav>
        </header>
        {r.renewed && (
          <p role="status" className="crm-alert">
            The previous cutoff expired. Showing page one with a fresh cutoff.
          </p>
        )}
        <div className="crm-creation-base">
          <strong>{r.total.toLocaleString('en-GB')} matching records</strong>
          <span>Updated on or before {date(r.cutoff)}</span>
          <small>
            Checked at {date(r.asOf)} · Oldest first. The cutoff stays fixed while paging for up to 24 hours.
          </small>
          <Link to={'?days=' + r.days}>Refresh cutoff</Link>
        </div>
        <ReviewRows
          view={view}
          rows={r.records}
          selected={r.selected}
          detail={(row) => <>Last edit · {date(row.updatedAt)}</>}
        />
        <ReviewPages view={view} total={r.total} hasMore={r.hasMore} />
      </section>
    </>
  );
}
