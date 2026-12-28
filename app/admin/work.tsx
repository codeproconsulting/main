import { normalizeOfficeTime } from './office-date';
import { appointmentEnquiries, appointmentList } from './appointment-list.server';
import AppointmentList from './appointment-list';
import { AppointmentEditor } from './appointment-editor';
import { CaseStageField, CaseDeadlineField } from './case-progress-fields';
import { workOrigin } from './work-navigation';
import { useLocation } from 'react-router';
import { appointmentServiceType, saveAppointmentServiceType } from './appointment-service-type.server';
import { useStaffDate } from './display-timezone';
import {
  counselorAvailabilityOverrideAvailable,
  leadCounselorAvailability,
} from './counselor-availability.server';
import { partnerFor } from './partners.server';
import CaseReminderSelect from './case-reminder-select';
import { appointmentAttendeesFromForm } from './appointment-attendees';
import { saveAppointmentAttendees } from './appointment-attendees.server';
import { caseReminderSettings, saveCaseReminders } from './case-reminders.server';
import { closedCaseStages } from './reminder-policy';
import { useState, useEffect } from 'react';
import { Form, Link, data, redirect, useLoaderData, useActionData } from 'react-router';
import type { LoaderFunctionArgs, ActionFunctionArgs } from 'react-router';
import { requireStaff, sameOrigin } from './auth.server';
import { allow, leadFor, queuePage } from './crm.server';
import { AppwriteError, getDocument } from '~/lib/appwrite.server';
import {
  saveCase,
  saveAppointment,
  appointmentFor,
  updateTeamCase,
  scopedRecords,
  type CaseRecord,
  type Appointment,
} from './operations.server';
import { teamQueue } from './team-queues.server';
import { canManage, canUseCRM, isRestrictedManager } from './domain';
import {
  ActionError,
  Badge,
  Back,
  Empty,
  PageHeading,
  QueuePagination,
  TeamQueuePagination,
  Submit,
} from './ui';
async function availableCaseSettings(staff: Parameters<typeof caseReminderSettings>[0], id: string) {
  try {
    return await caseReminderSettings(staff, id);
  } catch (error) {
    if (error instanceof Response && error.status === 409) return null;
    throw error;
  }
}
export async function loader({ request, params }: LoaderFunctionArgs) {
  const staff = await requireStaff(request, true),
    url = new URL(request.url),
    calendar = url.pathname.startsWith('/admin/appointments');
  allow(canUseCRM(staff));
  const teamReadOnly = isRestrictedManager(staff);
  if (teamReadOnly && url.searchParams.has('new'))
    throw new Response('Team work queues are read-only.', { status: 403 });
  if (calendar && !params.id && !url.searchParams.has('new')) {
    const result = await appointmentList(staff, url.searchParams);
    const serviceTypeAvailable = !teamReadOnly && process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED === 'true';
    const appointments = result.records.map((row) => ({
      $id: row.$id,
      leadId: row.leadId,
      title: row.title,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      status: row.status,
      location: teamReadOnly ? '' : row.location,
      ...(serviceTypeAvailable ? { serviceType: appointmentServiceType(row) } : {}),
    }));
    return {
      appointmentList: { ...result, records: appointments },
      serviceTypeAvailable,
      weeklyAvailable: process.env.CRM_APPOINTMENT_WEEK_ENABLED === 'true',
    };
  }
  if (calendar) {
    const raw = params.id
      ? teamReadOnly
        ? await getDocument<Appointment>('appointments', params.id).catch((error) => {
            if (error instanceof AppwriteError && error.status === 404)
              throw new Response('Appointment not found', { status: 404 });
            throw error;
          })
        : await appointmentFor(staff, params.id)
      : null;
    const leadId = raw?.leadId || url.searchParams.get('leadId') || '';
    if (
      !raw &&
      (url.searchParams.getAll('leadId').length > 1 ||
        (leadId && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/.test(leadId)))
    )
      throw new Response('Choose a valid enquiry.', { status: 400 });
    const selected = leadId && (!raw || teamReadOnly) ? await leadFor(staff, leadId) : undefined;
    const enquiry =
      selected && !raw
        ? {
            name: selected.name,
            stage: selected.stage,
            country: selected.country,
            service: selected.service,
            version: selected.version,
            unavailable: selected.duplicateOf
              ? 'This enquiry is a duplicate. Choose the retained enquiry.'
              : !selected.owner
                ? 'Assign this enquiry to a counsellor before booking.'
                : '',
          }
        : undefined;
    const record =
      teamReadOnly && raw
        ? {
            $id: raw.$id,
            leadId,
            title: raw.title,
            status: raw.status,
            startsAt: raw.startsAt,
            endsAt: raw.endsAt,
            version: raw.version,
            location: '',
            notes: '',
            owner: '',
          }
        : raw;
    const availability =
      !enquiry?.unavailable &&
      !teamReadOnly &&
      leadId &&
      process.env.CRM_COUNSELOR_AVAILABILITY_ENABLED === 'true' &&
      (!record || record.status === 'Booked')
        ? await leadCounselorAvailability(staff, leadId)
        : null;
    const serviceTypeAvailable = !teamReadOnly && process.env.CRM_APPOINTMENT_SERVICE_TYPE_ENABLED === 'true';
    return {
      calendar: true as const,
      record,
      enquiry,
      leadId,
      teamReadOnly,
      availability,
      serviceTypeAvailable,
      serviceTypeValue: serviceTypeAvailable && record ? appointmentServiceType(record) : '',
      overrideAvailable: !teamReadOnly && counselorAvailabilityOverrideAvailable(staff),
      attendeesAvailable: !teamReadOnly && process.env.CRM_APPOINTMENT_ATTENDEES_ENABLED === 'true',
      calendarExportAvailable: !teamReadOnly && process.env.CRM_APPOINTMENT_CALENDAR_ENABLED === 'true',
      appointmentRemindersAvailable:
        canManage(staff) && process.env.CRM_APPOINTMENT_REMINDER_OFFSETS_ENABLED === 'true',
    };
  }
  const raw = params.id
    ? await getDocument<CaseRecord>('cases', params.id).catch((error) => {
        if (error instanceof AppwriteError && error.status === 404)
          throw new Response('Record not found', { status: 404 });
        throw error;
      })
    : null;
  const creating = url.searchParams.has('new');
  const leadId = raw?.leadId || (!teamReadOnly && url.searchParams.get('leadId')) || '';
  if (leadId) await leadFor(staff, leadId);
  const record =
    teamReadOnly && raw
      ? {
          $id: raw.$id,
          leadId,
          kind: raw.kind,
          institution: raw.institution,
          course: raw.course,
          stage: raw.stage,
          country: raw.country,
          intake: raw.intake,
          deadline: raw.deadline,
          version: raw.version,
          notes: '',
          owner: '',
        }
      : raw;
  const partnerId = url.searchParams.get('partner') || '';
  const selectedPartner =
    partnerId && !record && creating && leadId ? await partnerFor(staff, partnerId) : null;
  const page = teamReadOnly ? 1 : queuePage(url.searchParams.get('page'));
  const after = teamReadOnly ? url.searchParams.get('after') || '' : '';
  const team = teamReadOnly && !record ? await teamQueue<CaseRecord>(staff, 'cases', after) : null;
  const result = record || creating || team ? null : await scopedRecords<CaseRecord>(staff, 'cases', page);
  return {
    calendar: false as const,
    caseChecklistAvailable: !teamReadOnly && process.env.CRM_CASE_CHECKLISTS_ENABLED === 'true',
    selectedPartner,
    partnerDirectoryAvailable: !teamReadOnly && process.env.CRM_PARTNER_DIRECTORY_ENABLED === 'true',
    caseFollowUpsAvailable: process.env.CRM_CASE_FOLLOWUPS_ENABLED === 'true',
    caseTrackingAvailable: !teamReadOnly && process.env.CRM_CASE_TRACKING_ENABLED === 'true',
    caseSettings:
      record &&
      canManage(staff) &&
      process.env.CRM_CASE_REMINDER_OFFSETS_ENABLED === 'true' &&
      record.deadline &&
      !closedCaseStages.includes(record.stage)
        ? await availableCaseSettings(staff, record.$id)
        : null,
    record,
    records: team?.records ?? result?.records ?? [],
    leadId,
    page,
    hasMore: result?.hasMore ?? Boolean(team?.next),
    teamReadOnly,
    incomplete: Boolean(team?.incomplete),
    after,
    next: team?.next || '',
    creating,
  };
}
export async function action({ request, params }: ActionFunctionArgs) {
  const staff = await requireStaff(request, true);
  sameOrigin(request);
  const url = new URL(request.url);
  const calendar = url.pathname.startsWith('/admin/appointments');
  const backSearch =
    params.id || calendar ? workOrigin(new URL(request.url).search, calendar)?.detailSearch || '' : '';
  try {
    if (isRestrictedManager(staff) && !params.id) throw new Response('Access denied', { status: 403 });
    const form = await request.formData();
    if (form.get('intent') === 'appointment-enquiry') {
      allow(calendar && !params.id && url.searchParams.has('new') && !url.searchParams.has('leadId'));
      const headers = { 'Cache-Control': 'private, no-store' };
      try {
        return data({ result: await appointmentEnquiries(staff, form), error: '', frozen: false }, { headers });
      } catch (error) {
        if (error instanceof Response && error.status !== 400) throw error;
        return data(
          {
            error:
              error instanceof Response
                ? await error.text()
                : 'Search is unavailable. Try again or open the enquiry from Leads.',
            frozen: false,
          },
          { status: error instanceof Response ? 400 : 503, headers },
        );
      }
    }
    if (
      calendar &&
      !params.id &&
      (form.getAll('leadId').length !== 1 ||
        url.searchParams.getAll('leadId').length !== 1 ||
        !url.searchParams.get('leadId') ||
        form.get('leadId') !== url.searchParams.get('leadId'))
    )
      throw new Response('The selected enquiry changed. Choose the enquiry again.', { status: 409 });
    if (calendar) {
      normalizeOfficeTime(form, 'startsAt');
      normalizeOfficeTime(form, 'endsAt');
    } else normalizeOfficeTime(form, 'deadline');
    if (calendar && form.get('intent') === 'appointment-reminders') {
      if (!params.id || !canManage(staff)) throw new Response('Access denied', { status: 403 });
      const appointment = await appointmentFor(staff, params.id);
      const changes = new FormData();
      changes.set('id', appointment.$id);
      changes.set('leadId', appointment.leadId);
      for (const key of ['version', 'reminderOffsets', 'reason'])
        changes.set(key, String(form.get(key) ?? ''));
      await saveAppointment(staff, changes, undefined, 'reminders');
      return redirect('/admin/appointments/' + appointment.$id + backSearch);
    }
    if (calendar && form.get('intent') === 'appointment-service-type') {
      await saveAppointmentServiceType(
        staff,
        params.id || '',
        Number(form.get('version')),
        String(form.get('serviceType') ?? ''),
        String(form.get('reason') ?? ''),
      );
      return redirect(`/admin/appointments/${params.id}${backSearch}`);
    }
    if (calendar && form.get('intent') === 'appointment-attendees') {
      await saveAppointmentAttendees(
        staff,
        params.id || '',
        Number(form.get('version')),
        appointmentAttendeesFromForm(form),
      );
      return redirect(`/admin/appointments/${params.id}${backSearch}`);
    }
    if (!calendar && form.get('intent') === 'case-reminders') {
      await saveCaseReminders(
        staff,
        params.id!,
        Number(form.get('version')),
        String(form.get('reminderOffsets') ?? ''),
        String(form.get('reviewer') ?? ''),
        String(form.get('reason') ?? ''),
      );
      return redirect(`/admin/applications/${params.id}${backSearch}`);
    }
    if (calendar && !isRestrictedManager(staff) && (form.get('id') || '') !== (params.id || ''))
      throw new Response('Appointment reference changed. Reload the appointment.', { status: 409 });
    if (isRestrictedManager(staff)) {
      if (calendar) {
        const record = await saveAppointment(staff, form, params.id);
        return redirect(`/admin/appointments/${record.$id}${backSearch}`);
      }
      return redirect(`/admin/applications/${await updateTeamCase(staff, params.id!, form)}${backSearch}`);
    }
    const record = calendar ? await saveAppointment(staff, form) : await saveCase(staff, form);
    return redirect(`/admin/${calendar ? 'appointments' : 'applications'}/${record.$id}${backSearch}`);
  } catch (error) {
    if (error instanceof Response) {
      if ([400, 409, 503].includes(error.status))
        return data({ error: await error.text(), frozen: error.status === 503 }, { status: error.status });
      throw error;
    }
    return data(
      { error: 'Could not save. Refresh to check the latest state before retrying.', frozen: true },
      { status: 503 },
    );
  }
}
export default function Work() {
  const { search } = useLocation();
  const loaded = useLoaderData<typeof loader>(),
    result = useActionData<typeof action>();
  if (loaded.appointmentList)
    return (
      <AppointmentList
        list={loaded.appointmentList}
        weeklyAvailable={loaded.weeklyAvailable}
        serviceTypeAvailable={loaded.serviceTypeAvailable}
      />
    );
  if (loaded.calendar)
    return (
      <AppointmentEditor
        key={JSON.stringify([loaded.record?.$id, loaded.record?.version, loaded.leadId])}
        {...loaded}
        origin={workOrigin(search, true)}
        error={result?.error}
        frozen={result?.frozen}
      />
    );
  return <Cases loaded={loaded} error={result?.error} search={search} />;
}
function Cases({
  loaded,
  error,
  search,
}: {
  loaded: Extract<ReturnType<typeof useLoaderData<typeof loader>>, { calendar: false }>;
  error?: string;
  search: string;
}) {
  const {
    caseChecklistAvailable,
    selectedPartner,
    partnerDirectoryAvailable,
    caseFollowUpsAvailable,
    caseTrackingAvailable,
    caseSettings,
    record,
    records,
    leadId,
    page,
    hasMore,
    creating,
    teamReadOnly,
    after,
    next,
    incomplete,
  } = loaded;
  const displayDate = useStaffDate();
  const [kind, setKind] = useState(record?.kind ?? 'Education');
  useEffect(() => setKind(record?.kind ?? 'Education'), [record?.$id, record?.version]);
  const base = '/admin/applications',
    editing = record || creating;
  const [candidate, setCandidate] = useState<{
    kind: string;
    version?: number;
    id?: string;
    stage: string;
  }>();
  const stage =
    candidate &&
    candidate.kind === kind &&
    candidate.id === record?.$id &&
    candidate.version === record?.version
      ? candidate.stage
      : record?.stage;
  const progress = {
    kind,
    stage,
    choose: (stage: string) => setCandidate({ kind, id: record?.$id, version: record?.version, stage }),
  };
  const origin = record ? workOrigin(search, false) : null;
  const back = <Back to={origin?.url || base}>{origin?.label || 'Back to applications'}</Back>;
  if (teamReadOnly && record)
    return (
      <>
        {back}
        <PageHeading
          eyebrow="TEAM WORK"
          title={record.institution || record.kind}
          description="Team record"
        />
        <section className="crm-panel crm-padded">
          <p>
            <Badge>{record.stage}</Badge>
          </p>
          <p>{[record.kind, record.course, record.country, record.intake].filter(Boolean).join(' · ')}</p>
          <p>Deadline {displayDate(record.deadline)}</p>
          <Link to={`/admin/leads/${record.leadId}`}>Open lead</Link>
          {caseTrackingAvailable && (
            <p>
              <Link className="crm-button secondary" to={`/admin/applications/${record.$id}/tracking`}>
                Application tracking details
              </Link>
            </p>
          )}
          {caseFollowUpsAvailable && (
            <p>
              <Link className="crm-button secondary" to={`/admin/applications/${record.$id}/follow-ups`}>
                Application follow-ups
              </Link>
            </p>
          )}
          <ActionError error={error} />
          {
            <Form key={record.version} method="post" className="crm-form">
              <input type="hidden" name="version" value={record.version} />
              <CaseStageField {...progress} />
              <CaseDeadlineField kind={kind} stage={stage} deadline={record.deadline} />
              <div>
                <Submit>Update application</Submit>
              </div>
            </Form>
          }
        </section>
      </>
    );
  return (
    <>
      {editing && back}
      <PageHeading
        eyebrow="FROM ENQUIRY TO OUTCOME"
        title={editing ? (record ? 'Manage application' : 'New application') : 'Applications & cases'}
        description="Track each education application or immigration case independently."
      >
        {!editing && partnerDirectoryAvailable && (
          <Link className="crm-button secondary" to="/admin/partners">
            University & partner directory
          </Link>
        )}
        {!editing && !teamReadOnly && (
          <Link className="crm-button" to={`${base}?new=1`}>
            Create application
          </Link>
        )}
      </PageHeading>
      <ActionError error={error} />
      {editing ? (
        <Form
          method="post"
          key={`${record?.$id ?? 'new'}:${record?.version ?? 0}`}
          className="crm-panel crm-padded crm-form"
        >
          <input name="id" type="hidden" value={record?.$id ?? ''} />
          <input name="version" type="hidden" value={record?.version ?? 0} />
          {!record && partnerDirectoryAvailable && leadId && (
            <p>
              <Link to={`/admin/partners?leadId=${encodeURIComponent(leadId)}`}>
                Choose a directory entry
              </Link>{' '}
              · Choosing an entry starts a new form and discards unsaved fields.
            </p>
          )}
          <label>
            Lead reference
            <input name="leadId" required defaultValue={leadId} readOnly={Boolean(record)} />
          </label>
          <div className="crm-two-col">
            <label>
              Service
              <select
                name={record ? undefined : 'kind'}
                disabled={Boolean(record)}
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                <option>Education</option>
                <option>Immigration</option>
              </select>
              {record && <input type="hidden" name="kind" value={record.kind} />}
            </label>
            <CaseStageField {...progress} />
          </div>
          <label>
            {kind === 'Education' ? 'University / institution' : 'Visa category'}
            <input
              name="institution"
              required
              maxLength={300}
              defaultValue={record?.institution ?? selectedPartner?.name}
            />
          </label>
          <label>
            {kind === 'Education' ? 'Course' : 'Case description (optional)'}
            <input
              name="course"
              required={kind === 'Education'}
              maxLength={300}
              defaultValue={record?.course}
            />
          </label>
          <div className="crm-two-col">
            <label>
              Destination
              <input
                name="country"
                required
                maxLength={150}
                defaultValue={record?.country ?? selectedPartner?.country}
              />
            </label>
            <label>
              Intake
              <input name="intake" maxLength={100} defaultValue={record?.intake} />
            </label>
          </div>
          <CaseDeadlineField
            key={JSON.stringify([record?.$id, record?.version])}
            kind={kind}
            stage={stage}
            deadline={record?.deadline}
          />
          <label>
            Internal notes
            <textarea name="notes" maxLength={10000} rows={4} defaultValue={record?.notes} />
          </label>
          <Submit />
        </Form>
      ) : (
        <section className="crm-panel">
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Institution / case</th>
                  <th>Status</th>
                  <th>Deadline</th>
                  <th>Lead</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.$id}>
                    <td>
                      <Link to={`${base}/${r.$id}`}>
                        <strong>{r.institution || r.kind}</strong>
                        <small>{r.course}</small>
                      </Link>
                    </td>
                    <td>
                      <Badge>{r.stage}</Badge>
                    </td>
                    <td>{displayDate(r.deadline)}</td>
                    <td>
                      <Link to={`/admin/leads/${r.leadId}`}>Open lead →</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!records.length && (
            <Empty title="No applications on this page">
              {teamReadOnly
                ? 'Your team has no records on this page.'
                : 'Start from a lead’s workspace to link the next step to the right contact.'}
            </Empty>
          )}
          <p className="crm-muted crm-padded">Showing up to 25 records per page.</p>
        </section>
      )}{' '}
      {record && !teamReadOnly && caseChecklistAvailable && (
        <p>
          <Link className="crm-button secondary" to={`/admin/applications/${record.$id}/checklist`}>
            Application document checklist
          </Link>
        </p>
      )}
      {record && !teamReadOnly && caseFollowUpsAvailable && (
        <p>
          <Link className="crm-button secondary" to={`/admin/applications/${record.$id}/follow-ups`}>
            Application follow-ups
          </Link>
        </p>
      )}
      {record && !teamReadOnly && caseTrackingAvailable && (
        <p>
          <Link className="crm-button secondary" to={`/admin/applications/${record.$id}/tracking`}>
            Application tracking details
          </Link>
        </p>
      )}
      {caseSettings && (
        <section className="crm-panel crm-padded">
          <h2>Deadline reminders & review</h2>
          <p>
            Choose the owner’s reminder times and one responsible manager. This does not grant application
            access.
          </p>
          <Form key={caseSettings.version} method="post" className="crm-form">
            <input type="hidden" name="intent" value="case-reminders" />
            <input type="hidden" name="version" value={caseSettings.version} />
            <CaseReminderSelect value={caseSettings.reminderOffsets} />
            <label>
              Responsible reviewer
              <select name="reviewer" defaultValue={caseSettings.reviewer}>
                <option value="">No management reviewer</option>
                {caseSettings.people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reminder setting reason
              <textarea name="reason" required maxLength={2000} />
            </label>
            <Submit>Save application reminders</Submit>
          </Form>
        </section>
      )}
      {incomplete && (
        <p className="crm-alert">
          Some team results may be missing because access changed while loading. Refresh to check again.
        </p>
      )}
      {!editing &&
        (teamReadOnly ? (
          <TeamQueuePagination after={after} next={next} />
        ) : (
          <QueuePagination page={page} hasMore={hasMore} />
        ))}
    </>
  );
}
