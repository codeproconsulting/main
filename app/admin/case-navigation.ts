import { workOrigin } from './work-navigation';

const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
export const caseWindows = {
  all: 'All dates',
  overdue: 'Overdue',
  today: 'Due today',
  week: 'Next 7 days',
} as const;
export type CaseView = {
  scope: 'mine' | 'all' | 'team';
  deadline: keyof typeof caseWindows;
  stage: string;
  asOf: string;
  page: number;
  after: string;
};
export function caseListLink(view: CaseView, selected = '') {
  const q = new URLSearchParams({ scope: view.scope, deadline: view.deadline });
  if (view.stage) q.set('stage', view.stage);
  if (view.asOf && view.deadline !== 'all') q.set('asOf', view.asOf);
  if (view.scope === 'team' && idPattern.test(view.after)) q.set('after', view.after);
  else if (view.scope !== 'team' && view.page > 1) q.set('page', String(view.page));
  if (idPattern.test(selected)) q.set('selected', selected);
  return '/admin/applications?' + q;
}
// Child tools own "page" and "after". Keep their origin in its own namespace.
// No applicant names, free search text or return URLs are carried in the link.
export function caseReturn(view: CaseView, selected = '') {
  const q = new URLSearchParams({ from: 'applications', caseScope: view.scope, caseWindow: view.deadline });
  if (view.stage) q.set('caseStage', view.stage);
  if (view.asOf && view.deadline !== 'all') q.set('caseTime', view.asOf);
  if (view.page > 1) q.set('casePage', String(view.page));
  if (view.after) q.set('caseAfter', view.after);
  if (idPattern.test(selected)) q.set('caseRow', selected);
  return '?' + q;
}
export function partnerReturn(leadId: string, partner: string) {
  return '?' + new URLSearchParams({ from: 'directory', directoryLead: leadId, directoryEntry: partner });
}
// A small window of prior page cursors supports Previous after a case edit.
// The API reads only the current cursor and rechecks every application.
export function readinessSelection(q: URLSearchParams, detail = false) {
  const [field, trail, row] = detail
    ? ['readyAfter', 'readyTrail', 'readyRow']
    : ['after', 'trail', 'selected'];
  if ([field, trail, row].some((k) => q.getAll(k).length > 1)) return null;
  const after = q.get(field) || '',
    prior = q.get(trail) || '',
    selected = q.get(row) || '';
  if ((after && !idPattern.test(after)) || (selected && !idPattern.test(selected)) || prior.length > 1109)
    return null;
  const history = prior ? prior.split(',') : [];
  if (
    history.length > 30 ||
    history.some((id, i) => !idPattern.test(id) || id >= after || (i > 0 && id <= history[i - 1]))
  )
    return null;
  return { after, history, selected };
}
export type ReadinessView = NonNullable<ReturnType<typeof readinessSelection>>;
export function readinessLink({ after, history, selected }: ReadinessView, detail = false) {
  const params = new URLSearchParams();
  if (detail) params.set('from', 'readiness');
  if (after) params.set(detail ? 'readyAfter' : 'after', after);
  if (history.length) params.set(detail ? 'readyTrail' : 'trail', history.slice(-30).join(','));
  if (selected) params.set(detail ? 'readyRow' : 'selected', selected);
  return (detail ? '' : '/admin/reports/document-readiness') + (params.size ? '?' + params : '');
}
export function caseOrigin(search: string) {
  const q = new URLSearchParams(search);
  if (q.getAll('from').length !== 1) return null;
  if (q.get('from') === 'readiness') {
    const view = readinessSelection(q, true);
    if (!view?.selected) return null;
    return {
      url: readinessLink(view),
      label: 'Back to document readiness',
      detailSearch: readinessLink(view, true),
    };
  }
  if (q.get('from') === 'directory') {
    const lead = q.get('directoryLead') || '',
      partner = q.get('directoryEntry') || '';
    if (
      !idPattern.test(lead) ||
      !idPattern.test(partner) ||
      q.getAll('directoryLead').length !== 1 ||
      q.getAll('directoryEntry').length !== 1
    )
      return null;
    return {
      url: '/admin/partners?' + new URLSearchParams({ leadId: lead, selected: partner }),
      label: 'Back to selected partner',
      detailSearch: partnerReturn(lead, partner),
    };
  }
  if (q.get('from') !== 'applications') return workOrigin(search, false);
  if (
    ['caseScope', 'caseWindow', 'casePage', 'caseAfter', 'caseTime', 'caseStage', 'caseRow'].some(
      (key) => q.getAll(key).length > 1,
    )
  )
    return null;
  const scope = q.get('caseScope'),
    deadline = q.get('caseWindow'),
    page = q.get('casePage') || '1',
    after = q.get('caseAfter') || '',
    asOf = q.get('caseTime') || '',
    stage = q.get('caseStage') || '',
    selected = q.get('caseRow') || '';
  if (
    (scope !== 'mine' && scope !== 'all' && scope !== 'team') ||
    (deadline !== 'all' && deadline !== 'overdue' && deadline !== 'today' && deadline !== 'week') ||
    !/^[1-9]\d{0,4}$/.test(page) ||
    Number(page) > 10000 ||
    (scope === 'team' ? page !== '1' : !!after) ||
    (after && !idPattern.test(after)) ||
    (selected && !idPattern.test(selected)) ||
    (stage && !/^[A-Za-z ]{1,80}$/.test(stage)) ||
    (asOf && (!Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString() !== asOf)) ||
    (deadline !== 'all' && (after || page !== '1') && !asOf)
  )
    return null;
  const view = { scope, deadline, stage, page: Number(page), after, asOf } satisfies CaseView;
  return {
    url: caseListLink(view, selected),
    label: 'Back to applications',
    detailSearch: caseReturn(view, selected),
  };
}
export function caseDetailLink(id: string, search: string) {
  return '/admin/applications/' + encodeURIComponent(id) + (caseOrigin(search)?.detailSearch || '');
}
export function caseLeadOrigin(search: string) {
  const q = new URLSearchParams(search),
    id = q.get('caseRef') || '';
  if (!idPattern.test(id) || q.getAll('caseRef').length !== 1) return null;
  return { url: caseDetailLink(id, search), label: 'Back to application' };
}

export function caseTaskReturn(id: string, page: number, search: string) {
  const source = caseOrigin(search);
  const q = new URLSearchParams(source?.detailSearch);
  q.set('caseWork', id);
  if (page > 1) q.set('workPage', String(page));
  return '?' + q;
}
export function caseTaskOrigin(search: string) {
  const q = new URLSearchParams(search),
    id = q.get('caseWork') || '',
    page = q.get('workPage') || '1';
  if (
    !idPattern.test(id) ||
    q.getAll('caseWork').length !== 1 ||
    q.getAll('workPage').length > 1 ||
    !/^(?:[1-9]|1\d|20)$/.test(page)
  )
    return null;
  const params = new URLSearchParams(caseOrigin(search)?.detailSearch);
  if (page !== '1') params.set('page', page);
  return {
    url: '/admin/applications/' + id + '/follow-ups' + (params.size ? '?' + params : ''),
    label: 'Back to case follow-ups',
    detailSearch: caseTaskReturn(id, Number(page), search),
  };
}
