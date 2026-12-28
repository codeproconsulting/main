import { normalizeOfficeTime } from './office-date';
import { taskOrigin, expiredTaskClock } from './task-return.server';
import { useTaskDraft } from './task-draft';
import { useTaskPlace } from './task-place';
import { taskTotals, type TaskTotals } from './task-totals.server';
import { parseTaskDueFilter, parseTaskClassification, parseTaskOwner } from './task-due-filter';
import { useStaffDate, useStaffTimezone } from './display-timezone';
import { useEffect, useRef, useState } from 'react';
import TaskActionForm from './task-action-form';
import FollowUpOwnerSelect from './follow-up-owner-select';
import { followUpOwners } from './follow-up-owners.server';
import { Form, Link, data, useLoaderData, useActionData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import {
  changeTask,
  recoverRecurringTask,
  scopedQueue,
  leadTaskPage,
  field,
  queuePage,
  taskPage,
} from './crm.server';
import { query } from '~/lib/appwrite.server';
import { repairNextActionTask } from './next-action.server';
import { teamQueue } from './team-queues.server';
import { canManage, isRestrictedManager, taskTypes, priorities, type Task } from './domain';
import {
  ActionError,
  Back,
  Badge,
  Empty,
  PageHeading,
  QueuePagination,
  TeamQueuePagination,
  Submit,
} from './ui';
import { taskEnquiries, type TaskEnquiries } from './task-enquiries.server';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    search = new URL(request.url).searchParams;
  const now = Date.now(),
    renewed = search.get('resume') === '1' && expiredTaskClock(search, now);
  const page = renewed ? 1 : queuePage(search.get('page'));
  const rawStatus = search.get('status') || 'Open';
  if (!['Open', 'Completed', 'Cancelled'].includes(rawStatus))
    throw new Response('Invalid task status.', { status: 400 });
  const status = rawStatus as 'Open' | 'Completed' | 'Cancelled',
    recovery = status !== 'Open',
    leadId = search.get('leadId');
  if (
    (leadId || recovery || isRestrictedManager(staff)) &&
    (search.has('due') || search.get('type') || search.get('priority') || search.get('owner'))
  )
    throw new Response('Date filters are unavailable for this follow-up view.', { status: 400 });
  const due =
    leadId || recovery || isRestrictedManager(staff)
      ? { filter: 'all' as const, asOf: '' }
      : parseTaskDueFilter(search.get('due'), renewed ? null : search.get('asOf'), page, now);
  const classification =
    leadId || recovery || isRestrictedManager(staff)
      ? { type: '', priority: '' }
      : parseTaskClassification(search.get('type'), search.get('priority'));
  const owner =
    leadId || recovery || isRestrictedManager(staff) ? '' : parseTaskOwner(staff, search.get('owner'));
  const taskOwnerFilterAvailable =
    process.env.CRM_TASK_OWNER_FILTER_ENABLED === 'true' && canManage(staff) && !leadId && !recovery;
  const ownerPage = taskOwnerFilterAvailable ? await followUpOwners(staff) : { people: [], next: '' };
  const queueSearch = taskOrigin({
    status,
    page: isRestrictedManager(staff) ? 1 : page,
    leadId,
    after: isRestrictedManager(staff) ? search.get('after') || '' : '',
    due,
    owner,
    classification,
  });
  const base = {
    queueSearch,
    renewed,
    counts: undefined as TaskTotals | null | undefined,
    taskLabels: {} as TaskEnquiries,
    due,
    classification,
    owner,
    ownerPage,
    taskOwnerFilterAvailable,
    taskClassificationFilterAvailable:
      process.env.CRM_TASK_DETAILS_ENABLED === 'true' &&
      process.env.CRM_TASK_CLASSIFICATION_FILTER_ENABLED === 'true' &&
      !leadId &&
      !recovery &&
      !isRestrictedManager(staff),
    taskDueFilterAvailable:
      process.env.CRM_TASK_DUE_FILTER_ENABLED === 'true' &&
      !leadId &&
      !recovery &&
      !isRestrictedManager(staff),
    reminderOffsetsAvailable: process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED === 'true',
    status,
    recovery,
    viewerId: staff.$id,
    management: canManage(staff),
    taskDetailsAvailable: process.env.CRM_TASK_DETAILS_ENABLED === 'true',
  };
  if (leadId) {
    if (
      process.env.CRM_TASK_DELEGATION_ENABLED !== 'true' &&
      process.env.CRM_NEXT_ACTION_ENABLED !== 'true' &&
      process.env.CRM_BULK_FOLLOW_UPS_ENABLED !== 'true'
    )
      throw new Response('Lead task review is unavailable.', { status: 404 });
    const result = await leadTaskPage(
      staff,
      leadId,
      status,
      page,
      !canManage(staff) && process.env.CRM_TASK_DELEGATION_ENABLED !== 'true',
    );
    return {
      ...base,
      tasks: result.records,
      page,
      hasMore: result.hasMore,
      teamScoped: false,
      after: '',
      next: '',
      incomplete: false,
      reviewLead: result.lead,
      repairIds: result.repairIds,
      leadVersion: result.leadVersion,
      delegationEnabled: process.env.CRM_TASK_DELEGATION_ENABLED === 'true',
      canRecover: canManage(staff) && process.env.CRM_TASK_RECURRENCE_ENABLED === 'true',
    };
  }
  if (isRestrictedManager(staff)) {
    const after = search.get('after') ?? '',
      { records: tasks, next, incomplete } = await teamQueue<Task>(staff, 'tasks', after, [], status);
    return {
      ...base,
      tasks,
      page,
      hasMore: Boolean(next),
      teamScoped: true,
      after,
      next,
      incomplete: Boolean(incomplete),
      reviewLead: null,
      repairIds: [] as string[],
      leadVersion: 0,
      delegationEnabled: false,
      canRecover: false,
    };
  }
  const [{ records: tasks, hasMore }, counts] = await Promise.all([
    recovery
      ? scopedQueue<Task>(
          staff,
          'tasks',
          [query('equal', 'status', [status]), query('orderDesc', '$updatedAt')],
          page,
        )
      : taskPage(staff, page, 25, due, classification, owner),
    base.taskDueFilterAvailable ? taskTotals(staff, { ...classification, owner, asOf: due.asOf }) : undefined,
  ]);
  return {
    ...base,
    counts,
    tasks,
    taskLabels: await taskEnquiries(staff, tasks),
    page,
    hasMore,
    teamScoped: false,
    after: '',
    next: '',
    incomplete: false,
    reviewLead: null,
    repairIds: [] as string[],
    leadVersion: 0,
    delegationEnabled: process.env.CRM_TASK_DELEGATION_ENABLED === 'true',
    canRecover: canManage(staff) && process.env.CRM_TASK_RECURRENCE_ENABLED === 'true',
  };
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  const form = await request.formData();
  try {
    if (form.get('intent') === 'reschedule') normalizeOfficeTime(form, 'dueAt');
    if (form.get('intent') === 'repair-assignment')
      await repairNextActionTask(staff, field(form, 'leadId', 36), {
        taskId: field(form, 'id', 36),
        leadVersion: Number(field(form, 'leadVersion', 16)),
        taskVersion: Number(field(form, 'version', 16)),
        reason: field(form, 'reason', 2000),
      });
    else if (form.get('intent') === 'recover')
      await recoverRecurringTask(staff, field(form, 'id', 36), Number(field(form, 'version')));
    else
      await changeTask(
        staff,
        field(form, 'id', 36),
        field(form, 'intent'),
        field(form, 'version'),
        field(form, 'outcome', 2000),
        field(form, form.get('intent') === 'snooze' ? 'snoozeFor' : 'dueAt', 40),
        form.get('intent') === 'classify'
          ? { taskType: field(form, 'taskType', 40), taskPriority: field(form, 'taskPriority', 20) }
          : undefined,
        form.get('intent') === 'reminders' ? field(form, 'reminderOffsets', 16) : undefined,
      );
    return {
      error: '',
      success: true,
      reload: false,
      changedTask: field(form, 'id', 36),
      repairId: form.get('intent') === 'repair-assignment' ? field(form, 'id', 36) : '',
    };
  } catch (error) {
    if (error instanceof Response)
      return data(
        { error: await error.text(), success: false, reload: error.status === 409 || error.status >= 500 },
        { status: error.status },
      );
    return data(
      {
        error: 'Could not update this follow-up. Refresh to check its latest state before retrying.',
        success: false,
        reload: true,
      },
      { status: 503 },
    );
  }
}
export default function Tasks() {
  const displayDate = useStaffDate(),
    timezone = useStaffTimezone();
  const {
      queueSearch,
      renewed,
      counts,
      due = { filter: 'all', asOf: '' },
      classification = { type: '', priority: '' },
      owner = '',
      ownerPage = { people: [], next: '' },
      taskOwnerFilterAvailable,
      taskClassificationFilterAvailable,
      taskDueFilterAvailable,
      status,
      reviewLead,
      repairIds,
      leadVersion,
      delegationEnabled,
      viewerId,
      management,
      taskDetailsAvailable,
      reminderOffsetsAvailable,
      taskLabels = {},
      tasks,
      page,
      hasMore,
      teamScoped,
      after,
      next,
      incomplete,
      recovery,
      canRecover,
    } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  const [repairReasons, setRepairReasons] = useState<Record<string, string>>({}),
    origin = useRef({
      leadVersion,
      versions: Object.fromEntries(tasks.map((task) => [task.$id, task.version])),
    }),
    dirty = Object.values(repairReasons).some((value) => value.trim()),
    changed =
      dirty &&
      (origin.current.leadVersion !== leadVersion ||
        Object.entries(repairReasons).some(
          ([id, reason]) =>
            reason.trim() && tasks.find((task) => task.$id === id)?.version !== origin.current.versions[id],
        )),
    frozen = Boolean(result?.reload) || changed;
  const drafts = useTaskDraft(dirty, result?.success ? result : undefined, () => setRepairReasons({}));
  const repair = drafts.guard('repair', frozen);
  useEffect(() => {
    if (!dirty)
      origin.current = {
        leadVersion,
        versions: Object.fromEntries(tasks.map((task) => [task.$id, task.version])),
      };
  }, [dirty, leadVersion, tasks]);
  useEffect(() => {
    if (result?.success && 'repairId' in result && result.repairId) {
      const id = result.repairId;
      setRepairReasons((previous) => {
        const copy = { ...previous };
        delete copy[id];
        return copy;
      });
    }
  }, [result]);
  const { rememberTask, returnNotice } = useTaskPlace(
    result?.success && 'changedTask' in result ? result.changedTask : undefined,
    renewed,
  );
  const cutoff = counts?.asOf || due.asOf;
  const dueTime = cutoff ? Date.parse(cutoff) : Date.now();
  const filteredQuery = (nextDue: string, nextPage = 1, anchor = '') =>
    `?${new URLSearchParams({ ...(nextDue !== 'all' ? { due: nextDue, ...(anchor ? { asOf: anchor } : {}) } : {}), ...(classification.type ? { type: classification.type } : {}), ...(classification.priority ? { priority: classification.priority } : {}), ...(owner ? { owner } : {}), ...(nextPage > 1 ? { page: String(nextPage) } : {}) })}`;
  const taskQuery = (nextStatus: string, nextPage = 1) =>
    `?${new URLSearchParams({ status: nextStatus, page: String(nextPage), ...(reviewLead ? { leadId: reviewLead.id } : {}) })}`;
  return (
    <>
      {reviewLead && <Back to={`/admin/leads/${reviewLead.id}`}>Back to enquiry</Back>}
      <PageHeading
        eyebrow="A CLEAR NEXT STEP"
        title={reviewLead ? `Follow-ups · ${reviewLead.name}` : 'Follow-ups'}
        description={
          status === 'Cancelled'
            ? 'Cancelled follow-ups and recorded reasons.'
            : recovery
              ? 'Completed follow-ups. Recorded completion times are shown when available.'
              : reviewLead
                ? `Open follow-ups for this enquiry, most recently updated first. Times shown in ${timezone}.`
                : teamScoped
                  ? `Open follow-ups for your team’s enquiries. Times shown in ${timezone}.`
                  : `Your open tasks, ordered by due date. Times shown in ${timezone}.`
        }
      />
      <nav className="crm-filter-bar">
        <Link to={taskQuery('Open')}>Open follow-ups</Link>
        {!teamScoped && !reviewLead && <Link to="/admin/enquiry-reminders">Enquiry reminders</Link>}
        <Link to={taskQuery('Completed')}>Completed follow-ups</Link>
        <Link to={taskQuery('Cancelled')}>Cancelled follow-ups</Link>
      </nav>
      {taskDueFilterAvailable && (
        <>
          <nav className="task-window-links" aria-label="Follow-up due date">
            {(
              [
                ['all', 'All open', counts?.open],
                ['overdue', 'Overdue', counts?.overdue],
                ['next-day', 'Next 24 hours', counts?.nextDay],
              ] as const
            ).map(([value, label, count]) => (
              <Link
                key={value}
                to={filteredQuery(value, 1, cutoff)}
                aria-current={due.filter === value ? 'page' : undefined}
              >
                {count !== undefined && (
                  <strong>
                    {count}
                    {counts?.partial ? '+' : ''}
                  </strong>
                )}
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <p className="crm-muted">
            Showing{' '}
            {due.filter === 'next-day' ? 'next 24 hours' : due.filter === 'overdue' ? 'overdue' : 'all open'}
            {cutoff ? ' · ' + displayDate(cutoff) : ''}
            {counts?.partial
              ? ' · Minimum counts from a limited scan'
              : counts === null
                ? ' · Counts unavailable'
                : ''}
            {!!cutoff && (
              <>
                {' '}
                · <Link to={filteredQuery(due.filter)}>Refresh times</Link>
              </>
            )}
          </p>
        </>
      )}
      {(taskClassificationFilterAvailable || taskOwnerFilterAvailable) && (
        <Form method="get" className="crm-filter-bar">
          {due.filter !== 'all' && (
            <>
              <input type="hidden" name="due" value={due.filter} />
              <input type="hidden" name="asOf" value={due.asOf} />
            </>
          )}
          {taskClassificationFilterAvailable && (
            <>
              <label>
                Type
                <select name="type" defaultValue={classification.type}>
                  <option value="">All types</option>
                  {taskTypes.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Priority
                <select name="priority" defaultValue={classification.priority}>
                  <option value="">All priorities</option>
                  {priorities.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          {taskOwnerFilterAvailable && (
            <FollowUpOwnerSelect key={owner} initial={ownerPage.people} next={ownerPage.next} value={owner} />
          )}
          <button type="submit">Apply filters</button>
        </Form>
      )}
      <ActionError error={result?.error} />
      {result?.reload && (
        <p className="crm-alert">
          Copy any unsaved text. Reload this page to check the latest outcome before editing again.
        </p>
      )}
      {returnNotice}
      {drafts.prompt}
      {result?.success && (
        <p role="status" className="crm-success">
          Follow-up updated.
        </p>
      )}
      <section className="crm-panel">
        {!tasks.length && (
          <Empty title="No follow-ups on this page">
            {hasMore
              ? 'More follow-ups are available on the next page.'
              : recovery
                ? `No ${status.toLowerCase()} follow-ups on this page.`
                : teamScoped
                  ? 'Your team has no open follow-ups on this page.'
                  : 'Create a follow-up from a lead’s workspace to keep things moving.'}
          </Empty>
        )}
        {tasks.map((task) => (
          <article
            tabIndex={-1}
            id={'follow-up-row-' + task.$id}
            className="crm-followup"
            key={`${task.$id}:${task.version}`}
          >
            <div>
              <Badge tone={recovery ? 'neutral' : Date.parse(task.dueAt) <= dueTime ? 'danger' : 'neutral'}>
                {recovery ? task.status : Date.parse(task.dueAt) <= dueTime ? 'Overdue' : 'Upcoming'}
              </Badge>
              <h2>{task.title}</h2>
              {taskLabels[task.$id]?.leadName && (
                <p className="crm-task-enquiry">
                  <strong>{taskLabels[task.$id].leadName}</strong>{' '}
                  <span>{taskLabels[task.$id].leadReference}</span>
                </p>
              )}
              <p className="crm-muted">{displayDate(task.dueAt)}</p>
              {(!teamScoped || taskDetailsAvailable) && (
                <p className="crm-muted">
                  {task.taskType || 'General'} · {task.taskPriority || 'Normal'} priority
                  {task.completedAt ? ` · Completed ${displayDate(task.completedAt)}` : ''}
                </p>
              )}
              {recovery && !teamScoped && task.outcome && <p>Recorded outcome: {task.outcome}</p>}
              {task.recurrence && (
                <p className="crm-muted">
                  Repeats {task.recurrence}. Complete to schedule the next future occurrence; cancel to stop.
                </p>
              )}
              {(teamScoped || management || !task.delegatedFrom || task.delegatedFrom === viewerId) && (
                <Link
                  id={'follow-up-enquiry-' + task.$id}
                  onClick={rememberTask}
                  to={`/admin/leads/${task.leadId}` + queueSearch + '&row=' + encodeURIComponent(task.$id)}
                >
                  Open lead →
                </Link>
              )}
              {delegationEnabled && (
                <p>
                  <Link
                    id={'follow-up-detail-' + task.$id}
                    onClick={rememberTask}
                    to={`/admin/tasks/${task.$id}` + queueSearch}
                  >
                    Task details & contact →
                  </Link>
                </p>
              )}
            </div>
            {reviewLead && repairIds.includes(task.$id) && (
              <Form method="post" className="crm-form" onChange={repair.onChange} onSubmit={repair.onSubmit}>
                <input type="hidden" name="intent" value="repair-assignment" />
                <input type="hidden" name="id" value={task.$id} />
                <input type="hidden" name="version" value={task.version} />
                <input type="hidden" name="leadId" value={reviewLead.id} />
                <input type="hidden" name="leadVersion" value={leadVersion} />
                <p>This follow-up has an outdated assignment.</p>
                {frozen && (
                  <p>
                    Copy the reason and reload the enquiry; an administrator may need to reconcile the repair
                    before retrying.
                  </p>
                )}
                <label>
                  Reason for repair
                  <input
                    name="reason"
                    maxLength={2000}
                    required
                    value={repairReasons[task.$id] || ''}
                    onChange={(event) =>
                      setRepairReasons((previous) => ({ ...previous, [task.$id]: event.target.value }))
                    }
                    readOnly={repair.disabled}
                  />
                </label>
                <button className="crm-button" disabled={repair.disabled}>
                  Assign to current counselor
                </button>
              </Form>
            )}
            {recovery ? (
              canRecover &&
              task.recurrenceNext && (
                <Form method="post" className="crm-form">
                  <input type="hidden" name="intent" value="recover" />
                  <input type="hidden" name="id" value={task.$id} />
                  <input type="hidden" name="version" value={task.version} />
                  <p className="crm-muted">
                    Verify the recorded successor after an interrupted completion. Retained locks require
                    operator review.
                  </p>
                  <Submit>Verify or recover next occurrence</Submit>
                </Form>
              )
            ) : teamScoped || management || task.owner === viewerId ? (
              <TaskActionForm
                guard={drafts.guard('task:' + task.$id, frozen)}
                task={task}
                detailsAvailable={taskDetailsAvailable}
                remindersAvailable={reminderOffsetsAvailable}
              />
            ) : (
              <p className="crm-muted">Review only · Assigned to another colleague.</p>
            )}
          </article>
        ))}
      </section>
      {Object.entries(repairReasons)
        .filter(([id, reason]) => reason.trim() && !tasks.some((task) => task.$id === id))
        .map(([id, reason]) => (
          <section className="crm-alert" key={id}>
            <label>
              Draft reason for a follow-up no longer on this page
              <input value={reason} readOnly />
            </label>
            <button
              type="button"
              onClick={() =>
                setRepairReasons((previous) => {
                  const copy = { ...previous };
                  delete copy[id];
                  return copy;
                })
              }
            >
              Discard this draft
            </button>
          </section>
        ))}
      {incomplete && (
        <p className="crm-alert">
          Some team results may be missing because access changed while loading. Refresh to check again.
        </p>
      )}
      {teamScoped ? (
        recovery ? (
          <nav aria-label={status + ' follow-up pages'} className="crm-pagination">
            {after && <Link to={taskQuery(status)}>First page</Link>}
            {next && <Link to={`?${new URLSearchParams({ status, after: next })}`}>Next</Link>}
          </nav>
        ) : (
          <TeamQueuePagination after={after} next={next} />
        )
      ) : recovery || reviewLead ? (
        <nav aria-label={status + ' follow-up pages'} className="crm-pagination">
          <span>Page {page}</span>
          {page > 1 && <Link to={taskQuery(status, page - 1)}>Previous</Link>}
          {hasMore && <Link to={taskQuery(status, page + 1)}>Next</Link>}
        </nav>
      ) : due.filter !== 'all' || classification.type || classification.priority || owner ? (
        <nav aria-label="Follow-up pages" className="crm-pagination">
          <span>Page {page}</span>
          {page > 1 && <Link to={filteredQuery(due.filter, page - 1, due.asOf)}>Previous</Link>}
          {hasMore && <Link to={filteredQuery(due.filter, page + 1, due.asOf)}>Next</Link>}
        </nav>
      ) : (
        <QueuePagination page={page} hasMore={hasMore} />
      )}
    </>
  );
}
