// Rebuild local paths from typed filters. Never accept a return URL or replay a
// download, customer name, or arbitrary search parameters on the next screen.
export type ReportKind = 'tracking' | 'personal';
export type ReportPosition = { destination: string; counselor: string; page: number; after: string };
export type ConsultationView = ReportPosition & {
  kind: ReportKind;
  from: string;
  through: string;
  summary: boolean;
  compare?: ReportPosition;
  selected?: string;
  months?: string;
};
const validId = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
export const reportPath = (kind: ReportKind) =>
  kind === 'personal' ? '/admin/my-consultations' : '/admin/reports/consultations';

function read(q: URLSearchParams, key: string) {
  const values = q.getAll(key);
  return values.length === 1 ? values[0] : '';
}
function id(q: URLSearchParams, key: string) {
  const value = read(q, key);
  return validId.test(value) ? value : '';
}
function date(q: URLSearchParams, key: string) {
  const value = read(q, key);
  if (!/^\d{4}-\d\d-\d\d$/.test(value)) return '';
  const d = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value ? value : '';
}
export function consultationView(q: URLSearchParams, kind: ReportKind, teamScoped = false): ConsultationView {
  const cursor = teamScoped || kind === 'personal';
  function position(prefix: string): ReportPosition {
    const page = Number(read(q, prefix + 'page'));
    const destination = read(q, prefix + 'destination').trim();
    return {
      destination: destination.length <= 100 && !/[\x00-\x1F\x7F]/.test(destination) ? destination : '',
      counselor: kind === 'personal' ? '' : id(q, prefix + 'counselor'),
      after: cursor ? id(q, prefix + 'after') : '',
      page: !cursor && Number.isInteger(page) && page > 0 ? Math.min(page, 10000) : 1,
    };
  }
  const months = read(q, 'months');
  return {
    kind,
    ...position(''),
    from: date(q, 'from'),
    through: date(q, 'through'),
    summary: read(q, 'summary') === '1',
    ...(read(q, 'compare') === '1' ? { compare: position('all_') } : {}),
    ...(id(q, 'selected') ? { selected: id(q, 'selected') } : {}),
    ...(kind === 'tracking' && ['3', '6', '12', '24'].includes(months) ? { months } : {}),
  };
}
function query(view: ConsultationView, download = false) {
  const q = new URLSearchParams();
  const add = (key: string, value?: string) => {
    if (value) q.set(key, value);
  };
  function position(pos: ReportPosition, prefix = '') {
    add(prefix + 'destination', pos.destination);
    if (view.kind === 'tracking') add(prefix + 'counselor', pos.counselor);
    if (download) return;
    if (pos.after) add(prefix + 'after', pos.after);
    else if (pos.page > 1) add(prefix + 'page', String(pos.page));
  }
  position(view);
  add('from', view.from);
  add('through', view.through);
  if (download) return q;
  add('months', view.months);
  if (view.summary) add('summary', '1');
  if (view.compare) {
    add('compare', '1');
    position(view.compare, 'all_');
  }
  add('selected', view.selected);
  return q;
}
export function reportUrl(view: ConsultationView, download = false) {
  const q = query(view, download).toString();
  return reportPath(view.kind) + (download ? '.csv' : '') + (q ? '?' + q : '');
}
export function groupView(view: ConsultationView, destination: string, counselor = ''): ConsultationView {
  const compare = view.compare ?? {
    destination: view.destination,
    counselor: view.counselor,
    page: view.page,
    after: view.after,
  };
  return {
    ...view,
    destination,
    counselor,
    page: 1,
    after: '',
    selected: undefined,
    summary: false,
    compare,
  };
}
export function allGroups(view: ConsultationView): ConsultationView {
  return { ...view, ...view.compare, selected: undefined, compare: undefined, summary: true };
}
export function enquiryUrl(leadId: string, view: ConsultationView) {
  return (
    '/admin/leads/' +
    encodeURIComponent(leadId) +
    '?' +
    new URLSearchParams({ report: view.kind, view: query(view).toString() })
  );
}
export function historyUrl(leadId: string, view?: ConsultationView, page = 1) {
  const q = new URLSearchParams();
  if (view?.selected) {
    q.set('report', view.kind);
    q.set('view', query(view).toString());
  }
  if (page > 1) q.set('page', String(page));
  return '/admin/leads/' + encodeURIComponent(leadId) + '/consultations' + (q.size ? '?' + q : '');
}
export function historyOrigin(q: URLSearchParams, role: string, teamScoped: boolean) {
  const kind = read(q, 'report'),
    raw = read(q, 'view');
  const allowed =
    role === 'counselor' ? 'personal' : ['manager', 'owner', 'admin'].includes(role) ? 'tracking' : null;
  if (!allowed || kind !== allowed || !raw || raw.length > 4096) return;
  const view = consultationView(new URLSearchParams(raw), allowed, teamScoped);
  // Accept only the canonical form created by historyUrl. Reject duplicate keys,
  // invalid selectors and foreign fields as a whole, without broadening scope.
  if (
    !view.selected ||
    query(view).toString() !== raw ||
    (view.from && view.through && view.from > view.through)
  )
    return;
  return view;
}
