import { createHash } from 'node:crypto';
import { intakePeriods } from './intake-period';
import { type Staff } from './domain';

export function selectedMonths(query: URLSearchParams, field = 'months', fallback: number | null = null) {
  const values = query.getAll(field);
  if (values.length === 0) return fallback;
  const raw = values[0];
  if (values.length === 1) {
    if (raw === 'all' && fallback === null) return null;
    const months = intakePeriods.find((period) => String(period) === raw);
    if (months !== undefined) return months;
  }
  throw new Response('Choose a valid reporting period.', { status: 400 });
}

// Appwrite can send fractional seconds and a numeric zone. Reject unzoned dates,
// normalized calendar overflows (e.g. 31 April) and non-timestamps.
export function reportTimestamp(value: unknown): number {
  if (typeof value !== 'string') return NaN;
  const parts =
    /^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/.exec(
      value,
    );
  if (!parts) return NaN;
  const timestamp = Date.parse(value);
  if (
    !Number.isFinite(timestamp) ||
    new Date(parts[1] + 'T00:00:00Z').toISOString().slice(0, 10) !== parts[1]
  )
    return NaN;
  return timestamp;
}

export function monthSeries(now: Date, months: number) {
  if (!intakePeriods.some((period) => months === period))
    throw new Response('Choose a valid reporting period.', { status: 400 });
  return Array.from({ length: months }, (_, index) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1)).toISOString().slice(0, 7),
  );
}

export function creationPeriod(now: Date, months: number | null) {
  const startMonth = months === null ? null : monthSeries(now, months).at(-1)!;
  const start = startMonth === null ? -Infinity : Date.parse(startMonth + '-01T00:00:00Z');
  const end = now.getTime();
  const coverage = {
    months,
    startMonth,
    endMonth: now.toISOString().slice(0, 7),
    included: 0,
    earlier: 0,
    invalid: 0,
    future: 0,
  };
  function includes(ms: number) {
    return months === null || (Number.isFinite(ms) && ms >= start && ms <= end);
  }
  function count(ms: number) {
    if (!Number.isFinite(ms)) coverage.invalid++;
    else if (ms > end) coverage.future++;
    else if (ms < start) coverage.earlier++;
    if (!includes(ms)) return false;
    coverage.included++;
    return true;
  }
  return { coverage, includes, count };
}

// Both cohort reports apply the same duplicate and creation-time rules.
// Each scanned enquiry is included once or has exactly one exclusion reason.
export function cohortWindow(now: Date, period: number) {
  const months = monthSeries(now, period);
  const dates = creationPeriod(now, period);
  let markedDuplicates = 0,
    invalidDuplicateMarkers = 0;
  function include(row: { $createdAt: string; duplicateOf?: unknown }) {
    if (row.duplicateOf != null && typeof row.duplicateOf !== 'string') {
      invalidDuplicateMarkers++;
      return;
    }
    if (row.duplicateOf?.trim()) {
      markedDuplicates++;
      return;
    }
    const stamp = reportTimestamp(row.$createdAt);
    if (!dates.count(stamp)) return;
    return new Date(stamp).toISOString().slice(0, 7);
  }
  function coverage() {
    return {
      markedDuplicates,
      invalidDuplicateMarkers,
      earlier: dates.coverage.earlier,
      invalidDates: dates.coverage.invalid,
      futureDates: dates.coverage.future,
      included: dates.coverage.included,
    };
  }
  return { months, include, coverage };
}

// This identifies an aggregate, not an authorization. Every read and download
// still verifies the current actor and performs a fresh, scoped scan.
export function aggregateVersion(
  actor: Staff,
  kind: 'intake' | 'loss' | 'conversion' | 'applications' | 'readiness',
  data: unknown,
) {
  return createHash('sha256')
    .update(JSON.stringify([kind, actor.$id, actor.managerScope === 'team' ? actor.teamId : null, data]))
    .digest('hex');
}

export function requestedVersion(query: URLSearchParams) {
  const values = query.getAll('snapshot');
  if (!values.length) return undefined; // clients released before report comparison
  if (values.length !== 1 || !/^[a-f0-9]{64}$/.test(values[0]))
    throw new Response('Invalid report selection.', { status: 400 });
  return values[0];
}

export function compareAggregate(snapshot: string, expected?: string) {
  if (expected !== undefined && snapshot !== expected)
    throw new Response('The report has changed. Refresh it before exporting.', { status: 409 });
}

export function reportCsv(
  lines: string[],
  name:
    | 'intake'
    | 'lost-reasons'
    | 'current-conversion-cohorts'
    | 'application-cohorts'
    | 'document-readiness-page',
  snapshot: string,
) {
  return new Response('\uFEFF' + lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="proconsulting-' + name + '.csv"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Report-Snapshot': snapshot,
    },
  });
}
