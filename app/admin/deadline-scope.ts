export const deadlineFilters = ['all', 'overdue', 'next24', 'later', 'invalid'] as const;
export const deadlineLabels = {
  all: 'All',
  overdue: 'Overdue',
  next24: 'Next 24 hours',
  later: 'Later',
  invalid: 'Invalid dates',
};
export type DeadlineScope = { owner: string; page: number; filter: string; asOf: string };

/** Anchor the time buckets, while always checking live ownership and task status. */
export function reportClock(anchor?: string | null, now = Date.now()) {
  if (anchor == null) return new Date(now).toISOString();
  const value = Date.parse(anchor);
  if (
    !Number.isFinite(value) ||
    new Date(value).toISOString() !== anchor ||
    value > now + 60_000 ||
    value < now - 86_400_000
  )
    throw new Response('This report time expired. Refresh the follow-up deadlines report.', { status: 400 });
  return anchor;
}
export function taskReportPath({ owner, page, filter, asOf }: DeadlineScope) {
  return (
    '/admin/reports/follow-up-deadlines/tasks?' + new URLSearchParams({ owner, filter, page: String(page), asOf })
  );
}
export function deadlineReturn(search: string) {
  const params = new URLSearchParams(search);
  if (params.get('from') !== 'deadlines') return;
  const owner = params.get('owner') || '',
    filter = params.get('filter') || '',
    page = Number(params.get('page'));
  if (
    !/^(?:-|[a-zA-Z0-9][a-zA-Z0-9._-]{0,35})$/.test(owner) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 10000 ||
    !deadlineFilters.some((value) => value === filter)
  )
    return;
  const asOf = params.get('asOf');
  if (!asOf || !Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString() !== asOf) return;
  return taskReportPath({ owner, page, filter, asOf });
}
