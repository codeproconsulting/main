import { Link } from 'react-router';
import { PageHeading } from './ui';
import { ReportPeriod, monthLabel, number } from './report-display';
import { useStaffDate } from './display-timezone';
import type { ReactNode } from 'react';

type Report = {
  teamScoped: boolean;
  period: number;
  asOf: string;
  snapshot: string;
  included: number;
  markedDuplicates: number;
  invalidDuplicateMarkers: number;
  earlier: number;
  invalidDates: number;
  futureDates: number;
  months: { month: string; total: number }[];
};
export function percentage(value: number, base: number) {
  return base ? ((100 * value) / base).toLocaleString('en-GB', { maximumFractionDigits: 1 }) + '%' : '—';
}
export function CohortSummary({
  title,
  definition,
  report,
  scanned,
  route,
  partial,
  compare,
  children,
  summary,
}: {
  title: string;
  definition: string;
  report: Report;
  scanned: number;
  route: 'conversion' | 'application-cohorts';
  partial: boolean;
  compare?: boolean;
  children: ReactNode;
  summary: ReactNode;
}) {
  const date = useStaffDate();
  const path = '/admin/reports/' + route;
  const other = route === 'conversion' ? 'application-cohorts' : 'conversion';
  const csv =
    path + '.csv?' + new URLSearchParams({ months: String(report.period), snapshot: report.snapshot });
  return (
    <>
      <PageHeading
        eyebrow={report.teamScoped ? 'ASSIGNED TEAM' : 'WORKSPACE'}
        title={title}
        description={definition}
      >
        <Link className="crm-button secondary" to={'/admin/reports?months=' + report.period}>
          Back to reports
        </Link>
      </PageHeading>
      <section aria-label="Cohort coverage" className="crm-panel crm-padded crm-aggregate">
        <header>
          <h2>Enquiry creation period</h2>
          <ReportPeriod
            label="Cohort period"
            coverage={{ months: report.period }}
            link={(period) => path + '?months=' + period}
          />
        </header>
        {partial && (
          <p role="status" className="crm-alert">
            The scan is incomplete. A 10,000-record limit was reached. Rates and CSV are unavailable.
          </p>
        )}
        <div className="crm-count-summary">{summary}</div>
        <div className="crm-creation-base">
          <strong>
            {number(report.included)} of {number(scanned)} enquiries included
          </strong>
          <span>
            {monthLabel(report.months[report.months.length - 1].month)} – {monthLabel(report.months[0].month)}{' '}
            UTC · Current month to date
          </span>
          <small>
            Excluded · {number(report.markedDuplicates)} duplicates · {number(report.invalidDuplicateMarkers)}{' '}
            invalid duplicate markers · {number(report.earlier)} earlier · {number(report.invalidDates)}{' '}
            invalid dates · {number(report.futureDates)} future dates
          </small>
          <small>
            Checked at {date(report.asOf)}. Records may change during the scan. A dash means there is no
            eligible base for a rate.
          </small>
        </div>
        <div className="flex flex-wrap gap-2">
          {!partial && (
            <a className="crm-button" href={csv}>
              Export aggregate CSV
            </a>
          )}
          {compare && (
            <Link
              className="crm-button secondary"
              to={'/admin/reports/' + other + '?months=' + report.period}
            >
              {other === 'conversion' ? 'Compare conversions' : 'Compare applications'}
            </Link>
          )}
        </div>
      </section>
      <section
        aria-label="Monthly results"
        className="crm-panel crm-padded crm-aggregate"
        key={route + report.period}
      >
        {children}
      </section>
    </>
  );
}
export function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{typeof value === 'number' ? number(value) : value}</strong>
    </div>
  );
}
export function CohortMonth({
  month,
  index,
  total,
  result,
  children,
}: {
  month: string;
  index: number;
  total: number;
  result: string;
  children: ReactNode;
}) {
  return (
    <details className="crm-cohort" open={index === 0}>
      <summary>
        <span>
          {monthLabel(month)} · {number(total)} {total === 1 ? 'enquiry' : 'enquiries'}
        </span>
        <strong>{result}</strong>
      </summary>
      {total ? (
        <div className="crm-cohort-content">{children}</div>
      ) : (
        <p>No eligible enquiries this month. No rate is available.</p>
      )}
    </details>
  );
}
export function GroupCount({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="crm-cohort-line">
      <span>{label}</span>
      <span>{children}</span>
    </div>
  );
}
