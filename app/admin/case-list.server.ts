import { AppwriteError, query } from '~/lib/appwrite.server';
import { allow, leadFor, queuePage, scopedQueue } from './crm.server';
import { canManage, canUseCRM, isRestrictedManager, caseStages, type Staff } from './domain';
import { caseDeadlineRange, matchesCaseDeadline, type CaseRecord } from './operations.server';
import { closedCaseStages } from './reminder-policy';
import { teamQueue } from './team-queues.server';
import { confirmAccess } from './work-access.server';
import type { CaseView } from './case-navigation';

const validId = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
export function caseView(staff: Staff, params: URLSearchParams, now = Date.now()): CaseView {
  const team = isRestrictedManager(staff);
  const scope = params.get('scope') ?? (team ? 'team' : canManage(staff) ? 'all' : 'mine');
  const stage = params.get('stage') || '',
    deadline = params.get('deadline') ?? 'all',
    after = params.get('after') || '',
    page = queuePage(params.get('page')),
    asOf = params.get('asOf');
  if (
    ['scope', 'deadline', 'stage', 'page', 'after', 'asOf', 'leadId'].some(
      (key) => params.getAll(key).length > 1,
    ) ||
    !['all', 'mine', 'team'].includes(scope) ||
    (stage && !caseStages.includes(stage)) ||
    (deadline !== 'all' && deadline !== 'overdue' && deadline !== 'today' && deadline !== 'week') ||
    (params.has('page') && String(page) !== params.get('page')) ||
    (team ? page !== 1 : !!after) ||
    (after && !validId.test(after)) ||
    (asOf !== null &&
      (!Number.isFinite(Date.parse(asOf)) ||
        new Date(asOf).toISOString() !== asOf ||
        Date.parse(asOf) > now + 60000)) ||
    (params.has('leadId') && (team || !validId.test(params.get('leadId')!)))
  )
    throw new Response('Choose a valid application view.', { status: 400 });
  allow(
    staff.active &&
      !staff.revocationPending &&
      canUseCRM(staff) &&
      (team ? scope === 'team' : scope === 'mine' || (scope === 'all' && canManage(staff))),
  );
  if (deadline !== 'all' && !asOf && (page > 1 || after))
    throw new Response('Refresh the first page before changing pages.', { status: 409 });
  return {
    scope: scope as CaseView['scope'],
    stage,
    deadline,
    after,
    page,
    asOf: deadline === 'all' ? '' : (asOf ?? new Date(now).toISOString()),
  };
}
type CaseRow = Pick<
  CaseRecord,
  | '$id'
  | 'leadId'
  | 'institution'
  | 'country'
  | 'course'
  | 'intake'
  | 'kind'
  | 'stage'
  | 'deadline'
  | 'version'
> & { applicant: string };
export const activeCaseStages = caseStages.filter((stage) => !closedCaseStages.includes(stage));
export function deadlineQueries(window: Exclude<CaseView['deadline'], 'all'>, asOf: string, stage = '') {
  const { start, end } = caseDeadlineRange(window, Date.parse(asOf));
  return [
    query('equal', 'stage', stage ? [stage] : activeCaseStages),
    query('greaterThanEqual', 'deadline', [
      Number.isFinite(start) ? new Date(start).toISOString() : '0001-01-01T00:00:00.000Z',
    ]),
    query('lessThan', 'deadline', [new Date(end).toISOString()]),
  ];
}
export async function caseList(staff: Staff, params: URLSearchParams) {
  const view = caseView(staff, params),
    { scope, deadline, stage, after, page, asOf } = view;
  const leadId = params.get('leadId') || '';
  if (leadId) await leadFor(staff, leadId);
  const expired = !!asOf && Date.parse(asOf) < Date.now() - 3600000;
  const base = {
    view,
    canViewAll: canManage(staff),
    expired,
    unavailable: false,
    hasMore: false,
    next: '',
    incomplete: false,
    records: [] as CaseRow[],
  };
  if (expired || (deadline !== 'all' && closedCaseStages.includes(stage))) return base;
  const filters = [
    ...(leadId ? [query('equal', 'leadId', [leadId])] : []),
    ...(deadline === 'all'
      ? stage
        ? [query('equal', 'stage', [stage])]
        : []
      : deadlineQueries(deadline, asOf, stage)),
  ];
  const order = deadline === 'all' ? query('orderDesc', '$createdAt') : query('orderAsc', 'deadline');
  let rows: CaseRecord[],
    hasMore = false,
    next = '',
    incomplete = false;
  try {
    if (scope === 'team') {
      const result = await teamQueue<CaseRecord>(staff, 'cases', after, filters);
      rows = result.records;
      next = result.next;
      hasMore = !!next;
      incomplete = !!result.incomplete;
      // Keep the cursor in reference order, sort only the displayed page.
      if (deadline !== 'all')
        rows.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline) || a.$id.localeCompare(b.$id));
    } else {
      const result = await scopedQueue<CaseRecord>(
        staff,
        'cases',
        [...filters, order],
        page,
        25,
        scope === 'mine',
      );
      rows = result.records;
      hasMore = result.hasMore;
    }
  } catch (error) {
    if ((deadline !== 'all' || stage) && error instanceof AppwriteError && error.status === 400)
      return { ...base, unavailable: true };
    throw error;
  }
  // Re-resolve the parent to avoid disclosing a stale assignment or an unrelated name.
  const parents = new Map<string, string>();
  const ids = [...new Set(rows.map((row) => row.leadId))];
  for (let i = 0; i < ids.length; i += 8)
    await Promise.all(
      ids.slice(i, i + 8).map(async (id) => {
        try {
          const lead = await leadFor(staff, id);
          if (lead.$id === id && (scope !== 'mine' || lead.owner === staff.$id))
            parents.set(id, lead.name || 'Unnamed enquiry');
        } catch (error) {
          if (!(error instanceof Response && [403, 404].includes(error.status))) throw error;
        }
      }),
    );
  if (leadId) await leadFor(staff, leadId);
  await confirmAccess(staff);
  const records = rows
    .filter(
      (r) =>
        parents.has(r.leadId) &&
        (!leadId || leadId === r.leadId) &&
        (scope !== 'mine' || r.owner === staff.$id) &&
        (!stage || r.stage === stage) &&
        (deadline === 'all' || matchesCaseDeadline(r, deadline, Date.parse(asOf))),
    )
    .map(({ $id, leadId, institution, kind, country, course, intake, stage, deadline, version }) => ({
      $id,
      leadId,
      applicant: parents.get(leadId)!,
      institution,
      kind,
      country,
      course,
      intake,
      stage,
      deadline,
      version,
    }));
  return { ...base, records, hasMore, next, incomplete: incomplete || records.length !== rows.length };
}
