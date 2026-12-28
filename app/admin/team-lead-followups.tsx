import { normalizeOfficeTime } from './office-date';
import { useStaffDate } from './display-timezone';
import { Link, data, useActionData, useLoaderData } from 'react-router';
import TaskActionForm from './task-action-form';
import { useTaskDraft } from './task-draft';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { changeTask, field, teamLeadFollowUps, UnconfirmedMutation } from './crm.server';
import { isRestrictedManager } from './domain';
import { ActionError, Back, PageHeading } from './ui';
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    after = new URL(request.url).searchParams.get('after') || '';
  return data(
    { ...(await teamLeadFollowUps(staff, params.id!, after)), after },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  if (process.env.CRM_NEXT_ACTION_ENABLED !== 'true')
    throw new Response('Follow-up review is unavailable.', { status: 404 });
  if (!isRestrictedManager(staff)) throw new Response('Access denied.', { status: 403 });
  const form = await request.formData();
  try {
    const intent = field(form, 'intent', 20);
    if (!['complete', 'cancel', 'reschedule', 'snooze'].includes(intent))
      throw new Response('Choose a follow-up action.', { status: 400 });
    if (intent === 'reschedule') normalizeOfficeTime(form, 'dueAt');
    await changeTask(
      staff,
      field(form, 'id', 36),
      intent,
      field(form, 'version', 16),
      field(form, 'outcome', 2000),
      field(form, intent === 'snooze' ? 'snoozeFor' : 'dueAt', 40),
      undefined,
      undefined,
      undefined,
      params.id!,
    );
    return { error: '', success: true, reload: false };
  } catch (error) {
    if (
      error instanceof Response &&
      ([400, 409].includes(error.status) || error instanceof UnconfirmedMutation)
    )
      return data(
        { error: await error.text(), success: false, reload: error.status === 409 || error.status >= 500 },
        { status: error.status },
      );
    throw error;
  }
}
export default function TeamLeadFollowUps() {
  const displayDate = useStaffDate();
  const { lead, tasks, hidden, next, after } = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  const drafts = useTaskDraft(false, result?.success ? result : undefined);
  return (
    <>
      {drafts.prompt}
      <Back to={`/admin/leads/${lead.id}`}>Enquiry</Back>
      <PageHeading
        eyebrow="TEAM ENQUIRY"
        title="Open follow-ups"
        description={`Review follow-ups for ${lead.name}.`}
      />
      <ActionError error={result?.error} />
      {result?.success && <p role="status">Follow-up updated.</p>}
      <section className="crm-panel crm-padded">
        {hidden && <p role="status">Some follow-ups need administrator assignment reconciliation.</p>}
        {tasks.length ? (
          tasks.map((task) => (
            <article key={task.id}>
              <h2>{task.title}</h2>
              <p>Due {displayDate(task.dueAt)}</p>
              <TaskActionForm
                guard={drafts.guard('task:' + task.id, result?.reload)}
                task={{ $id: task.id, version: task.version, dueAt: task.dueAt }}
              />
            </article>
          ))
        ) : (
          <p>No accessible open follow-ups on this page.</p>
        )}
        <nav className="crm-pagination">
          {after && <Link to={`/admin/leads/${lead.id}/team-follow-ups`}>First page</Link>}
          {next && <Link to={`?after=${encodeURIComponent(next)}`}>Next page</Link>}
        </nav>
      </section>
    </>
  );
}
