import { normalizeOfficeTime } from './office-date';
import { workOrigin } from './work-navigation';
import { caseTaskOrigin } from './case-navigation';
import { taskReturn } from './task-return.server';
import { useStaffDate } from './display-timezone';
import { inactivityTaskContext } from './inactivity-review.server';
import { Form, Link, data, redirect, useActionData, useLoaderData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { changeTask, field, followUpFor } from './crm.server';
import { delegateTask, taskContactContext, taskDelegationOptions } from './task-delegation.server';
import { canManage } from './domain';
import { ActionError, Back, PageHeading, Submit } from './ui';
import TaskActionForm from './task-action-form';
import { useTaskDraft } from './task-draft';
function taskId(id?: string) {
  if (!id || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(id))
    throw new Response('Task not found.', { status: 404 });
  return id;
}
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  if (process.env.CRM_TASK_DELEGATION_ENABLED !== 'true')
    throw new Response('Task detail is unavailable.', { status: 404 });
  const id = taskId(params.id),
    task = await followUpFor(staff, id),
    context = await taskContactContext(staff, id);
  if (task.version !== context.version)
    throw new Response('Task changed. Reload before opening its contact.', { status: 409 });
  const {
    reminderOffsets,
    $id,
    title,
    status,
    dueAt,
    outcome,
    version,
    taskType,
    taskPriority,
    completedAt,
  } = task;
  const search = new URL(request.url).search;
  const queue = taskReturn(search, staff, { task: id, leadId: task.leadId });
  const returnTo = queue || caseTaskOrigin(search) || workOrigin(search, false);
  const enquiryUrl = context.enquiryAvailable
    ? `/admin/leads/${task.leadId}` +
      (queue ? queue.detailSearch + '&row=' + encodeURIComponent(id) : returnTo?.detailSearch || '') +
      '#enquiry-follow-ups'
    : undefined;
  return {
    returnTo,
    enquiryUrl,
    inactivityContext: await inactivityTaskContext(staff, id),
    remindersAvailable: process.env.CRM_TASK_REMINDER_OFFSETS_ENABLED === 'true',
    task: {
      reminderOffsets,
      $id,
      title,
      status,
      dueAt,
      outcome,
      version,
      taskType,
      taskPriority,
      completedAt,
    },
    contact: context.contact,
    readOnly: !canManage(staff) && task.owner !== staff.$id,
    detailsAvailable: process.env.CRM_TASK_DETAILS_ENABLED === 'true',
    delegation: canManage(staff) && status === 'Open' ? await taskDelegationOptions(staff, id) : null,
  };
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  if (process.env.CRM_TASK_DELEGATION_ENABLED !== 'true')
    throw new Response('Task detail is unavailable.', { status: 404 });
  const id = taskId(params.id),
    form = await request.formData(),
    search = new URL(request.url).search;
  const returnTo = taskReturn(search, staff, { task: id }) || caseTaskOrigin(search) || workOrigin(search, false);
  try {
    if (form.get('intent') === 'delegate') {
      await delegateTask(
        staff,
        id,
        Number(field(form, 'version')),
        field(form, 'recipient', 36),
        field(form, 'reason', 2000),
      );
      return redirect(`/admin/tasks/${id}${returnTo?.detailSearch || ''}`, 303);
    }
    if (form.get('intent') === 'reschedule') normalizeOfficeTime(form, 'dueAt');
    await changeTask(
      staff,
      id,
      field(form, 'intent'),
      field(form, 'version'),
      field(form, 'outcome', 2000),
      field(form, form.get('intent') === 'snooze' ? 'snoozeFor' : 'dueAt', 40),
      form.get('intent') === 'classify'
        ? { taskType: field(form, 'taskType', 40), taskPriority: field(form, 'taskPriority', 20) }
        : undefined,
      form.get('intent') === 'reminders' ? field(form, 'reminderOffsets', 16) : undefined,
    );
    return redirect(returnTo?.url || '/admin/tasks', 303);
  } catch (error) {
    if (error instanceof Response)
      return data(
        { error: await error.text(), reload: error.status === 409 || error.status >= 500 },
        { status: error.status },
      );
    return data(
      {
        error: 'The task change could not be confirmed. Reload its latest state before retrying.',
        reload: true,
      },
      { status: 503 },
    );
  }
}
export default function TaskDetail() {
  const { task } = useLoaderData<typeof loader>();
  return <TaskDetailView key={task.$id + ':' + task.version} />;
}
function TaskDetailView() {
  const displayDate = useStaffDate();
  const {
      task,
      contact,
      readOnly,
      detailsAvailable,
      remindersAvailable,
      delegation,
      inactivityContext,
      returnTo,
      enquiryUrl,
    } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  const drafts = useTaskDraft();
  const assign = drafts.guard('delegate', result?.reload);
  return (
    <>
      {drafts.prompt}
      <Back to={returnTo?.url || '/admin/tasks'}>{returnTo?.label || 'Follow-ups'}</Back>
      <PageHeading
        eyebrow="FOLLOW-UP WORKSPACE"
        title={task.title}
        description={`${task.status} · Due ${displayDate(task.dueAt)}`}
      />
      <ActionError error={result?.error} />
      {result?.reload && (
        <p className="crm-alert">
          Copy any unsaved text, then{' '}
          <Link reloadDocument to={returnTo?.detailSearch || '.'}>
            reload this task
          </Link>{' '}
          to check the outcome before editing again.
        </p>
      )}
      <section className="crm-panel crm-padded">
        <p>
          {task.taskType || 'General'} · {task.taskPriority || 'Normal'} priority
        </p>
        {inactivityContext && (
          <p>
            Generated after {inactivityContext.days} days without recorded CRM activity since{' '}
            {displayDate(inactivityContext.sourceAt)}. External interactions may not be recorded.
          </p>
        )}
        {task.completedAt && <p>Completed {displayDate(task.completedAt)}</p>}
        {task.outcome && <p>Recorded outcome: {task.outcome}</p>}
        <h2>Contact for this task</h2>
        <p>{contact.name}</p>
        <p>{contact.email}</p>
        <p>{contact.phone}</p>
        <p>{contact.country}</p>
        {enquiryUrl ? (
          <p>
            <Link className="crm-button secondary" to={enquiryUrl}>
              Open enquiry follow-ups
            </Link>
          </p>
        ) : (
          <p className="crm-muted">Only the contact details needed for this task are available.</p>
        )}
        {readOnly ? (
          <p>You can review this task. Its assignee or management must record changes.</p>
        ) : (
          task.status === 'Open' && (
            <TaskActionForm
              guard={drafts.guard('update', result?.reload)}
              task={task}
              detailsAvailable={detailsAvailable}
              remindersAvailable={remindersAvailable}
            />
          )
        )}
      </section>
      {delegation && (
        <section className="crm-panel crm-padded">
          <h2>Delegate this task</h2>
          <p className="crm-muted">
            Lead ownership stays unchanged. The assignee receives this open task and its minimum contact
            context.
          </p>
          <Form
            key={delegation.version + ':' + assign.reset}
            method="post"
            className="crm-form"
            onChange={assign.onChange}
            onSubmit={assign.onSubmit}
          >
            <fieldset className="task-edit-fields" disabled={assign.disabled}>
              <input type="hidden" name="intent" value="delegate" />
              <input type="hidden" name="version" value={delegation.version} />
              <label>
                Task assignee
                <select
                  name="recipient"
                  required
                  defaultValue={
                    delegation.people.some((person) => person.id === delegation.owner) ? delegation.owner : ''
                  }
                >
                  <option value="">Choose an assignee</option>
                  {delegation.people.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                      {person.id === delegation.leadOwner ? ' · Lead owner' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Delegation reason
                <textarea name="reason" required maxLength={2000} rows={3} />
              </label>
              <Submit>Save task delegation</Submit>
            </fieldset>
            {assign.controls}
          </Form>
          <p className="crm-muted">
            Unknown writes may retain a server lock. Reloading does not prove a partial operation was
            reconciled.
          </p>
        </section>
      )}
    </>
  );
}
