import { canUseCRM, isRestrictedManager, type Staff } from './domain';
import { parseTaskClassification, parseTaskDueFilter, parseTaskOwner } from './task-due-filter';

const id = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/;
const fields = ['status', 'page', 'leadId', 'after', 'due', 'asOf', 'owner', 'type', 'priority'] as const;
const valid = (value: string) => !value || id.test(value);

// Build from the queue's parsed values. Never forward the request URL or a private search.
export function taskOrigin(input: {
  page: number;
  status: string;
  leadId?: string | null;
  after?: string;
  due: { filter: string; asOf: string };
  owner: string;
  classification: { type: string; priority: string };
}) {
  const params = new URLSearchParams({ from: 'tasks' });
  const { page, status, leadId, after, due, classification, owner } = input;
  if (status !== 'Open') params.set('status', status);
  if (leadId) params.set('leadId', leadId);
  if (after) params.set('after', after);
  else if (page > 1) params.set('page', String(page));
  if (due.filter !== 'all') {
    params.set('due', due.filter);
    params.set('asOf', due.asOf);
  }
  if (owner) params.set('owner', owner);
  if (classification.type) params.set('type', classification.type);
  if (classification.priority) params.set('priority', classification.priority);
  return '?' + params;
}

type Destination = { task: string; leadId?: string } | { enquiry: string };
export function expiredTaskClock(params: URLSearchParams, now: number) {
  const value = params.get('asOf');
  const time = value ? Date.parse(value) : NaN;
  return (
    !!value &&
    Number.isFinite(time) &&
    new Date(time).toISOString() === value &&
    time < now - 86_400_000 &&
    ['overdue', 'next-day'].includes(params.get('due') || '')
  );
}

export function taskReturn(search: string, staff: Staff, target: Destination, now = Date.now()) {
  const params = new URLSearchParams(search);
  if (
    !staff.active ||
    staff.revocationPending ||
    !canUseCRM(staff) ||
    params.get('from') !== 'tasks' ||
    params.getAll('from').length !== 1 ||
    [...fields, 'row'].some((k) => params.getAll(k).length > 1)
  )
    return;
  const row = 'task' in target ? target.task : params.get('row') || '';
  if (!id.test(row) || ('task' in target && params.has('row'))) return;

  const leadId = params.get('leadId') || '',
    after = params.get('after') || '';
  const status = params.get('status') || 'Open',
    pageText = params.get('page') ?? '1';
  if (
    !['Open', 'Completed', 'Cancelled'].includes(status) ||
    !valid(leadId) ||
    !valid(after) ||
    !/^[1-9]\d{0,4}$/.test(pageText) ||
    Number(pageText) > 10000
  )
    return;
  const team = isRestrictedManager(staff);
  if ((team && (leadId || params.has('page'))) || (!team && params.has('after'))) return;
  if (
    leadId &&
    (('enquiry' in target
      ? target.enquiry !== leadId
      : target.leadId !== undefined && target.leadId !== leadId) ||
      ![
        process.env.CRM_TASK_DELEGATION_ENABLED,
        process.env.CRM_NEXT_ACTION_ENABLED,
        process.env.CRM_BULK_FOLLOW_UPS_ENABLED,
      ].includes('true'))
  )
    return;
  if (
    (team || leadId || status !== 'Open') &&
    ['owner', 'type', 'priority', 'due', 'asOf'].some((k) => params.has(k))
  )
    return;

  // Expired clocks restart on page one, retaining other supported filters. Invalid or
  // unavailable filters never prevent a permitted detail visit or a successful save.
  try {
    const type = parseTaskClassification(params.get('type'), params.get('priority'));
    const owner = parseTaskOwner(staff, params.get('owner'));
    const date = params.get('due'),
      anchor = params.get('asOf');
    if ((date && date !== 'all' && !anchor) || (params.has('asOf') && !anchor)) return;
    const expired = expiredTaskClock(params, now);
    const page = expired ? 1 : Number(pageText);
    const due = parseTaskDueFilter(date, expired ? null : anchor, page, now);
    const detailSearch = taskOrigin({ status, page, leadId, after, due, owner, classification: type });
    const queue = new URLSearchParams(detailSearch);
    queue.delete('from');
    if (due.filter !== 'all') queue.set('resume', '1');
    const anchorKind = 'task' in target ? 'detail' : 'enquiry';
    const hash = expired ? '#follow-up-renewed' : '#follow-up-' + anchorKind + '-' + row;
    return {
      url: '/admin/tasks' + (queue.size ? '?' + queue : '') + hash,
      label: status === 'Open' ? 'Back to follow-ups' : 'Back to ' + status.toLowerCase() + ' follow-ups',
      detailSearch: 'enquiry' in target ? detailSearch + '&row=' + encodeURIComponent(row) : detailSearch,
    };
  } catch (error) {
    if (error instanceof Response && [400, 403, 404].includes(error.status)) return;
    throw error;
  }
}
