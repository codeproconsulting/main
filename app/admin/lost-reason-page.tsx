import { Link, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { lostReasonReport } from './reports.server';
import { selectedMonths } from './report-period.server';
import { Breakdown, CreationCoverage, ReportPeriod, number } from './report-display';
import type { LostReasonCategory } from './lost-reason-report';
import { PageHeading } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const query = new URL(request.url).searchParams;
  const months = selectedMonths(query);
  const intakeMonths = query.has('intakeMonths') ? selectedMonths(query, 'intakeMonths', 12) : undefined;
  const connectionMonths = query.has('connectionMonths')
    ? selectedMonths(query, 'connectionMonths')
    : undefined;
  return {
    ...(intakeMonths !== undefined ? { intakeMonths, connectionMonths } : {}),
    exportAvailable: process.env.CRM_LOST_REASON_EXPORT_ENABLED === 'true',
    ...(await lostReasonReport(await refresh(), refresh, months)),
  };
}

const labels: Record<LostReasonCategory, string> = {
  none: 'Not recorded',
  cost: 'Cost',
  eligibility: 'Eligibility',
  timing: 'Timing',
  'no-response': 'No response',
  'other-provider': 'Other provider',
  'changed-plans': 'Changed plans',
  other: 'Other',
  missing: 'No qualification record',
  invalid: 'Needs review',
};
const review = ['none', 'missing', 'invalid'] as const;
export default function LostReasonPage() {
  const r = useLoaderData<typeof loader>();
  const classified = r.selected - r.changed,
    partial = r.limited || r.scanTruncated || r.changed > 0;
  const unrecorded = review.reduce((sum, reason) => sum + r.counts[reason], 0);
  const reasons = (Object.keys(labels) as LostReasonCategory[])
    .filter((reason) => !review.some((key) => key === reason))
    .sort((a, b) => r.counts[b] - r.counts[a]);
  const period = r.coverage.months ?? 'all';
  const query = '?months=' + period;
  const back = r.intakeMonths
    ? '?months=' + r.intakeMonths + '&connectionMonths=' + (r.connectionMonths ?? 'all')
    : r.coverage.months
      ? query
      : '';
  const saved = r.intakeMonths
    ? '&intakeMonths=' + r.intakeMonths + '&connectionMonths=' + (r.connectionMonths ?? 'all')
    : '';
  return (
    <>
      <PageHeading
        eyebrow={r.teamScoped ? 'ASSIGNED TEAM' : 'WORKSPACE'}
        title="Lost reasons"
        description="Enquiries in the Lost stage today, grouped by their saved reason."
      >
        <Link className="crm-button secondary" to={'/admin/reports' + back}>
          Operational reports
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Loss coverage">
        <header>
          <h2>Enquiry creation period</h2>
          <ReportPeriod
            label="Loss reporting period"
            coverage={r.coverage}
            link={(months) => '?months=' + (months ?? 'all') + saved}
            allowAll
          />
        </header>
        <p>
          This current-state report uses the enquiry’s creation date. It does not measure when a lead was
          lost. Free-text notes are excluded.
        </p>
        {partial && (
          <div role="status" className="crm-alert">
            <strong>These results are partial.</strong>
            {r.scanTruncated && ' The scan stopped at 10,000 enquiries by record ID.'}
            {r.limited && ' Only the first 500 eligible lost enquiries were checked.'}
            {r.changed > 0 &&
              ' ' +
                number(r.changed) +
                ' changed or became inaccessible. They are excluded from the breakdown.'}{' '}
            Choose a shorter period or refresh before downloading.
          </div>
        )}
        <CreationCoverage coverage={r.coverage} scanned={r.scanned} />
        <div className="crm-count-summary">
          <div>
            <span>Currently lost</span>
            <strong>{number(r.lost)}</strong>
          </div>
          <div>
            <span>Checked and still eligible</span>
            <strong>{number(classified)}</strong>
          </div>
          <div>
            <span>Reason recorded</span>
            <strong>{number(classified - unrecorded)}</strong>
          </div>
          <div>
            <span>Missing or needs review</span>
            <strong>{number(unrecorded)}</strong>
          </div>
        </div>
      </section>
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Loss reasons">
        <header>
          <h2>
            Reasons for {number(classified)} checked {classified === 1 ? 'enquiry' : 'enquiries'}
          </h2>
          {r.exportAvailable && !partial && (
            <a
              className="crm-button secondary"
              href={'/admin/reports/lost-reasons.csv' + query + '&snapshot=' + r.snapshot}
            >
              Export aggregate CSV
            </a>
          )}
        </header>
        {classified === 0 ? (
          <p>
            {partial
              ? 'No stable enquiries to group in this result.'
              : 'No currently lost enquiries in this period.'}
          </p>
        ) : (
          <div className="crm-reasons-grid">
            <div>
              <h3>Recorded reasons</h3>
              {reasons.map((key) => (
                <Breakdown key={key} label={labels[key]} value={r.counts[key]} base={classified} />
              ))}
            </div>
            <div>
              <h3>Missing or needs review</h3>
              {review.map((key) => (
                <Breakdown key={key} label={labels[key]} value={r.counts[key]} base={classified} quiet />
              ))}
              <p>
                “Not recorded” means a qualification exists without a reason. “Needs review” identifies a
                saved value the CRM cannot classify.
              </p>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
