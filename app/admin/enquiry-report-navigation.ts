// Only pass selectors. Never accept a caller-supplied path or a name in a return link.
export type EnquiryReport =
  | { kind: 'workload'; owner: string; owners: number; page: number }
  | { kind: 'updates'; days: number; asOf: string; page: number }
  | { kind: 'stages'; page: number };

export const reportId = (id: string) =>
  typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id);
export const validOwner = (value: string) => value === '-' || reportId(value);

export function single(query: URLSearchParams, field: string) {
  const values = query.getAll(field);
  if (values.length > 1) throw new Response('Choose one report filter.', { status: 400 });
  return values[0] ?? null;
}
export function reportPage(value: string | null, max = 10000) {
  if (value === null) return 1;
  if (!/^[1-9]\d{0,4}$/.test(value) || Number(value) > max)
    throw new Response('Invalid report page.', { status: 400 });
  return Number(value);
}
export function reportSelection(q: URLSearchParams) {
  const value = single(q, 'selected');
  if (!value) return '';
  if (!reportId(value)) throw new Response('Invalid report selection.', { status: 400 });
  return value;
}
export function ownerList(owners = 1, selected = '') {
  const q = new URLSearchParams({ owners: String(owners) });
  if (selected) q.set('selected', selected);
  return '/admin/reports/workload?' + q;
}
function selectors(view: EnquiryReport) {
  const q = new URLSearchParams({ page: String(view.page) });
  if (view.kind === 'workload') {
    q.set('owner', view.owner);
    q.set('owners', String(view.owners));
  } else if (view.kind === 'updates') {
    q.set('days', String(view.days));
    q.set('asOf', view.asOf);
  }
  return q;
}
export function reportLink(view: EnquiryReport, selected = '') {
  const path =
    view.kind === 'workload'
      ? 'workload/enquiries'
      : view.kind === 'updates'
        ? 'aged-enquiries'
        : 'stage-age';
  const q = selectors(view);
  if (selected) q.set('selected', selected);
  return '/admin/reports/' + path + '?' + q;
}
export function reportEnquiry(id: string, view: EnquiryReport) {
  return (
    '/admin/leads/' +
    encodeURIComponent(id) +
    '?' +
    new URLSearchParams({ report: view.kind, view: selectors(view).toString() })
  );
}
export function reportOrigin(query: URLSearchParams, id: string, role: string, stageEnabled: boolean) {
  if (
    !['owner', 'admin', 'manager'].includes(role) ||
    !reportId(id) ||
    query.getAll('report').length !== 1 ||
    query.getAll('view').length !== 1
  )
    return;
  const kind = query.get('report'),
    raw = query.get('view');
  if (!raw || raw.length > 230 || !['workload', 'updates', 'stages'].includes(kind ?? '')) return;
  const q = new URLSearchParams(raw);
  const page = Number(q.get('page'));
  if (!Number.isSafeInteger(page) || page < 1 || page > (kind === 'stages' ? 400 : 10000)) return;
  let view: EnquiryReport;
  if (kind === 'workload') {
    const owner = q.get('owner') || '',
      owners = Number(q.get('owners'));
    if (!validOwner(owner) || !Number.isSafeInteger(owners) || owners < 1 || owners > 500) return;
    view = { kind, owner, owners, page };
  } else if (kind === 'updates') {
    const days = Number(q.get('days')),
      asOf = q.get('asOf') ?? '';
    if (
      ![30, 60, 90].includes(days) ||
      !Number.isFinite(Date.parse(asOf)) ||
      new Date(asOf).toISOString() !== asOf
    )
      return;
    view = { kind, days, asOf, page };
  } else if (kind === 'stages' && stageEnabled) view = { kind, page };
  else return;
  if (raw !== selectors(view).toString()) return;
  return {
    url: reportLink(view, id),
    label:
      kind === 'workload'
        ? 'Back to owner enquiries'
        : kind === 'updates'
          ? 'Back to update age'
          : 'Back to stage age',
    search: '?' + new URLSearchParams({ report: kind, view: raw }),
  };
}
