import { Link } from 'react-router';
import { intakePeriods } from './intake-period';
import type { creationPeriod } from './report-period.server';

type Coverage = ReturnType<typeof creationPeriod>['coverage'];
export const number = (value: number) => value.toLocaleString('en-GB');
export function monthLabel(value: string) {
  return new Date(value + '-01T00:00:00Z').toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function ReportPeriod({
  label,
  coverage,
  link,
  allowAll = false,
}: {
  label: string;
  coverage: Pick<Coverage, 'months'>;
  link: (period: number | null) => string;
  allowAll?: boolean;
}) {
  const periods = allowAll ? [null, ...intakePeriods] : intakePeriods;
  return (
    <nav className="crm-periods" aria-label={label}>
      {periods.map((period) => (
        <Link
          key={period ?? 'all'}
          aria-current={period === coverage.months ? 'page' : undefined}
          to={link(period)}
          preventScrollReset
        >
          {period === null ? 'All dates' : period + ' months'}
        </Link>
      ))}
    </nav>
  );
}

export function CreationCoverage({ coverage: c, scanned }: { coverage: Coverage; scanned: number }) {
  return (
    <div className="crm-creation-base">
      <strong>
        {number(c.included)} of {number(scanned)} scanned
      </strong>
      {c.startMonth ? (
        <span>
          Created {monthLabel(c.startMonth)} – {monthLabel(c.endMonth)} UTC, including this month so far.
        </span>
      ) : (
        <span>All creation dates, including enquiries with uncertain dates.</span>
      )}
      {(c.earlier > 0 || c.invalid > 0 || c.future > 0) && (
        <small>
          {c.startMonth ? 'Excluded' : 'Included'} · {c.startMonth && number(c.earlier) + ' earlier · '}
          {number(c.invalid)} invalid · {number(c.future)} future
        </small>
      )}
    </div>
  );
}

export function Breakdown({
  label,
  value,
  base,
  quiet = false,
}: {
  label: string;
  value: number;
  base: number;
  quiet?: boolean;
}) {
  return (
    <div className="crm-count-line">
      <span>{label}</span>
      <strong>{number(value)}</strong>
      <div aria-hidden="true">
        <i className={quiet ? 'quiet' : ''} style={{ width: (base ? (100 * value) / base : 0) + '%' }} />
      </div>
    </div>
  );
}

export function elapsedLabel(hours: number | null) {
  if (hours === null) return 'No valid times';
  if (hours > 0 && hours < 1 / 60) return 'Under 1 minute';
  const minutes = Math.round(hours * 60),
    h = Math.floor(minutes / 60),
    m = minutes % 60;
  if (!h) return m + (m === 1 ? ' minute' : ' minutes');
  return number(h) + ' h' + (m ? ' ' + m + ' min' : '');
}
