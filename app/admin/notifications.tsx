import { inboxLink, workOrigin } from './work-navigation';
import { useLocation } from 'react-router';
import { notificationLink } from './notification-links';
import { Form, Link, data, useLoaderData, useActionData } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { field } from './crm.server';
import { isRestrictedManager } from './domain';
import { noticesFor, readNotice } from './notifications.server';
import { ActionError, Badge, Empty, PageHeading, Submit } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    teamMode = isRestrictedManager(staff);
  return {
    ...(await noticesFor(staff, new URL(request.url).searchParams.get('after') || '')),
    teamMode,
    teamTrackingAvailable: teamMode && process.env.CRM_CASE_TRACKING_ENABLED === 'true',
    taskWorkspaceAvailable: !teamMode && process.env.CRM_TASK_DELEGATION_ENABLED === 'true',
    digestPreviewAvailable: !teamMode && process.env.CRM_OVERDUE_DIGEST_ENABLED === 'true',
  };
}
export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  try {
    const form = await request.formData();
    await readNotice(staff, field(form, 'id', 36));
    return { error: '' };
  } catch (error) {
    if (error instanceof Response) return data({ error: await error.text() }, { status: error.status });
    return data({ error: 'Could not update this reminder. Please refresh and retry.' }, { status: 503 });
  }
}
export default function Notifications() {
  const { notices, next, taskWorkspaceAvailable, digestPreviewAvailable, teamMode, teamTrackingAvailable } =
      useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  const query = new URLSearchParams(useLocation().search),
    unread = query.get('view') === 'unread',
    after = query.get('after') || '';
  const origin = workOrigin('from=reminders&' + new URLSearchParams({ after, view: unread ? 'unread' : '' }), false);
  const unreadCount = notices.filter((notice) => !notice.read).length;
  const visible = unread ? notices.filter((notice) => !notice.read) : notices;
  return (
    <>
      <PageHeading
        eyebrow="KEEP THE NEXT STEP IN SIGHT"
        title="Reminders & updates"
        description={
          teamMode
            ? 'Application deadlines assigned to you for review. Generated when the reminder worker is running.'
            : 'Due follow-ups, upcoming appointments, application deadlines and configured management escalations. Generated when the reminder worker is running.'
        }
      />
      <ActionError error={result?.error} />
      {digestPreviewAvailable && (
        <p>
          <Link to="/admin/notifications/overdue-digest">Preview overdue follow-up digest</Link>
        </p>
      )}
      <nav aria-label="Reminder view" className="crm-actions">
        <Link
          className={unread ? 'crm-button secondary' : 'crm-button'}
          aria-current={unread ? undefined : 'page'}
          to={inboxLink(after)}
        >
          All reminders
        </Link>
        <Link
          className={unread ? 'crm-button' : 'crm-button secondary'}
          aria-current={unread ? 'page' : undefined}
          to={inboxLink(after, true)}
        >
          Unread reminders
        </Link>
      </nav>
      <p role="status">
        {unreadCount} unread of {notices.length} current reminders on this page.
      </p>
      <section className="crm-panel">
        {!!notices.length && !visible.length && (
          <Empty title="This page is all read">Choose all reminders or move to another page.</Empty>
        )}
        {!notices.length && (
          <Empty title="No current reminders on this page">
            {teamMode
              ? 'Review reminders appear here when the worker is running. Check your team applications as well.'
              : 'Current reminders appear here. Check your follow-up and appointment queues even when the worker is paused.'}
          </Empty>
        )}
        {visible.map((notice) => {
          const link = notificationLink(notice, taskWorkspaceAvailable, teamMode, teamTrackingAvailable);
          return (
            <article className="crm-followup" key={notice.$id}>
              <div>
                <Badge>
                  {notice.kind === 'task-escalation' ? 'Escalation · ' : ''}
                  {notice.read ? 'Read' : 'Unread'}
                </Badge>
                <h2>{notice.title}</h2>
                <p>{notice.body}</p>
                <Link
                  to={
                    /^\/admin\/(?:appointments|tasks|applications)\/[^/]+$/.test(link.to)
                      ? link.to + origin?.detailSearch
                      : link.to
                  }
                >
                  {link.label}
                </Link>
              </div>
              {!notice.read && (
                <Form method="post">
                  <input type="hidden" name="id" value={notice.$id} />
                  <Submit>Mark read</Submit>
                </Form>
              )}
            </article>
          );
        })}
      </section>
      <div className="crm-actions">
        {!!after && <Link to={inboxLink('', unread)}>Newest reminders</Link>}
        {next && <Link to={inboxLink(next, unread)}>Older reminders →</Link>}
      </div>
      <p className="crm-muted">
        Rescheduling, completion, cancellation or reassignment removes outdated reminders. Marking read leaves the
        task open. These reminders do not send email or WhatsApp messages.
      </p>
    </>
  );
}
