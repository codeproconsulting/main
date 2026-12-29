import { data, useLoaderData, type LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { applicationCohorts } from './application-cohorts.server';
import { selectedMonths } from './report-period.server';
import { CohortSummary, CohortMonth, Stat, GroupCount, percentage } from './cohort-display';
import { number } from './report-display';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const current = await refresh();
  const report = await applicationCohorts(
    current,
    refresh,
    selectedMonths(new URL(request.url).searchParams, 'months', 12)!,
  );
  return data(
    { ...report, compare: process.env.CRM_COHORT_CONVERSION_ENABLED === 'true' },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

type Counts = { total: number; withCase: number; enrolled: number; unknownEnrolled: number };
export default function ApplicationCohorts() {
  const report = useLoaderData<typeof loader>();
  const measurable = report.caseCountsAvailable && !report.leadsTruncated && !report.casesTruncated;
  const summed = report.months.reduce(
    (sum, row) => ({
      total: sum.total + row.total,
      withCase: sum.withCase + row.withCase,
      enrolled: sum.enrolled + row.enrolled,
      unknownEnrolled: sum.unknownEnrolled + row.unknownEnrolled,
    }),
    { total: 0, withCase: 0, enrolled: 0, unknownEnrolled: 0 },
  );
  function linked(row: Counts) {
    return measurable
      ? number(row.withCase) + ' with a case · ' + percentage(row.withCase, row.total)
      : 'Case counts unavailable';
  }
  function outcome(row: Counts) {
    const known = row.total - row.unknownEnrolled;
    return (
      number(row.enrolled) +
      ' enrolled out of ' +
      number(known) +
      ' known outcomes · ' +
      percentage(row.enrolled, known) +
      ' · ' +
      number(row.unknownEnrolled) +
      ' unknown'
    );
  }
  function breakdown(row: Counts) {
    return measurable ? (
      <>
        {number(row.total)} enquiries · {linked(row)}
        <small>{outcome(row)}</small>
      </>
    ) : (
      number(row.total) + ' enquiries'
    );
  }
  return (
    <CohortSummary
      report={report}
      scanned={report.leadsScanned}
      route="application-cohorts"
      partial={!measurable}
      compare={report.compare}
      title="Current application cohorts"
      definition="An enquiry counts once if any case is linked. Enrolled means at least one current education case is enrolled. The rate excludes unknown outcomes."
      summary={
        <>
          <Stat label="Enquiries" value={summed.total} />
          {measurable && (
            <>
              <Stat label="With a case" value={summed.withCase} />
              <Stat label="Enrolled" value={summed.enrolled} />
              <Stat label="Unknown outcome" value={summed.unknownEnrolled} />
            </>
          )}
        </>
      }
    >
      <h2>Applications by enquiry creation month</h2>
      {measurable ? (
        <p>
          {number(report.casesScanned)} cases reviewed · {number(report.invalidCaseFields)} with unknown
          fields. Case stages count each application separately, including multiple applications from one
          enquiry.
        </p>
      ) : (
        <p role="status">
          Case counts are unavailable because the review did not cover every enquiry and linked case.
        </p>
      )}
      {report.months.map((m, i) => (
        <CohortMonth key={m.month} month={m.month} index={i} total={m.total} result={linked(m)}>
          <section aria-label="Enquiries by source">
            <h3>Enquiries by source</h3>
            {measurable && <p>{outcome(m)}</p>}
            {m.sources.map((row) => (
              <GroupCount key={row.source} label={row.source}>
                {breakdown(row)}
              </GroupCount>
            ))}
            {m.remainder.total > 0 && (
              <GroupCount label="Remaining sources">{breakdown(m.remainder)}</GroupCount>
            )}
          </section>
          {measurable && (
            <section aria-label="Current case stages">
              <h3>Cases by current stage</h3>
              {!m.caseStages.length && <p>No linked applications.</p>}
              {m.caseStages.map((row) => (
                <GroupCount key={row.stage} label={row.stage}>
                  {number(row.count)} {row.count === 1 ? 'case' : 'cases'}
                </GroupCount>
              ))}
            </section>
          )}
        </CohortMonth>
      ))}
    </CohortSummary>
  );
}
