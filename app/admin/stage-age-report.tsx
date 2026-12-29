import { data, Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { stageAgeReport } from './stage-age.server';
import { useStaffDate } from './display-timezone';
import { PageHeading } from './ui';
import { reportSelection, single } from './enquiry-report-navigation';
import { ReviewPages, ReviewRows } from './enquiry-report-results';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true),
    q = new URL(request.url).searchParams;
  const selected = reportSelection(q);
  return data(
    { ...(await stageAgeReport(await refresh(), refresh, single(q, 'page'))), selected },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export default function StageAgeReport() {
  const report = useLoaderData<typeof loader>(),
    date = useStaffDate();
  const view = { kind: 'stages' as const, page: report.page };
  const known = report.rows.filter((row) => row.enteredAt && row.days !== null).length;
  return (
    <>
      <PageHeading
        eyebrow={report.teamScoped ? 'TEAM ENQUIRIES' : 'WORKSPACE ENQUIRIES'}
        title="Time in current stage"
        description="Elapsed days since a recorded, completed stage change. An enquiry’s creation date cannot establish its stage start."
      >
        <Link className="crm-button secondary" to="/admin/reports">
          Back to reports
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Stage age by enquiry">
        {report.limited && (
          <p className="crm-alert" role="status">
            Only the first 10,000 enquiries by reference can be browsed.
          </p>
        )}
        <div className="crm-creation-base">
          <strong>
            Page {report.page} · {known} known · {report.rows.length - known} unknown
          </strong>
          <span>Checked at {date(report.asOf)}</span>
          <small>
            Grouped within this page, in reference order. Imports, offline recovery and incomplete history may
            leave a start unknown. Recorded times can precede the save.
          </small>
        </div>
        <ReviewRows
          grouped
          rows={report.rows}
          selected={report.selected}
          view={view}
          detail={(row) =>
            row.days === null || !row.enteredAt ? (
              'Stage entry unknown'
            ) : (
              <>
                {row.days} {row.days === 1 ? 'day' : 'days'} · {date(row.enteredAt)}
              </>
            )
          }
        />
        <ReviewPages view={view} total={report.total} hasMore={report.hasMore} />
      </section>
    </>
  );
}
