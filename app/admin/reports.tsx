import { Link, useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';
import { requireStaff } from './auth.server';
import { operationalReport } from './reports.server';
import { selectedMonths } from './report-period.server';
import {
  Breakdown,
  CreationCoverage,
  ReportPeriod,
  elapsedLabel,
  monthLabel,
  number,
} from './report-display';
import { PageHeading, Empty } from './ui';

export async function loader({ request }: LoaderFunctionArgs) {
  const refresh = () => requireStaff(request, true);
  const query = new URL(request.url).searchParams;
  const months = selectedMonths(query, 'months', 12)!;
  const connections = query.has('connectionMonths')
    ? selectedMonths(query, 'connectionMonths')
    : query.has('months')
      ? months
      : null;
  return {
    documentReadinessAvailable:
      process.env.CRM_DOCUMENT_READINESS_REPORT_ENABLED === 'true' &&
      process.env.CRM_CASE_CHECKLISTS_ENABLED === 'true' &&
      process.env.CRM_DOCUMENT_VERSIONING_ENABLED === 'true',
    applicationCohortsAvailable: process.env.CRM_APPLICATION_COHORTS_ENABLED === 'true',
    cohortConversionAvailable: process.env.CRM_COHORT_CONVERSION_ENABLED === 'true',
    stageAgeAvailable: process.env.CRM_STAGE_AGE_REPORT_ENABLED === 'true',
    ...(await operationalReport(await refresh(), refresh, months, connections)),
    detailedExportAvailable: process.env.CRM_DETAILED_LEAD_EXPORT_ENABLED === 'true',
    lostReasonReportAvailable:
      process.env.CRM_LEAD_QUALIFICATION_ENABLED === 'true' &&
      process.env.CRM_LOST_REASON_REPORT_ENABLED === 'true',
  };
}

export default function Reports() {
  const report = useLoaderData<typeof loader>();
  const months = report.intake.months.length;
  const activeMonths = report.connectionCoverage?.months;
  const lossLink =
    '/admin/reports/lost-reasons?months=' +
    months +
    '&intakeMonths=' +
    months +
    '&connectionMonths=' +
    (activeMonths ?? 'all');
  const counts = [
    ['Leads counted', report.total],
    ['Unassigned', report.unassigned],
    ['Converted', report.converted],
  ] as const;
  const sections = [
    ['By stage', report.stages],
    ['By source', report.sources],
    ['By destination', report.countries],
  ] as const;

  return (
    <>
      <PageHeading
        eyebrow={report.teamScoped ? 'TEAM INVENTORY' : 'WORKSPACE INVENTORY'}
        title="Operational reports"
        description={
          report.teamScoped
            ? 'Your team’s lead counts by stage, source and destination.'
            : 'Current lead counts by stage, source and destination.'
        }
      >
        <div className="flex flex-wrap gap-2">
          {report.lostReasonReportAvailable && (
            <Link className="crm-button secondary" to={lossLink}>
              Lost reasons
            </Link>
          )}
          <Link
            className="crm-button secondary"
            to={'/admin/reports/consultations?months=' + report.intake.months.length}
          >
            Consultation tracking
          </Link>
          <Link className="crm-button secondary" to="/admin/reports/workload">
            Enquiry workload
          </Link>
          {report.documentReadinessAvailable && (
            <Link className="crm-button secondary" to="/admin/reports/document-readiness">
              Document checklist readiness
            </Link>
          )}
          {report.applicationCohortsAvailable && (
            <Link className="crm-button secondary" to={`/admin/reports/application-cohorts?months=${months}`}>
              Current application cohorts
            </Link>
          )}
          {report.cohortConversionAvailable && (
            <Link className="crm-button secondary" to={`/admin/reports/conversion?months=${months}`}>
              Current converted-stage cohorts
            </Link>
          )}
          {report.stageAgeAvailable && (
            <Link className="crm-button secondary" to="/admin/reports/stage-age">
              Time in current stage
            </Link>
          )}
          <Link className="crm-button secondary" to="/admin/reports/aged-enquiries">
            Enquiries not updated recently
          </Link>
          {!report.teamScoped && (
            <Link className="crm-button secondary" to="/admin/reports/follow-up-deadlines">
              Follow-up deadlines
            </Link>
          )}
          {!report.truncated && (
            <a className="crm-button" href="/admin/leads.csv">
              {report.teamScoped ? 'Export team leads as CSV' : 'Export leads as CSV'}
            </a>
          )}
        </div>
      </PageHeading>
      {report.truncated && (
        <p className="crm-alert" role="status">
          Counts cover the first 10,000 {report.teamScoped ? 'team enquiries' : 'leads'} by record ID. This
          inventory is incomplete. Lead and intake exports are unavailable above this limit.
        </p>
      )}
      <div className="crm-stats">
        {counts.map(([label, value]) => (
          <div className="crm-stat" key={label}>
            <p>{label}</p>
            <strong>{value.toLocaleString('en-GB')}</strong>
          </div>
        ))}
      </div>
      {report.detailedExportAvailable && !report.teamScoped && !report.truncated && (
        <section className="crm-panel crm-padded">
          <h2>Detailed lead record export</h2>
          <p>
            Exports all {report.total.toLocaleString('en-GB')} accessible lead records, including their saved
            source details. Saved details are included as JSON; valid imported Espo fields also have separate
            columns. Linked tasks, applications, notes and files are not included. The download is limited to
            20 MB and 10,000 records.
          </p>
          <a className="crm-button secondary" href="/admin/leads.csv?view=detailed">
            Download detailed lead records
          </a>
        </section>
      )}
      {report.connection && report.connectionCoverage && (
        <section className="crm-panel crm-padded crm-aggregate" aria-label="Recorded connections">
          <header>
            <h2>Recorded connections</h2>
            <ReportPeriod
              label="Connection reporting period"
              coverage={report.connectionCoverage}
              allowAll
              link={(period) => '?months=' + months + '&connectionMonths=' + (period ?? 'all')}
            />
          </header>
          <p>
            A connection is an explicitly logged successful contact. Missing evidence is common for older
            enquiries and does not establish failed contact.
          </p>
          <CreationCoverage coverage={report.connectionCoverage} scanned={report.total} />
          <div className="crm-reasons-grid">
            <div>
              <Breakdown
                label="Connection recorded"
                value={report.connection.recorded}
                base={report.connectionCoverage.included}
              />
              <Breakdown
                label="Unknown contact history"
                value={report.connection.unknown}
                base={report.connectionCoverage.included}
                quiet
              />
              <Breakdown
                label="Evidence needs review"
                value={report.connection.invalid}
                base={report.connectionCoverage.included}
                quiet
              />
            </div>
            <div className="crm-average">
              <h3>Average time to log a connection</h3>
              <strong>{elapsedLabel(report.connection.averageHours)}</strong>
              <p>
                {number(report.connection.timed)} valid times · {number(report.connection.invalidTiming)}{' '}
                excluded
              </p>
              <small>
                Elapsed from enquiry creation, including nights and weekends. Future, reversed and missing
                times are excluded.
              </small>
            </div>
          </div>
        </section>
      )}
      <section className="crm-panel crm-padded crm-aggregate" aria-label="Monthly intake">
        <header>
          <h2>New enquiries by month and source</h2>
          <ReportPeriod
            label="Intake reporting period"
            coverage={report.intake.coverage}
            link={(period) => '?months=' + period + '&connectionMonths=' + (activeMonths ?? 'all')}
          />
        </header>
        <p>Open a month to see its latest saved sources. Later edits can change these counts.</p>
        <CreationCoverage coverage={report.intake.coverage} scanned={report.total} />
        <div>
          {report.intake.months.map((month) => (
            <details key={month.month}>
              <summary>
                <span>{monthLabel(month.month)}</span>
                <strong>
                  {number(month.total)} {month.total === 1 ? 'enquiry' : 'enquiries'}
                </strong>
              </summary>
              {month.sources.rows.map(([source, count]) => (
                <Breakdown key={source} label={source} value={count} base={month.total} />
              ))}
              {month.sources.remainder > 0 && (
                <Breakdown
                  label="Remaining sources"
                  value={month.sources.remainder}
                  base={month.total}
                  quiet
                />
              )}
              {!month.total && <p>No enquiries in this month.</p>}
            </details>
          ))}
        </div>
        {!report.truncated && (
          <div className="flex flex-wrap gap-2">
            <a
              className="crm-button secondary"
              href={'/admin/intake.csv?months=' + months + '&snapshot=' + report.intake.snapshot}
            >
              Export intake report as CSV
            </a>
            {report.lostReasonReportAvailable && (
              <Link className="crm-button secondary" to={lossLink}>
                Lost reasons for this period
              </Link>
            )}
          </div>
        )}
      </section>
      <div className="crm-two-col">
        {sections.map(([label, section]) => (
          <section className="crm-panel crm-padded" key={label}>
            <h2>{label}</h2>
            {!section.rows.length && (
              <Empty title="No data yet">Saved enquiries will populate this report.</Empty>
            )}
            {section.rows.map(([name, count]) => (
              <div className="crm-list-row" key={name}>
                <strong className="min-w-0 flex-1 wrap-anywhere">{name}</strong>
                <span>{count}</span>
              </div>
            ))}
            {section.remainder > 0 && (
              <div className="crm-list-row">
                <strong className="flex-1">Remaining groups</strong>
                <span>{section.remainder}</span>
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
