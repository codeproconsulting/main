import { AppwriteError, getDocument, query } from '~/lib/appwrite.server';
import { allow, scopedQueue, serialized, staffAccessLock } from './crm.server';
import { canUseCRM, isRestrictedManager, type Lead, type Staff, type Task } from './domain';
import {
  activeTaskAssignee,
  closedLeadStages,
  currentTaskAssignment,
  delegatedTaskGrant,
} from './reminder-policy';

// Each page is a fresh personal read. Never return a partial page under a changed role or team.
async function digestActor(staff: Staff) {
  const actor = await getDocument<Staff>('staff', staff.$id);
  allow(
    actor.$id === staff.$id &&
      activeTaskAssignee(actor) &&
      actor.role === staff.role &&
      actor.managerScope === staff.managerScope &&
      actor.teamId === staff.teamId,
  );
  return actor;
}
export async function overdueDigestPreview(staff: Staff, page: number, now = new Date().toISOString()) {
  if (process.env.CRM_OVERDUE_DIGEST_ENABLED !== 'true')
    throw new Response('Overdue digest is unavailable.', { status: 404 });
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000 || !Number.isFinite(Date.parse(now)))
    throw new Response('Invalid digest page.', { status: 400 });
  allow(staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff));
  const result = await scopedQueue<Task>(
      staff,
      'tasks',
      [query('equal', 'status', ['Open']), query('lessThan', 'dueAt', [now]), query('orderAsc', 'dueAt')],
      page,
      25,
      true,
    ),
    items: { id: string; leadId: string; title: string; dueAt: string; delegated: boolean }[] = [];
  for (const candidate of result.records) {
    if (
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(candidate.leadId) ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(candidate.$id)
    )
      continue;
    try {
      const item = await serialized(`lead:${candidate.leadId}`, () =>
        serialized(staffAccessLock, async () => {
          const actor = await digestActor(staff);
          const [task, lead] = await Promise.all([
              getDocument<Task>('tasks', candidate.$id),
              getDocument<Lead>('leads', candidate.leadId),
            ]),
            delegation = process.env.CRM_TASK_DELEGATION_ENABLED === 'true';
          if (
            task.leadId !== candidate.leadId ||
            task.owner !== actor.$id ||
            task.status !== 'Open' ||
            lead.duplicateOf ||
            closedLeadStages.includes(lead.stage) ||
            !currentTaskAssignment(task, lead, delegation) ||
            !Number.isFinite(Date.parse(task.dueAt)) ||
            Date.parse(task.dueAt) >= Date.parse(now) ||
            !Number.isSafeInteger(task.version) ||
            task.version < 1
          )
            return null;
          if (task.delegatedFrom) {
            if (!delegatedTaskGrant(actor, task, lead, delegation)) return null;
            const owner = await getDocument<Staff>('staff', lead.owner);
            if (!activeTaskAssignee(owner)) return null;
          }
          return {
            id: task.$id,
            leadId: task.leadId,
            title: task.title,
            dueAt: task.dueAt,
            delegated: Boolean(task.delegatedFrom),
          };
        }),
      );
      if (item) items.push(item);
    } catch (error) {
      if (error instanceof AppwriteError && error.status === 404) continue;
      throw error;
    }
  }
  await digestActor(staff);
  return { page, hasMore: result.hasMore, items };
}
