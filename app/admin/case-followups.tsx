import { caseOrigin, caseTaskReturn } from './case-navigation';
import { normalizeOfficeTime } from './office-date';
import { useStaffDate } from './display-timezone';
import { useEffect, useRef, useState } from 'react';
import {
  Form,
  Link,
  data,
  redirect,
  useActionData,
  useBlocker,
  useLoaderData,
  useNavigation,
} from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { createTask, field } from './crm.server';
import { caseFollowUps } from './case-followups.server';
import { isRestrictedManager } from './domain';
import { ActionError, PageHeading, Submit } from './ui';
function pageOf(value: string | null) {
  const text = value || '1';
  if (!/^(?:[1-9]|1\d|20)$/.test(text)) throw new Response('Invalid page.', { status: 400 });
  return Number(text);
}
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    url = new URL(request.url);
  return {
    ...(await caseFollowUps(staff, params.id || '', pageOf(url.searchParams.get('page')))),
    origin: caseOrigin(url.search)?.detailSearch || '',
    created: url.searchParams.get('created') || '',
    taskListAvailable:
      !isRestrictedManager(staff) &&
      (process.env.CRM_TASK_DELEGATION_ENABLED === 'true' ||
        process.env.CRM_NEXT_ACTION_ENABLED === 'true' ||
        process.env.CRM_BULK_FOLLOW_UPS_ENABLED === 'true'),
    taskDetailAvailable: process.env.CRM_TASK_DELEGATION_ENABLED === 'true' && !isRestrictedManager(staff),
  };
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  try {
    const input = await request.formData(),
      scope = await caseFollowUps(staff, params.id || '', 1),
      form = new FormData();
    for (const key of ['title', 'dueAt', 'submissionId', 'caseVersion'])
      form.set(key, field(input, key, key === 'title' ? 300 : 40));
    normalizeOfficeTime(form, 'dueAt');
    form.set('caseId', params.id || '');
    const task = await createTask(staff, scope.leadId, form);
    return redirect(
      `/admin/applications/${params.id}/follow-ups?${new URLSearchParams([...new URLSearchParams(caseOrigin(new URL(request.url).search)?.detailSearch), ['created', task.$id]])}`,
    );
  } catch (error) {
    if (error instanceof Response && [400, 409, 503].includes(error.status))
      return data({ error: await error.text(), uncertain: error.status !== 400 }, { status: error.status });
    if (error instanceof Response) throw error;
    return data(
      { error: 'The follow-up could not be confirmed. Check its history before retrying.', uncertain: true },
      { status: 503 },
    );
  }
}
function CaseFollowUpForm({ submissionId, caseVersion }: { submissionId: string; caseVersion: number }) {
  const [token] = useState(submissionId),
    [startingVersion] = useState(caseVersion),
    [title, setTitle] = useState(''),
    [dueAt, setDueAt] = useState(''),
    submitting = useRef(false),
    result = useActionData<typeof action>(),
    navigation = useNavigation(),
    saving = navigation.state !== 'idle' && navigation.formMethod?.toLowerCase() === 'post',
    frozen = Boolean(result?.uncertain) || startingVersion !== caseVersion,
    dirty = Boolean(title || dueAt);
  const blocker = useBlocker(() => dirty && !submitting.current);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return (
    <>
      <ActionError error={result?.error} />
      {frozen && (
        <p className="crm-alert">
          The request could not be confirmed or the application changed. Check the follow-up list and ask an
          administrator to reconcile before retrying.
        </p>
      )}
      {blocker.state === 'blocked' && (
        <section className="crm-alert" role="alert">
          <p>Discard this follow-up draft?</p>
          <button type="button" onClick={() => blocker.reset()}>
            Keep editing
          </button>{' '}
          <button type="button" onClick={() => blocker.proceed()}>
            Discard and leave
          </button>
        </section>
      )}
      <Form
        method="post"
        className="crm-form"
        onSubmit={(event) => {
          if (frozen || saving || submitting.current) {
            event.preventDefault();
            return;
          }
          submitting.current = true;
          queueMicrotask(() => {
            submitting.current = false;
          });
        }}
      >
        <input type="hidden" name="submissionId" value={token} />
        <input type="hidden" name="caseVersion" value={startingVersion} />
        <label>
          Follow-up title
          <input
            name="title"
            required
            maxLength={300}
            value={title}
            readOnly={frozen || saving}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Due date and time (PKT)
          <input
            name="dueAt"
            type="datetime-local"
            step="any"
            required
            value={dueAt}
            readOnly={frozen || saving}
            onChange={(event) => setDueAt(event.target.value)}
          />
        </label>
        <p>This adds a staff task to this case. It does not contact the customer.</p>
        {!frozen && <Submit>Create follow-up</Submit>}
      </Form>
    </>
  );
}
export default function CaseFollowUpsPage() {
  const displayDate = useStaffDate();
  const {
    id,
    caseVersion,
    submissionId,
    page,
    hasMore,
    limited,
    tasks,
    created,
    origin,
    taskDetailAvailable,
    taskListAvailable,
    leadId,
    application,
    incomplete,
  } = useLoaderData<typeof loader>();
  return (
    <>
      <PageHeading
        eyebrow="APPLICATION FOLLOW-UPS"
        title="Application follow-ups"
        description={[
          application?.institution,
          application?.course,
          application?.intake,
          application?.stage,
          id,
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <Link className="crm-button secondary" to={'/admin/applications/' + id + origin}>
          Back to application
        </Link>
      </PageHeading>
      <section className="crm-panel crm-padded">
        <h2>Create follow-up</h2>
        <CaseFollowUpForm key={`${id}:${created}`} submissionId={submissionId} caseVersion={caseVersion} />
      </section>
      <section className="crm-panel crm-padded">
        <h2>Linked follow-ups</h2>
        {created && tasks.some((t) => t.id === created) && (
          <p role="status">The selected follow-up is in this case.</p>
        )}
        {incomplete && (
          <p role="status">
            Some tasks changed or could not be verified. Refresh before relying on this list.
          </p>
        )}
        {tasks.length ? (
          tasks.map((task) => (
            <div className="crm-list-row" key={task.id}>
              {taskDetailAvailable ? (
                <Link to={'/admin/tasks/' + task.id + caseTaskReturn(id, page, origin)}>
                  <strong>{task.title}</strong>
                </Link>
              ) : (
                <strong>{task.title}</strong>
              )}
              <span>
                {displayDate(task.dueAt)} · {task.status}
              </span>
            </div>
          ))
        ) : (
          <p>No accessible follow-ups on this page.</p>
        )}
        <nav aria-label="Follow-up pages" className="crm-pagination">
          {page > 1 && <Link to={(origin ? origin + '&' : '?') + 'page=' + (page - 1)}>Previous</Link>}
          <span>Page {page}</span>
          {hasMore && <Link to={(origin ? origin + '&' : '?') + 'page=' + (page + 1)}>Next</Link>}
        </nav>
        {limited && <p>More follow-ups exist beyond this list.</p>}
        {taskListAvailable && (
          <Link
            className="crm-button secondary"
            to={'/admin/tasks?status=Open&leadId=' + encodeURIComponent(leadId)}
          >
            All open tasks for this enquiry
          </Link>
        )}
      </section>
    </>
  );
}
