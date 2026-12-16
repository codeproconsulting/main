import { data, useActionData } from 'react-router';
import EscalationEditor, { type EscalationProblem } from './escalation-editor';
import { useStaffDate } from './display-timezone';
import { digestPreference, saveDigestPreference } from './digest-preference.server';
import { Form, Link, redirect, useLoaderData, useNavigation } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';
import { canManageStaff } from './team.server';
import { requireStaff, sameOrigin } from './auth.server';
import { canManage, canUseCRM, isRestrictedManager, type Staff } from './domain';
import { getDocument, updateDocument } from '~/lib/appwrite.server';
import {
  allow,
  definitiveWriteRejection,
  field,
  listStaff,
  serialized,
  staffAccessLock,
  UnconfirmedMutation,
} from './crm.server';
import { saveTaskEscalation, taskEscalationSettings } from './task-escalation.server';
import { firstResponseSettings, firstResponseForm, saveFirstResponsePolicy } from './first-response-settings.server';
import { reminderHealth } from './notifications.server';
import { Badge, PageHeading } from './ui';
type ReminderProfile = Staff & { reminderEmail?: string };
const canSetReminderEmail = (staff: ReminderProfile) =>
  staff.active && !staff.revocationPending && canUseCRM(staff) && !isRestrictedManager(staff);

export async function action({ request }: ActionFunctionArgs) {
  sameOrigin(request);
  const staff = await requireStaff(request);
  allow(canSetReminderEmail(staff));
  const form = await request.formData();
  if (form.get('intent') === 'digest-email') {
    await saveDigestPreference(staff, field(form, 'digestEmail', 12));
    return redirect('/admin/settings', 303);
  }
  if (form.get('intent') === 'task-escalation') {
    try {
      await saveTaskEscalation(staff, form);
    } catch (error) {
      if (error instanceof Response && (error.status === 401 || error.status === 403)) throw error;
      const status = error instanceof Response && [400, 409, 413].includes(error.status) ? error.status : 503;
      const recipient = String(form.get('recipient') || ''),
        hours = String(form.get('overdueHours') || '');
      const problem: EscalationProblem = {
        recipient: /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(recipient) ? recipient : '',
        hours: /^[0-9]{1,3}$/.test(hours) ? hours : '',
        reason: status === 409 ? 'conflict' : status === 503 ? 'unconfirmed' : 'invalid',
      };
      // Revalidate settings before allowing the next review. Never retry the mutation here.
      return data({ problem }, { status });
    }
    return redirect('/admin/settings', 303);
  }
  if (form.get('intent') === 'first-response') {
    await saveFirstResponsePolicy(staff, firstResponseForm(form));
    return redirect('/admin/settings', 303);
  }
  const preference = field(form, 'reminderEmail', 12);
  if (preference !== 'enabled' && preference !== 'disabled')
    throw new Response('Choose an email reminder setting.', { status: 400 });
  await serialized(staffAccessLock, async () => {
    const current = await getDocument<ReminderProfile>('staff', staff.$id);
    allow(canSetReminderEmail(current));
    if (current.reminderEmail === preference) return;
    try {
      await updateDocument('staff', staff.$id, { reminderEmail: preference });
    } catch (error) {
      if (definitiveWriteRejection(error)) throw error;
      throw new UnconfirmedMutation('The email preference update could not be confirmed. Contact an administrator.');
    }
  });
  return redirect('/admin/settings', 303);
}

export async function loader({ request }: LoaderFunctionArgs) {
  const staff = await requireStaff(request);
  const profile = canSetReminderEmail(staff) ? await getDocument<ReminderProfile>('staff', staff.$id) : null;
  return {
    staff,
    inactivityReviewAvailable: process.env.CRM_INACTIVITY_REVIEW_ENABLED === 'true' && canManage(staff),
    checklistTemplatesAvailable: process.env.CRM_CASE_CHECKLISTS_ENABLED === 'true' && canManage(staff),
    messageTemplatesAvailable: process.env.CRM_MESSAGE_TEMPLATES_ENABLED === 'true' && canManage(staff),
    customFieldsAvailable: process.env.CRM_CUSTOM_FIELDS_ENABLED === 'true' && canManage(staff),
    escalations: canManage(staff) ? await taskEscalationSettings(staff) : [],
    firstResponse: canManage(staff) ? await firstResponseSettings(staff) : null,
    assignedFirstContactConfigured:
      process.env.CRM_ASSIGNED_FIRST_CONTACT_ESCALATION_ENABLED === 'true' &&
      process.env.CRM_FIRST_CONNECTED_PROJECTION_ENABLED === 'true',
    assignmentTimingConfigured:
      process.env.CRM_ASSIGNED_FIRST_CONTACT_FROM_ASSIGNMENT_ENABLED === 'true' &&
      process.env.CRM_ASSIGNMENT_TIMESTAMP_ENABLED === 'true',
    reminderEmail: profile && canSetReminderEmail(profile) ? profile.reminderEmail === 'enabled' : null,
    digestEmail:
      profile && canSetReminderEmail(profile) && process.env.CRM_OVERDUE_DIGEST_ENABLED === 'true'
        ? await digestPreference(staff)
        : null,
    emailAdmin: canManageStaff(staff),
    health: canManage(staff) ? await reminderHealth(staff) : null,
    team: canManage(staff) ? await listStaff() : [],
    dashboard: process.env.DASHBOARD_URL ?? 'Local development',
    endpoint: canManage(staff) ? process.env.APPWRITE_ENDPOINT : undefined,
  };
}
export default function Settings() {
  const displayDate = useStaffDate();
  const {
    staff,
    inactivityReviewAvailable,
    checklistTemplatesAvailable,
    messageTemplatesAvailable,
    customFieldsAvailable,
    escalations,
    firstResponse,
    assignedFirstContactConfigured,
    assignmentTimingConfigured,
    reminderEmail,
    digestEmail,
    emailAdmin,
    health,
    team,
    dashboard,
    endpoint,
  } = useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const problem = useActionData<typeof action>()?.problem;
  return (
    <>
      <PageHeading
        eyebrow="A WORKSPACE THAT WORKS FOR YOU"
        title="Workspace setup"
        description="Connection details and the current rollout status."
      >
        {customFieldsAvailable && (
          <Link className="crm-button secondary" to="/admin/settings/custom-fields">
            Custom fields
          </Link>
        )}
        {emailAdmin && (
          <Link className="crm-button secondary" to="/admin/settings/email-delivery">
            Email delivery
          </Link>
        )}
      </PageHeading>
      <div className="crm-two-col">
        <section className="crm-panel crm-padded">
          <h2>Environment</h2>
          <dl className="crm-details">
            <div>
              <dt>Dashboard</dt>
              <dd>{dashboard}</dd>
            </div>
            {endpoint && (
              <div>
                <dt>Appwrite</dt>
                <dd>{endpoint}</dd>
              </div>
            )}
            <div>
              <dt>Display timezone</dt>
              <dd>{staff.displayTimezone || 'Asia/Karachi'}</dd>
            </div>
            <div>
              <dt>Your role</dt>
              <dd>{staff.role}</dd>
            </div>
          </dl>
          <p className="crm-muted">Connections and secrets are managed in the server environment.</p>
        </section>
        <section className="crm-panel crm-padded">
          <h2>Rollout status</h2>
          <p>
            <Badge tone="positive">Foundation</Badge> Staff access, enquiries, assignment, notes, follow-up tasks,
            visual/HTML authoring, revision history, and scheduled-publication controls.
          </p>
          <p className="crm-muted">
            The dedicated publishing worker is opt-in and has not been activated on the VPS. Due-task in-app reminders
            and editorial media have local feature checks. Applications, appointments, private documents and provider
            integrations retain separate rollout gates. Email reminders require staff opt-in and workspace activation.
            WhatsApp is unavailable.
          </p>
        </section>
      </div>
      {reminderEmail !== null && (
        <section className="crm-panel crm-padded">
          <h2>Email reminders</h2>
          <p>
            Email reminders are {reminderEmail ? 'on' : 'off'} for your account. Delivery also requires workspace
            activation and a verified email address. In-app reminders are unaffected.
          </p>
          <Form method="post">
            <button
              className="crm-button secondary"
              name="reminderEmail"
              value={reminderEmail ? 'disabled' : 'enabled'}
              disabled={navigation.state !== 'idle'}
            >
              {reminderEmail ? 'Turn off email reminders' : 'Turn on email reminders'}
            </button>
          </Form>
        </section>
      )}
      {digestEmail && (
        <section className="crm-panel crm-padded">
          <h2>Overdue follow-up digest</h2>
          <p>
            Daily digest email is {digestEmail.enabled ? 'on' : 'off'}. Delivery also requires email reminders to be
            on, a verified address and workspace activation.
          </p>
          <Form method="post">
            <input type="hidden" name="intent" value="digest-email" />
            <button
              className="crm-button secondary"
              name="digestEmail"
              value={digestEmail.enabled ? 'disabled' : 'enabled'}
              disabled={navigation.state !== 'idle'}
            >
              {digestEmail.enabled ? 'Turn off daily digest' : 'Turn on daily digest'}
            </button>
          </Form>
        </section>
      )}
      {canManage(staff) && (
        <section className="crm-panel crm-padded">
          {inactivityReviewAvailable && (
            <Link className="crm-button secondary" to="/admin/settings/inactivity">
              Inactive enquiry review
            </Link>
          )}
          {checklistTemplatesAvailable && (
            <Link className="crm-button secondary" to="/admin/settings/checklist-templates">
              Checklist templates
            </Link>
          )}
          {messageTemplatesAvailable && <Link to="/admin/settings/message-templates">Communication templates</Link>}
          <h2>Overdue task escalation</h2>
          <p className="crm-muted">
            Choose responsible managers individually. Zero turns escalation off; 1–720 hours uses elapsed time since
            the task was due. Notifications also require worker activation. Acknowledging an escalation does not
            complete the task.
          </p>
          <EscalationEditor
            key={problem ? JSON.stringify(problem) : 'ready'}
            people={escalations}
            problem={problem}
            busy={navigation.state !== 'idle'}
          />
        </section>
      )}
      {firstResponse && (
        <section className="crm-panel crm-padded">
          <h2>First-contact escalation</h2>
          <p className="crm-muted">
            Set working hours and a response target for each responsible manager. Notifications require the escalation
            worker.
          </p>
          {assignedFirstContactConfigured && (
            <p className="crm-muted">
              This policy also applies to assigned enquiries with no recorded connected contact. Earlier contact
              history can be unknown.{' '}
              {assignmentTimingConfigured
                ? 'Timing starts at assignment when recorded; older assignments use enquiry creation.'
                : 'Time starts when the enquiry was created.'}
            </p>
          )}
          {firstResponse.map((person) => (
            <FirstResponseForm
              key={`${person.id}:${person.raw}`}
              person={person}
              busy={navigation.state !== 'idle'}
            />
          ))}
        </section>
      )}
      {health && (
        <section className="crm-panel crm-padded">
          <h2>Reminder worker</h2>
          <p>
            <Badge tone={health.status === 'healthy' ? 'positive' : 'neutral'}>{health.status}</Badge>
          </p>
          <p>Last successful cycle: {health.lastSuccessAt ? displayDate(health.lastSuccessAt) : 'Not recorded'}</p>
          <p className="crm-muted">
            Last cycle errors: {health.errorCount}. Health becomes stale after three minutes without a recorded cycle.
            Check the VPS worker and locks if it is paused or failing.
          </p>
        </section>
      )}
      {team.length > 0 && (
        <section className="crm-panel crm-padded">
          <h2>Active staff</h2>
          <p className="crm-muted">
            Staff accounts and roles are currently provisioned through the setup CLI. Managers have organization-wide
            visibility in this first release.
          </p>
          <div className="crm-list">
            {team.map((s) => (
              <div className="crm-list-row" key={s.$id}>
                <span className="crm-avatar">{s.name.slice(0, 2).toUpperCase()}</span>
                <strong>{s.name}</strong>
                <Badge>{s.role}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function FirstResponseForm({
  person,
  busy,
}: {
  person: { id: string; name: string; raw: string; policy: import('./reminder-policy').WorkingHoursPolicy | null };
  busy: boolean;
}) {
  const p = person.policy,
    time = (minute: number) =>
      `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
  return (
    <Form method="post" className="crm-form">
      <input type="hidden" name="intent" value="first-response" />
      <input type="hidden" name="recipient" value={person.id} />
      <input type="hidden" name="expectedPolicy" value={person.raw} />
      <h3>{person.name}</h3>
      {person.raw && !p && <p role="alert">The saved policy is invalid. Save a valid policy or turn it off.</p>}
      <label>
        <input type="checkbox" name="enabled" value="yes" defaultChecked={Boolean(p)} /> Enable escalation
      </label>
      <label>
        Timezone
        <input name="timezone" defaultValue={p?.timezone || 'Asia/Karachi'} required />
      </label>
      <fieldset>
        <legend>Working days</legend>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
          <label key={day}>
            <input type="checkbox" name="day" value={i} defaultChecked={p ? p.days.includes(i) : i >= 1 && i <= 5} />
            {day}
          </label>
        ))}
      </fieldset>
      <label>
        Start time
        <input name="startTime" type="time" defaultValue={time(p?.startMinute ?? 540)} required />
      </label>
      <label>
        End time
        <input
          name="endTime"
          type="text"
          inputMode="numeric"
          pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]|24:00"
          placeholder="HH:MM"
          defaultValue={time(p?.endMinute ?? 1020)}
          required
        />
      </label>
      <label>
        Target working minutes
        <input
          name="targetMinutes"
          type="number"
          min="1"
          max="43200"
          defaultValue={p?.targetMinutes ?? 120}
          required
        />
      </label>
      <button className="crm-button secondary" disabled={busy}>
        Save response policy
      </button>
    </Form>
  );
}

// A failed compare-and-set also needs the latest directory to show the two values.
export function shouldRevalidate({
  formData,
  defaultShouldRevalidate,
}: {
  formData?: FormData;
  defaultShouldRevalidate: boolean;
}) {
  return formData?.get('intent') === 'task-escalation' || defaultShouldRevalidate;
}
