import { digestLink, inboxLink, workOrigin } from './work-navigation';
import { useEffect, useRef } from 'react';
import { useStaffDate } from './display-timezone';
import { notificationLink } from './notification-links';
import {
  Form,
  Link,
  data,
  redirect,
  useLoaderData,
  useActionData,
  useLocation,
  useNavigation,
} from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { field } from './crm.server';
import { isRestrictedManager } from './domain';
import { findOlderUnread, noticesFor, readNotice } from './notifications.server';
import { ActionError, Badge, Empty, PageHeading } from './ui';
export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true);
  const teamMode = isRestrictedManager(staff);
  const query = new URL(request.url).searchParams;
  const after = query.get('after') || '';
  const options = {
    teamMode,
    teamTrackingAvailable: teamMode && process.env.CRM_CASE_TRACKING_ENABLED === 'true',
    taskWorkspaceAvailable: !teamMode && process.env.CRM_TASK_DELEGATION_ENABLED === 'true',
    digestPreviewAvailable: !teamMode && process.env.CRM_OVERDUE_DIGEST_ENABLED === 'true',
  };
  let searchFailed = false;
  if (query.has('seek')) {
    try {
      const selected = await findOlderUnread(staff, query.get('seek') || '');
      // Re-read the chosen page under current access. Its URL must never replay the search on POST.
      return redirect(inboxLink(selected.after, true) + '#older-unread');
    } catch (error) {
      if (error instanceof Response && error.status < 500) throw error;
      searchFailed = true;
    }
  }
  try {
    const page = await noticesFor(staff, after);
    return { ...options, ...page, searchFailed, unavailable: false };
  } catch (error) {
    if (error instanceof Response && error.status < 500) throw error;
    return { ...options, notices: [], next: '', searchFailed, unavailable: true };
  }
}

export async function action({ request }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  try {
    const form = await request.formData();
    const id = field(form, 'id', 36);
    if (form.getAll('id').length !== 1) throw new Response('Choose one reminder.', { status: 400 });
    await readNotice(staff, id);
    return { error: '', readId: id };
  } catch (error) {
    if (error instanceof Response) return data({ error: await error.text() }, { status: error.status });
    return data({ error: 'Read status could not be confirmed. Refresh the inbox to check it.' }, { status: 503 });
  }
}
export default function Notifications() {
  const {
    notices,
    next,
    taskWorkspaceAvailable,
    digestPreviewAvailable,
    teamMode,
    teamTrackingAvailable,
    searchFailed,
    unavailable,
  } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const navigation = useNavigation();
  const location = useLocation();
  const query = new URLSearchParams(location.search);
  const unread = query.get('view') === 'unread';
  const after = query.get('after') || '';
  const origin = workOrigin(
    'from=reminders&' + new URLSearchParams({ after, view: unread ? 'unread' : '' }),
    false,
  );
  const displayDate = useStaffDate();
  const remaining = notices.filter((notice) => !notice.read);
  const visible = unread ? remaining : notices;
  const status = useRef<HTMLParagraphElement>(null);
  const focusOrder = useRef<string[]>([]);
  const busy = navigation.state !== 'idle';
  const marking = navigation.formData?.get('id');
  const finding = navigation.location?.search.includes('seek=');
  const confirmed = !busy && result && 'readId' in result && result.readId;
  const foundPage = location.hash === '#older-unread';

  useEffect(() => {
    if (busy) return;
    if (result && focusOrder.current.length) {
      const target = focusOrder.current.map((id) => document.getElementById('reminder-' + id)).find(Boolean);
      focusOrder.current = [];
      (target ?? status.current)?.focus();
    } else if (!result && (foundPage || searchFailed)) {
      status.current?.focus();
    }
  }, [busy, result, foundPage, searchFailed, location.key]);

  const search = new URLSearchParams();
  if (after) search.set('after', after);
  if (unread) search.set('view', 'unread');
  search.set('seek', next);
  const label = remaining.length + ' unread of ' + notices.length + ' on this page.';
  return (
    <>
      <PageHeading
        eyebrow={teamMode ? 'Team review' : 'My inbox'}
        title="Reminders & updates"
        description={
          teamMode
            ? 'Application deadlines assigned to you for review.'
            : 'Follow-ups, appointments, application deadlines and updates assigned to you.'
        }
      >
        {digestPreviewAvailable && (
          <Link className="crm-button secondary" to={digestLink(1, after, unread)}>
            Preview overdue follow-up digest
          </Link>
        )}
      </PageHeading>
      <div className="crm-inbox-tools">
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
        {next && !unavailable && (
          <Link
            className="crm-button secondary"
            to={'/admin/notifications?' + search}
            aria-describedby="reminder-find-help"
          >
            {finding ? 'Checking older pages…' : 'Find older unread'}
          </Link>
        )}
      </div>
      <ActionError error={busy ? undefined : result?.error} />
      {searchFailed && !unavailable && (
        <ActionError error="Could not check older reminders. This is still your current page." />
      )}
      <p
        className="crm-inbox-status"
        role="status"
        aria-atomic="true"
        ref={status}
        tabIndex={-1}
        id="older-unread"
      >
        {confirmed ? 'Reminder marked as read. ' : ''}
        {unavailable ? 'The inbox could not be refreshed.' : label}
        {!unavailable &&
          unread &&
          !remaining.length &&
          (next
            ? foundPage && !confirmed
              ? ' No unread reminders found in the pages checked. Older pages remain.'
              : ' Older pages may have unread reminders.'
            : ' No older reminders.')}
      </p>
      {unavailable ? (
        <Link className="crm-button secondary" to={inboxLink(after, unread)}>
          Retry inbox
        </Link>
      ) : (
        <section className="crm-panel crm-inbox" aria-label="Current reminders" aria-busy={busy}>
          {notices.length > 0 && !visible.length && (
            <Empty title="This page is all read">
              {next
                ? 'Find older unread reminders or switch to All reminders.'
                : 'Switch to All reminders to review the ones you have read.'}
            </Empty>
          )}
          {!notices.length && (
            <Empty title="No current reminders on this page">
              {teamMode
                ? 'Check your team applications as well.'
                : 'Check your follow-ups and appointments even when the reminder worker is paused.'}
            </Empty>
          )}
          {visible.map((notice, index) => {
            const link = notificationLink(notice, taskWorkspaceAvailable, teamMode, teamTrackingAvailable);
            const itemId = 'reminder-' + notice.$id;
            const when =
              notice.kind === 'appointment'
                ? 'Starts'
                : notice.kind === 'handoff' || notice.kind.endsWith('contact') || notice.kind === 'first-response'
                  ? 'Received'
                  : 'Due';
            const description = notice.body.replace(/^(Due|Starts|Deadline) [0-9T:.Z+-]+\.\s*/, '');
            return (
              <article
                key={notice.$id}
                className="crm-followup"
                data-unread={!notice.read}
                aria-labelledby={itemId}
              >
                <div>
                  <div className="crm-inbox-meta">
                    <Badge tone={notice.read ? 'neutral' : 'pink'}>{notice.read ? 'Read' : 'Unread'}</Badge>
                    <span>
                      {when} <time dateTime={notice.eventAt}>{displayDate(notice.eventAt)}</time>
                    </span>
                  </div>
                  <h2 id={itemId} tabIndex={-1}>
                    {notice.title}
                  </h2>
                  {description && <p>{description}</p>}
                  <Link
                    to={
                      /^\/admin\/(?:(?:appointments|tasks|leads)\/[^/]+|applications\/[^/]+(?:\/tracking)?)$/.test(
                        link.to,
                      )
                        ? link.to + (origin?.detailSearch ?? '')
                        : link.to
                    }
                  >
                    {link.label}
                  </Link>
                </div>
                {!notice.read && (
                  <Form
                    method="post"
                    action={inboxLink(after, unread)}
                    onSubmit={() => {
                      const ids = visible.map((item) => item.$id);
                      focusOrder.current = [...ids.slice(index), ...ids.slice(0, index).reverse()];
                    }}
                  >
                    <input type="hidden" name="id" value={notice.$id} />
                    <button
                      type="submit"
                      className="crm-button secondary"
                      disabled={busy}
                      aria-describedby={itemId}
                    >
                      {marking === notice.$id ? 'Saving…' : 'Mark read'}
                    </button>
                  </Form>
                )}
              </article>
            );
          })}
        </section>
      )}
      <nav className="crm-actions" aria-label="Reminder pages">
        {!!after && <Link to={inboxLink('', unread)}>Newest reminders</Link>}
        {next && <Link to={inboxLink(next, unread)}>Older reminders →</Link>}
      </nav>
      {next && (
        <p id="reminder-find-help" className="crm-muted">
          Find older unread checks up to four more pages at a time.
        </p>
      )}
      <p className="crm-muted">
        Marking a reminder read leaves the linked work unchanged. Outdated reminders disappear when the work
        changes. No email or WhatsApp message is sent.
      </p>
    </>
  );
}
