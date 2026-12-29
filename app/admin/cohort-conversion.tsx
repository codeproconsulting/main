import { data, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { cohortConversionReport } from './reports.server';
import { selectedMonths } from './report-period.server';
import { CohortSummary, CohortMonth, Stat, GroupCount, percentage } from './cohort-display';
import { number } from './report-display';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const current = await refresh();
  const report = await cohortConversionReport(
    current,
    refresh,
    selectedMonths(new URL(request.url).searchParams, 'months', 12)!,
  );
  return data(
    { ...report, compare: process.env.CRM_APPLICATION_COHORTS_ENABLED === 'true' },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export default function CohortConversion() {
  const report = useLoaderData<typeof loader>();
  const converted = report.months.reduce((sum, m) => sum + m.converted, 0);
  const label = ({ total, converted }: { total: number; converted: number }) =>
    number(converted) +
    ' of ' +
    number(total) +
    ' converted' +
    (report.truncated ? '' : ' · ' + percentage(converted, total));
  return (
    <CohortSummary
      report={report}
      scanned={report.scanned}
      route="conversion"
      partial={report.truncated}
      compare={report.compare}
      title="Current converted-stage cohorts"
      definition="Compare current Converted status by the month each enquiry was created. Moving a lead to another stage changes this count."
      summary={
        <>
          <Stat label="Enquiries" value={report.included} />
          <Stat label="Now converted" value={converted} />
          {!report.truncated && <Stat label="Current share" value={percentage(converted, report.included)} />}
        </>
      }
    >
      <h2>Current conversions by creation month</h2>
      <p>
        Source and campaign each describe the same enquiries. Count each group separately. Campaign names
        require consent.
      </p>
      {report.months.map((m, i) => (
        <CohortMonth key={m.month} month={m.month} index={i} total={m.total} result={label(m)}>
          <section aria-label="By source">
            <h3>Sources</h3>
            {m.sources.map((row) => (
              <GroupCount key={row.source} label={row.source}>
                {label(row)}
              </GroupCount>
            ))}
            {m.remainder.total > 0 && <GroupCount label="Remaining sources">{label(m.remainder)}</GroupCount>}
          </section>
          <section aria-label="By campaign">
            <h3>Campaigns</h3>
            {m.campaigns.map((row) => (
              <GroupCount key={row.campaign} label={row.campaign || 'Not provided'}>
                {label(row)}
              </GroupCount>
            ))}
            {m.campaignRemainder.total > 0 && (
              <GroupCount label="Remaining campaigns">{label(m.campaignRemainder)}</GroupCount>
            )}
          </section>
        </CohortMonth>
      ))}
    </CohortSummary>
  );
}
